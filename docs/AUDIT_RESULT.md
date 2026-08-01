# 🔍 Audit: Embedded React Native SDK Architecture

## Executive Summary

Arsitektur saat ini **belum memenuhi target Embedded React Native SDK**. Problem utama:

1. **`libappmodules.so` tidak bisa dipisahkan dari proses build app** — file ini di-compile per-app oleh CMake dan di-link against codegen output + autolinking glue. Pre-built `.so` dari dev machine masih crash karena symbol mismatch atau initialization order issue.

2. **Consumer mode masih memiliki dependency implisit ke dev build output** — `.so` files, `PackageList.java`, `NativeLocalStorageSpec.java` semuanya di-copy dari dev build. Jika ada perubahan apapun di JS/native, semua harus di-rebuild.

3. **`rnbridge` AAR tidak self-contained** — tidak mengandung native code (.so), tidak mengandung codegen output, dan tidak menjalankan RNGP/codegen sendiri.

---

## Detailed Findings

### 1. Struktur Project

**Current:**
```
pixlogrn/
├── android/
│   ├── app/                          ← Host app + RN consumer logic (mixed)
│   │   ├── src/main/                 ← Native Android app code
│   │   └── src/consumer/             ← Committed PackageList + codegen + jniLibs
│   ├── rnbridge/                     ← Library module (empty shell, hanya POM aggregator)
│   ├── libs/                         ← Published AARs
│   └── settings.consumer.gradle.kts  ← Template untuk consumer mode
├── scripts/
│   ├── build-aar.sh
│   ├── switch-mode.sh
│   └── publish-module.gradle
└── package.json
```

**Masalah:**
- `rnbridge` module adalah shell kosong — hanya declare dependencies, tidak punya source code atau native libs
- Pre-built `.so` files di-commit di `app/src/consumer/jniLibs/` (bukan di SDK AAR)
- SDK artifacts tersebar di beberapa tempat, bukan single self-contained AAR

**Target seharusnya:**
```
pixlogrn/
├── android/
│   ├── app/                          ← Host app ONLY (tidak tahu tentang RN internals)
│   └── sdk/                          ← SDK module (self-contained)
│       ├── src/main/
│       │   ├── assets/index.android.bundle
│       │   ├── jniLibs/              ← Pre-built .so (libappmodules + libreactnative)
│       │   ├── java/                 ← PackageList, codegen specs, SDK manager
│       │   └── AndroidManifest.xml
│       └── build.gradle.kts          ← Publish sebagai single AAR
```

---

### 2. Build Configuration Analysis

#### `android/build.gradle.kts` (Root)

```kotlin
if (project.property("useLocalAar") != "true") {
    classpath(libs.react.native.gradle.plugin)
}
```

⚠️ **Problem:** Conditional classpath di root level. Ketika `useLocalAar=true`, `libs.react.native.gradle.plugin` tidak resolve karena `libs.versions.toml` masih mendeclare-nya. Gradle akan warn/error di strict mode.

#### `android/app/build.gradle.kts`

```kotlin
if (useLocalAar != "true") {
    apply(plugin = "com.facebook.react")
}
```

⚠️ **Problem:** Host app masih berisi logic untuk apply react plugin. Seharusnya host app tidak pernah tahu tentang react plugin.

#### `android/rnbridge/build.gradle.kts`

```kotlin
dependencies {
    api("com.facebook.react:react-android:0.85.3")
    api("com.facebook.hermes:hermes-android:250829098.0.10")
    api("com.richard.pixlog:react-native-clipboard:1.16.3")
    api("com.richard.pixlog:react-native-safe-area-context:5.5.2")
}
```

❌ **Problem:** rnbridge AAR tidak mengandung:
- `libappmodules.so` (per-app TurboModule registration glue)
- `libreactnative.so` (core + codegen merged)
- `PackageList.java`
- Codegen output (`NativeLocalStorageSpec.java`)
- JS bundle (meskipun ada di assets, tidak terbukti masuk AAR)

Akibatnya rnbridge AAR **bukan** self-contained SDK.

---

### 3. RNGP (React Native Gradle Plugin) Usage

| Mode | RNGP Active | Codegen | Autolinking | CMake/NDK |
|------|:-----------:|:-------:|:-----------:|:---------:|
| Dev | ✅ | ✅ | ✅ | ✅ |
| Consumer | ❌ | ❌ | ❌ | ❌ |

