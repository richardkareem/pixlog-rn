# React Native AAR Build Guide

Dokumentasi untuk build system yang membungkus React Native menjadi AAR, sehingga Android developer tidak perlu menjalankan `npm install`.

---

## Overview

Project ini memiliki 2 mode:

| Mode | Target User | Node Modules | Metro | Build Command |
|------|-------------|:---:|:---:|---|
| **Dev** | RN Developer | ✅ | ✅ | `./gradlew :app:assembleDebug` |
| **Consumer** | Android Developer | ❌ | ❌ | `./gradlew :app:assembleDebug` |

---

## Architecture

```
pixlogrn/
├── android/
│   ├── app/                     ← Native Android app (consumer)
│   ├── rnbridge/                ← Library module (produces AAR)
│   │   ├── build.gradle.kts
│   │   └── src/main/
│   │       ├── assets/
│   │       │   └── index.android.bundle   ← Pre-bundled JS
│   │       └── AndroidManifest.xml
│   ├── libs/                    ← Local Maven repo (published AARs)
│   │   └── com/richard/pixlog/
│   │       ├── rnbridge/1.0.0/
│   │       ├── react-native-clipboard/1.16.3/
│   │       └── react-native-safe-area-context/5.5.2/
│   ├── assets/
│   │   └── index.android.bundle   ← Bundle for demo mode (dev)
│   ├── settings.gradle.kts         ← Active settings (dev/consumer)
│   ├── settings.consumer.gradle.kts ← Consumer settings template
│   └── gradle.properties           ← Mode flags
├── scripts/
│   ├── build-aar.sh             ← Build + publish all AARs
│   ├── switch-mode.sh           ← Switch dev ↔ consumer
│   └── publish-module.gradle    ← Reusable maven-publish config
└── package.json
```

---

## Published AARs

| AAR | Artifact | Version |
|-----|----------|---------|
| RN Bridge (aggregator) | `com.richard.pixlog:rnbridge` | `1.0.0` |
| Clipboard | `com.richard.pixlog:react-native-clipboard` | `1.16.3` |
| Safe Area Context | `com.richard.pixlog:react-native-safe-area-context` | `5.5.2` |

`rnbridge` AAR transitively includes:
- `com.facebook.react:react-android:0.85.3`
- `com.facebook.hermes:hermes-android:250829098.0.10`
- Clipboard + Safe Area Context AARs
- Pre-bundled `index.android.bundle`

---

## Gradle Properties (`android/gradle.properties`)

| Property | Default | Description |
|----------|---------|-------------|
| `useLocalAar` | `false` | `true` = consumer mode (AAR), `false` = dev mode (node_modules) |
| `isForDemo` | `true` | `true` = pakai pre-built bundle, `false` = pakai Metro bundler |

---

## Workflows

### RN Developer (Dev Mode)

```bash
# 1. Install dependencies
npm install

# 2. Start Metro bundler (jika isForDemo=false)
npm start

# 3. Build & run
cd android && ./gradlew :app:assembleDebug

# 4. Setelah ada perubahan JS/native, rebuild AARs
npm run build:aar
```

### Android Developer (Consumer Mode)

```bash
# 1. Switch ke consumer mode
bash scripts/switch-mode.sh consumer

# 2. Build (tanpa npm, tanpa Metro)
cd android && ./gradlew :app:assembleDebug

# 3. Install APK
adb install app/build/outputs/apk/debug/app-debug.apk
```

### Switch Modes

```bash
# Switch ke consumer mode (Android developer)
bash scripts/switch-mode.sh consumer

# Switch ke dev mode (RN developer)
bash scripts/switch-mode.sh dev
```

---

## Build AAR (Rebuild setelah perubahan)

```bash
npm run build:aar
```

Script `build-aar.sh` melakukan:
1. **Bundle JS** → `rnbridge/src/main/assets/index.android.bundle`
2. **Sync bundle** → `android/assets/index.android.bundle` (untuk demo mode)
3. **Patch native modules** dengan `maven-publish` plugin
4. **Publish AARs** ke `android/libs/`:
   - `:react-native-clipboard_clipboard`
   - `:react-native-safe-area-context`
   - `:rnbridge`

---

## IS_FOR_DEMO Flag

Mengontrol apakah app menggunakan pre-built bundle atau Metro bundler.

| `isForDemo` | Bundle Source | Developer Support | Use Case |
|---|---|---|---|
| `true` | `assets/index.android.bundle` | ❌ No hot reload | Demo, testing, consumer mode |
| `false` | Metro bundler (localhost:8081) | ✅ Hot reload | Active RN development |

