# React Native Brownfield .so Crash Resolution Rule

Jika kamu sedang mengerjakan tugas integrasi React Native ke aplikasi Android (Brownfield) di *project* manapun, dan menemui *crash* yang berhubungan dengan:
- Gagal memuat *shared libraries* C++ (`.so` files)
- `UnsatisfiedLinkError` terkait file React Native C++
- Konflik autolinking atau build C++ pada **New Architecture (Fabric/Bridgeless)**

Maka **WAJIB** menerapkan pola arsitektur **RNBridge Wrapper**. 
Sebagai referensi kode utama, silakan merujuk ke modul `rnbridge` di workspace ini:
👉 `/Users/richardkareem/nosync/my-workspace/learn-android-kotlin/pixlogrn/android/rnbridge`

## Ringkasan Arsitektur RNBridge
Alih-alih membiarkan aplikasi utama (app) melakukan inisialisasi RN dan meng-compile `node_modules` + C++ secara langsung, buatlah sebuah modul Android Library (`.aar`) terpisah (misalnya `rnbridge`) dengan karakteristik berikut:

### 1. Konfigurasi Build (`build.gradle.kts` di modul wrapper)
*   Gunakan plugin `maven-publish` dan `com.android.library`.
*   Ubah dependensi standar `react-native` menjadi `react-android` secara langsung:
    ```kotlin
    configurations.all {
        resolutionStrategy {
            dependencySubstitution {
                substitute(module("com.facebook.react:react-native"))
                    .using(module("com.facebook.react:react-android:0.85.3")) // Sesuaikan versi
            }
        }
    }
    ```
*   Aktifkan *Native Build (CMake)* dan `prefab = true` agar C++ terekspos.
*   Tambahkan *packaging options* `pickFirsts.add("**/*.so")` untuk mengatasi bentrokan *shared library*.
*   Matikan task *autolinking* bawaan saat *publish* AAR.

### 2. Inisialisasi React Native
*   Gunakan `DefaultReactNativeHost` yang menangani inisialisasi *New Architecture* (`isNewArchEnabled = true`) dan Hermes (`isHermesEnabled = true`).
*   Inisialisasi *context* menggunakan `getDefaultReactHost(applicationContext, reactNativeHost)`.
*   Aplikasi utama **TIDAK BOLEH** menyentuh `ReactInstanceManager` secara manual jika menggunakan React Native >= 0.68 di mode *New Architecture*.

### 3. Layer C++ / JNI 
*   Buat `CMakeLists.txt` sendiri yang me-load `ReactNative-application.cmake` dan `Android-autolinking.cmake`.
*   Buat *entry point* `OnLoad.cpp` (mengandung `JNI_OnLoad`) yang meregistrasi TurboModule *provider* dan *component registry* ke dalam JNI C++.

Dengan cara ini, aplikasi utama hanya akan mengonsumsi `.aar` yang sudah matang dan bebas dari proses *build* C++ yang tumpang tindih.