**Masalah kritis di consumer mode:**
- Tanpa RNGP, tidak ada CMake build → `libappmodules.so` tidak di-compile
- Tanpa codegen, `NativeLocalStorageSpec.java` tidak ter-generate
- Tanpa autolinking, `PackageList.java` tidak ter-generate

**Workaround saat ini:** Pre-commit file-file tersebut ke `src/consumer/`. Tapi `.so` pre-built dari dev machine **tetap crash** karena:

---

### 4. Root Cause of TurboModule Crash (CRITICAL)

#### Kenapa `libappmodules.so` pre-built tidak bekerja:

`DefaultSoLoader.maybeLoadSoLibrary()` loads:
1. `react_newarchdefaults` → mapped to `libreactnative.so`
2. `appmodules` → mapped to `libappmodules.so`

Di dev build, `libreactnative.so` di-build oleh RNGP yang **merge** codegen output (rnclipboard, safeareacontext, NativeLocalStorage) ke dalamnya. `libappmodules.so` references symbols dari merged `libreactnative.so`.

Di consumer mode, `libreactnative.so` datang dari **react-android Maven AAR** (vanilla, tanpa codegen). Symbol yang dibutuhkan `libappmodules.so` **TIDAK ADA** di Maven's `libreactnative.so`.

Even with `pickFirsts`, Gradle takes **one** copy — dan urutan unpacking bisa tidak predictable.

#### Solusi yang benar:

**Option A: Include SEMUA .so dari dev build (yang sudah dilakukan, tapi ada masalah lain)**

Masalah: `react-android` AAR juga include `libreactnative.so` (vanilla). Dengan `pickFirsts`, Gradle merge picks the FIRST one found. Urutan bisa salah — Maven's vanilla `.so` bisa menang.

**Fix:** Exclude native libs dari `react-android` AAR di consumer mode:

```kotlin
if (useLocalAar == "true") {
    implementation("com.richard.pixlog:rnbridge:1.0.0") {
        exclude(group = "com.facebook.react", module = "react-android")
    }
    // Only use react-android for Java classes, not native libs
    implementation("com.facebook.react:react-android:0.85.3") {
        // Exclude native .so — we provide our own pre-built
        isTransitive = false
    }
}
```

Tapi ini masih fragile.

**Option B (RECOMMENDED): Buat SDK AAR yang benar-benar self-contained**

SDK AAR harus:
1. Include `libappmodules.so` + `libreactnative.so` di `jniLibs/`
2. Include semua Java classes (dari react-android + clipboard + safe-area + codegen)
3. Include JS bundle
4. Menjadi **fat AAR** yang tidak punya transitive dependency ke react-android

Ini approach yang mirip dengan brimod tapi lebih complete.

---

### 5. Codegen Configuration

`package.json`:
```json
"codegenConfig": {
    "name": "NativeLocalStorageSpec",
    "type": "modules",
    "jsSrcsDir": "app/specs",
    "android": { "javaPackageName": "com.richard.pixlog" }
}
```

⚠️ Codegen hanya jalan saat RNGP aktif (dev mode). Di consumer mode, output di-commit manual ke `src/consumer/java/`. Ini workable tapi:
- Setiap perubahan spec → harus rebuild + re-commit
- Mudah out-of-sync

---

### 6. TurboModule Configuration

| Component | Status | Issue |
|-----------|--------|-------|
| `PixlogSdkModule.kt` | ✅ Implements `NativeLocalStorageSpec` | - |
| `PixlogSdkPackage.kt` | ✅ `BaseReactPackage` + `isTurboModule=true` | - |
| `NativeLocalStorageSpec.java` | ⚠️ Committed di `src/consumer/` | Harus manual sync |
| C++ JNI bridge | ❌ Hanya ada di `libappmodules.so` | Crash di consumer mode |

---

### 7. JNI / C++ Integration

**Ini masalah terbesar.**

RN 0.85 architecture:
```
┌─────────────────────┐     ┌─────────────────────────────┐
│  libreactnative.so  │     │      libappmodules.so        │
│  (RN core + JSI +   │◄────│  (OnLoad.cpp + autolinking   │
│   Hermes + Fabric)   │     │   + codegen ModuleProviders) │
└─────────────────────┘     └─────────────────────────────┘
         ▲                              ▲
         │                              │
    Maven AAR                    Built per-app by CMake
    (vanilla)                    (includes YOUR modules)
```

Di consumer mode:
- `libreactnative.so` dari consumer jniLibs = dev-built (contains codegen symbols) ← **CORRECT**
- `libreactnative.so` dari react-android AAR = vanilla (NO codegen symbols) ← **CONFLICT**
- `pickFirsts` memilih salah satu — **UNPREDICTABLE**