Diatur di `gradle.properties`:
```properties
isForDemo=true   # atau false
```

---

## Consumer Mode — Technical Details

Saat `useLocalAar=true`:

1. **`settings.gradle.kts`** menggunakan `settings.consumer.gradle.kts`:
   - Tidak ada `includeBuild("../node_modules/...")`
   - Tidak ada `autolinkLibrariesFromCommand()`
   - Hanya resolve dari Google Maven, Maven Central, dan `android/libs/`

2. **`build.gradle.kts` (root)** skip `react-native-gradle-plugin` classpath

3. **`app/build.gradle.kts`**:
   - Skip `com.facebook.react` plugin
   - Gunakan `implementation("com.richard.pixlog:rnbridge:1.0.0")` sebagai dependency
   - Include `src/consumer/java/` yang berisi:
     - `PackageList.java` — committed version (replaces autolinking-generated)
     - `NativeLocalStorageSpec.java` — committed codegen output
   - Include `src/consumer/jniLibs/` yang berisi:
     - `libreactnative.so` (arm64-v8a, armeabi-v7a, x86, x86_64)
     - File ini di-build saat dev mode dan mengandung **semua TurboModule registrations** (core + clipboard + custom)
   - `packaging.jniLibs.pickFirsts` — memastikan `.so` kita menang over react-android's vanilla .so

4. **Resolution strategy** — `com.facebook.react:react-native:+` → `react-android:0.85.3`

### Kenapa butuh pre-built libreactnative.so?

New Architecture membutuhkan C++ compilation yang register semua TurboModules ke JSI layer. Tanpa react gradle plugin + CMake build, module seperti `RNCClipboard` dan bahkan core `PlatformConstants` tidak ter-register. Solusinya: extract `.so` yang sudah di-build saat dev mode (berisi semua registrations) dan commit untuk consumer mode.

---

## Menambah Native Module Baru

Jika ingin menambah library RN native baru (contoh: `react-native-maps`):

1. **Install di project RN:**
   ```bash
   npm install react-native-maps
   ```

2. **Verify autolinking (dev mode):**
   ```bash
   npx react-native config
   ```

3. **Patch module di `build-aar.sh`:**
   Tambah entry baru di Step 4 (`inject_publish`) dan Step 5 (gradlew publish)

4. **Update `rnbridge/build.gradle.kts`:**
   Tambah `api("com.richard.pixlog:react-native-maps:x.y.z")`

5. **Update `src/consumer/java/.../PackageList.java`:**
   Tambah package registration

6. **Rebuild:**
   ```bash
   npm run build:aar
   ```

---

## Troubleshooting

### `Could not find com.facebook.react:react-native:+`
→ Resolution strategy belum aktif. Pastikan `app/build.gradle.kts` memiliki:
```kotlin
configurations.all {
    resolutionStrategy {
        dependencySubstitution {
            substitute(module("com.facebook.react:react-native"))
                .using(module("com.facebook.react:react-android:0.85.3"))
        }
    }
}
```

### `Could not find com.facebook.react:react-native-gradle-plugin`
→ Kamu di consumer mode tapi `settings.gradle.kts` masih dev mode. Run:
```bash
bash scripts/switch-mode.sh consumer
```

### TurboModuleRegistry error at runtime
→ Pastikan `PackageList.java` di `src/consumer/java/` mendaftarkan semua packages:
- `ClipboardPackage()`
- `SafeAreaContextPackage()`
- Dan custom `PixlogSdkPackage()` (dari MainApplication)

### Metro not connecting (isForDemo=false)
→ Pastikan device/emulator bisa akses localhost:8081. Untuk device fisik:
```bash
adb reverse tcp:8081 tcp:8081
```

---

## File Reference

| File | Description |
|------|-------------|
| `scripts/build-aar.sh` | Build & publish semua AARs |
| `scripts/switch-mode.sh` | Switch dev ↔ consumer mode |
| `scripts/publish-module.gradle` | Reusable maven-publish untuk native modules |
| `android/rnbridge/build.gradle.kts` | AAR library module config |
| `android/settings.consumer.gradle.kts` | Template settings untuk consumer mode |
| `android/app/src/consumer/java/` | Committed PackageList + codegen untuk consumer |
| `android/libs/` | Local Maven repo (output AARs) |
| `android/gradle.properties` | `useLocalAar`, `isForDemo` flags |
