# Garis Besar Arsitektur Brownfield React Native (AAR + RNBridge)

Dokumen ini merangkum arsitektur **Brownfield React Native** pada project `pixlogrn`, di mana aplikasi Android utama (`android/app`) terisolasi dari `node_modules` dan proses kompilasi C++ melalui modul wrapper `rnbridge` serta distribusi `.aar`, namun tetap mendukung mode dinamis untuk kebutuhan *development*.

---

## 1. Konsep Utama

```mermaid
flowchart LR
    subgraph App["android/app (Main Android App)"]
        MainApp["MainApplication & MainActivity"]
        Impl["Business Logic & View\n(NewPixlogSDK, CoilImageView)"]
    end

    subgraph Bridge["android/rnbridge (RN Wrapper / AAR)"]
        Host["PixlogReactHost\n(DefaultReactNativeHost + ReactHost)"]
        Cpp["C++ / JNI Layer\n(CMake, Prefab, OnLoad.cpp, autolinking.cpp)"]
    end

    subgraph SDK["react-native-pixlog (Bridge Contract)"]
        Contract["Interfaces & Managers\n(RNPixlogSDKDelegate, CoilImageDelegate,\nCoilImageManager, RNPixlogSDKPackage)"]
    end

    MainApp -->|"setDelegate / setCoilImageDelegate"| Contract
    MainApp -->|"useLocalAar=true: AAR\nuseLocalAar=false: :rnbridge"| Host
    Host --> Contract
    Host --> Cpp
```

### Pemisahan Tanggung Jawab
1. **`android/app` (Aplikasi Utama Android)**
   * Tidak meng-compile C++ React Native dan tidak bergantung langsung pada `node_modules`.
   * Mengonsumsi `rnbridge` (sebagai project lokal saat dev, atau sebagai `.aar` dari `android/libs` saat mode AAR).
   * Mengimplementasikan *business logic* dan *native view* (misalnya `NewPixlogSDK` untuk navigasi TurboModule, dan `CoilImageView` + `CoilImageViewDelegate` untuk komponen Fabric).

2. **`android/rnbridge` (Wrapper & Native C++ Compiler)**
   * Bertanggung jawab penuh meng-compile layer C++/JNI (`CMakeLists.txt`, `Android-autolinking.cmake`, `OnLoad.cpp`, `autolinking.cpp`) dengan `prefab = true` dan `pickFirsts.add("**/*.so")`.
   * Membungkus `DefaultReactNativeHost` dan `ReactHost` (`PixlogReactHost`) serta dependensi React Native (`react-android:0.85.3`, `hermes-android`, `reanimated`, `worklets`, `safe-area-context`, `clipboard`, `react-native-pixlog`).
   * Dapat di-publish menjadi `.aar` multi-variant (`allVariants()`) ke local Maven (`android/libs/`) agar siap pakai oleh `app` tanpa `node_modules`.

3. **`react-native-pixlog` (Contract Bridge: TurboModule & Fabric)**
   * Menyediakan kontrak *interface* (`RNPixlogSDKDelegate`, `CoilImageDelegate`), *manager* (`RNPixlogSDKManager`, `CoilImageManager`), *codegen spec* (`NativeRNPixlogSDK.ts`, `NativeCoilImage.ts`), dan `RNPixlogSDKPackage`.
   * Tidak menaruh *business logic* aplikasi di dalam SDK; semua eksekusi diteruskan ke delegate yang didaftarkan oleh `android/app` melalui `RNPixlogSDK.getInstance()`.

---

## 2. Mode Dinamis: Development vs AAR Consumer

Project ini mendukung dua mode build yang diatur lewat `android/gradle.properties` (atau parameter CLI `-P`):

| Properti | Development Mode (`node_modules`) | AAR Consumer Mode (Tanpa `node_modules`) |
| :--- | :--- | :--- |
| `useLocalAar` | `false` | `true` |
| `isForDemo` | `false` (pakai Metro dev server) | `true` (pakai `index.android.bundle` di assets) |
| **Autolinking (`settings.gradle.kts`)** | Aktif (`autolinkLibrariesFromCommand()`) | Nonaktif (tidak memanggil Node/RN CLI) |
| **Modul `:rnbridge`** | Di-include & di-compile dari source | Tidak di-include; digantikan AAR `com.richard.pixlog:rnbridge:1.0.0` |
| **Dependensi C++ & `node_modules`** | Langsung dari `node_modules/*` & `rnlibs/pixlogsdk` | Mengambil pre-built `.aar` dari `android/libs/` |

### Cara Kerja di Konfigurasi Gradle
* **`android/settings.gradle.kts`**:
  * Jika `useLocalAar != "true"`, Gradle menjalankan `autolinkLibrariesFromCommand()`, meng-include `:rnbridge`, dan meng-include build `@react-native/gradle-plugin`.
  * Jika `useLocalAar == "true"`, Gradle hanya meng-include `:app` dan me-resolve library dari local Maven `android/libs/`.
* **`android/app/build.gradle.kts`**:
  * `useLocalAar == "true"` → `implementation("com.richard.pixlog:rnbridge:1.0.0")`
  * `useLocalAar != "true"` → `implementation(project(":rnbridge"))`
* **`android/rnbridge/build.gradle.kts`**:
  * Saat task Gradle mengandung `publish`, `autolinkLibrariesWithApp` dimatikan agar tidak bentrok dengan Prefab, dan dependensi RN diarahkan ke artefak Maven (`com.richard.pixlog:*`) yang sudah di-publish.

---

## 3. Alur Build & Publish AAR

Untuk memperbarui `.aar` setelah ada perubahan di JS/TS, TurboModule, Fabric Component, atau C++:
1. Jalankan script `scripts/build-aar.sh` (menggunakan `scripts/publish-module.gradle`) untuk:
   * Membuat bundle JS (`index.android.bundle`) jika mode demo/offline.
   * Mem-publish library pihak ketiga dan `rnbridge` ke `android/libs/` dengan `multipleVariants { allVariants() }`.
2. Ubah `useLocalAar=true` di `android/gradle.properties` (atau jalankan `./gradlew :app:assembleDebug -PuseLocalAar=true`) untuk memverifikasi bahwa `app` dapat build tanpa bergantung pada `node_modules`.

---