---

### 8. AAR Publishing

| AAR | Contains | Self-contained? |
|-----|----------|:---:|
| `rnbridge:1.0.0` | Empty module + POM deps | ❌ |
| `react-native-clipboard:1.16.3` | Java classes only (no .so) | ⚠️ |
| `react-native-safe-area-context:5.5.2` | Java classes only (no .so) | ⚠️ |

**Problem:** Tidak ada AAR yang mengandung `.so` files. Native code hanya tersedia di:
- `app/src/consumer/jniLibs/` (committed files)
- react-android Maven AAR (vanilla, wrong version)

---

### 9. Dependency Graph (Consumer Mode)

```
app
├── com.richard.pixlog:rnbridge:1.0.0
│   ├── com.facebook.react:react-android:0.85.3  ← Includes vanilla libreactnative.so!
│   ├── com.facebook.hermes:hermes-android:...
│   ├── com.richard.pixlog:react-native-clipboard:1.16.3
│   │   └── com.facebook.react:react-native:+ → react-android:0.85.3
│   └── com.richard.pixlog:react-native-safe-area-context:5.5.2
│       └── com.facebook.react:react-native:+ → react-android:0.85.3
└── [app/src/consumer/jniLibs/]
    ├── libappmodules.so  ← Dev-built, links against dev libreactnative.so
    └── libreactnative.so ← Dev-built, contains codegen symbols
```

**Conflict:** `react-android:0.85.3` AAR juga ships `libreactnative.so` (vanilla). Dengan `pickFirsts`, hasilnya **non-deterministic**.

---

### 10. Portability

**Apakah SDK bisa dipindahkan ke project Android lain?**

| Aspect | Portable? | Reason |
|--------|:---------:|--------|
| `rnbridge` AAR | ⚠️ | Hanya POM aggregator, no .so |
| `src/consumer/jniLibs/*.so` | ❌ | Harus di-copy manual ke setiap host |
| `src/consumer/java/PackageList.java` | ❌ | Hardcoded, harus di-copy |
| `src/consumer/java/NativeLocalStorageSpec.java` | ❌ | Harus di-copy |
| `gradle.properties` flags | ❌ | Host harus tahu tentang `useLocalAar`, `isForDemo` |
| `build.gradle.kts` conditional logic | ❌ | Host harus punya dual-mode setup |

**Verdict:** SDK saat ini **TIDAK portable**. Terlalu banyak yang harus di-setup di host.

---

## Brownfield Safety Analysis

| Aspect | Status | Notes |
|--------|--------|-------|
| ReactActivity/ReactHost | ✅ | Berfungsi normal via `MainApplication` |
| TurboModules | ❌ | Crash — `libappmodules.so` symbol resolution gagal |
| Fabric | ❌ | Same root cause — perlu `libappmodules.so` + codegen |
| JSI | ⚠️ | Berfungsi jika .so loading berhasil |
| Hermes | ✅ | `libhermesvm.so` shipped via AAR, independent |
| OTA (CodePush/custom bundle) | ✅ | Bundle loading via `getBundleAssetName()` tetap works |
| Autolinking | ❌ | Tidak jalan di consumer mode (by design) |
| New Architecture | ❌ | Butuh CMake build yang tidak terjadi di consumer |
| Multiple RN instances | ⚠️ | Potential conflict pada SoLoader globals |
| SoLoader conflict | ⚠️ | `OpenSourceMergedSoMapping` is singleton |
| Memory management | ✅ | Tidak berubah |
| Duplicate native library | ❌ | `libreactnative.so` ada 2 copies (jniLibs vs AAR) |
| ProGuard/R8 | ⚠️ | Perlu consumer proguard rules di AAR |
| ABI compatibility | ✅ | Semua 4 ABI tersedia |

---

## Checklist Penilaian

| # | Criteria | Status | Alasan |
|---|----------|--------|--------|
| 1 | Host TIDAK dependency ke node_modules | ✅ | Consumer mode tidak perlu node_modules |
| 2 | RNGP/Codegen hanya saat build SDK | ⚠️ | Benar di dev mode, tapi output tidak ter-bundle di AAR |
| 3 | Hasil build berupa AAR | ⚠️ | AAR ada tapi tidak self-contained (no .so, no codegen) |
| 4 | Host cukup consume SDK | ❌ | Host butuh `src/consumer/`, `pickFirsts`, flags, conditional gradle |
| 5 | Transitive deps (react-android, hermes, fbjni) | ✅ | Declared di rnbridge POM |
| 6 | Host TIDAK jalankan RNGP/Codegen | ✅ | Consumer mode skip RNGP |
| 7 | Native Modules ter-compile di SDK | ❌ | `.so` di-commit di host, bukan di AAR |
| 8 | TurboModules ter-compile di SDK | ❌ | Codegen committed di host, bukan AAR |
| 9 | Fabric Components ter-compile di SDK | ❌ | Same issue |
| 10 | C++ JNI ter-compile di SDK | ❌ | `libappmodules.so` di host jniLibs, bukan AAR |
| 11 | Android dev tidak perlu tahu node_modules | ⚠️ | Tidak perlu npm, tapi perlu tahu tentang flags & consumer setup |
| 12 | SDK reusable di project lain | ❌ | Terlalu banyak manual setup di host |
| 13 | Runtime TurboModule works | ❌ | Crash — symbol mismatch libreactnative.so |
| 14 | No duplicate native library conflict | ❌ | react-android AAR vs jniLibs conflict |

---

## Recommended Solution

### Arsitektur yang benar: **Fat SDK AAR**

Semua output (Java + .so + assets + codegen) harus masuk ke **1 self-contained AAR**.

#### Approach:

1. **SDK module (`android/sdk/`)** — bukan `rnbridge`
   - Include `libappmodules.so` + `libreactnative.so` dari dev build di `jniLibs/`
   - Include `PackageList.java` + `NativeLocalStorageSpec.java` sebagai source
   - Include `index.android.bundle` di assets
   - Include `PixlogSdkModule.kt` + `PixlogSdkPackage.kt`
   - Declare `implementation("com.facebook.react:react-android:0.85.3")` tapi **exclude** native libs dari AAR dependency:
     ```kotlin
     implementation("com.facebook.react:react-android:0.85.3") {
         // Exclude .so — SDK provides its own pre-built
         artifact {
             type = "aar"
         }
     }
     ```
   - Atau lebih clean: pakai `compileOnly` untuk react-android (Java API only), ship .so sendiri

2. **Host app** — simple consumer
   - `implementation("com.richard.pixlog:pixlog-sdk:1.0.0")`
   - Tidak perlu `useLocalAar`, `isForDemo`, `settings.consumer.gradle.kts`
   - Tidak perlu `src/consumer/`
   - Tidak perlu `pickFirsts`
   - Tidak perlu tahu tentang React Native sama sekali

3. **Fix `.so` conflict** — CRITICAL
   - SDK AAR ships ALL `.so` dari dev build (stripped)
   - Exclude `libreactnative.so` dari react-android AAR transitive
   - Atau: package react-android tanpa `.so` (Java-only dependency)

4. **build-sdk.sh** — single script
   ```bash
   # 1. npm install (one-time)
   # 2. Bundle JS
   # 3. Run RNGP + codegen + CMake (assembleRelease)
   # 4. Extract .so from build output
   # 5. Copy codegen + PackageList
   # 6. Publish fat AAR
   ```

---

## Implementation Priority

| Priority | Action | Impact |
|----------|--------|--------|
| 🔴 P0 | Fix `.so` conflict (exclude react-android's native) | Unblocks runtime |
| 🔴 P0 | Move ALL pre-built files into SDK AAR (not host) | Makes SDK portable |
| 🟡 P1 | Remove dual-mode complexity from host | Simplifies integration |
| 🟡 P1 | Create proper `build-sdk.sh` that produces fat AAR | Automates build |
| 🟢 P2 | Add ProGuard consumer rules in AAR | Prevents R8 issues |
| 🟢 P2 | Test di project Android terpisah | Validates portability |

---

## Conclusion

**Score: 4/14 ✅ (28%)**

Arsitektur saat ini adalah **proof of concept** yang berhasil membuktikan:
- ✅ Build tanpa node_modules possible
- ✅ AAR publishing works
- ✅ JS bundle ter-package

Tapi **belum production-ready** sebagai Embedded RN SDK karena:
- ❌ TurboModules crash (`.so` conflict)
- ❌ SDK tidak self-contained
- ❌ Host masih butuh banyak manual setup
- ❌ Tidak portable ke project lain

**Next step:** Refactor ke fat AAR approach dimana SDK module mengandung SEMUA artifacts (Java + .so + assets) dan host hanya perlu 1 line dependency.

