# Migrasi React Native 0.86 ke Fat AAR (Pure Consumer Mode)

Dokumen ini berisi rangkuman langkah-langkah yang dilakukan agen Antigravity untuk mengatasi *crash* `PlatformConstants` dan migrasi proyek ke mode *Pure Consumer* Fat AAR pada React Native 0.86.

## 1. Analisis Masalah Awal (Crash `PlatformConstants`)

Aplikasi host awalnya mengalami crash dengan pesan:
```
Invariant Violation: TurboModuleRegistry.getEnforcing(...): 'PlatformConstants' could not be found.
```
**Penyebab Utama:**
Proyek Host App (`android/app`) mengaplikasikan plugin `com.facebook.react` (`id("com.facebook.react")`) dan mencoba melakukan *autolinking* atau memuat modul React Native langsung dari `node_modules`. Namun karena Host App juga mengkonsumsi `android-rn-bridge.aar` yang memiliki library React Native statis (dari proses Fat AAR yang belum sempurna), terjadi konflik inisialisasi antara modul statis (dalam AAR) dan modul dinamis (di Host App). 

## 2. Tujuan Migrasi (Pure Consumer Mode)

Untuk menyelesaikan masalah ini secara tuntas tanpa mode-switching (*dev* vs *consumer*), arsitektur disederhanakan menjadi **Pure Consumer Mode**:
1. **Host App (`brimod-monorepo/android/app`)**: Murni sebagai aplikasi Native Android. Tidak memerlukan plugin `com.facebook.react` atau dependensi `react-native` secara langsung. Semua fungsionalitas React Native disuplai dari AAR.
2. **Bridge Library (`android-rn-bridge`)**: Memiliki plugin `com.facebook.react`, melakukan Autolinking untuk semua modul pihak ketiga, membundel `.so` files (JNI libraries), dan di-*compile* menjadi Fat AAR tunggal.

## 3. Langkah-Langkah Perbaikan (Langkah demi Langkah)

### A. Membersihkan Host App dari Ketergantungan React Native
Host App dibersihkan dari semua logika React Native yang redundan:
- Menghapus `id("com.facebook.react")` dari `android/app/build.gradle.kts`.
- Menghapus konfigurasi `react { ... }` dari Host App.
- Host App kini hanya bergantung pada: `implementation(project(":android-rn-bridge"))` (selama fase pengembangan). 

### B. Menyesuaikan Script `sync-native-libs.js`
Karena `brimod-monorepo` adalah struktur monorepo di mana `node_modules` berada di *root*, Gradle Plugin React Native kebingungan dalam menentukan *path* ke `react-native` dan `@react-native/codegen`.
Script `sync-native-libs.js` disesuaikan agar:
1. Menyuntikkan konfigurasi **`reactNativeDir`** dan **`codegenDir`** yang absolut pada `subproject.react { }` agar semua third-party libraries dapat mengetahui lokasi React Native.
2. **Mematikan tugas (Task) Codegen (`generateCodegenSchemaFromJavaScript` & `generateCodegenArtifactsFromSchema`)** untuk semua modul (karena ini adalah Fat AAR dan kode C++ pre-compiled sudah tersedia, sehingga menghindari error `MODULE_NOT_FOUND` dari path `node_modules` yang dievaluasi secara salah oleh Node.js dari sisi sub-directory).
3. Melakukan injeksi repositori Maven (`mavenLocal`, `google`, `mavenCentral`) secara merata ke dalam semua *library* agar tidak terjadi error "Repository not found".

### C. Pembuatan Script `build-aar.sh`
Dibuat sebuah *script bash* `build-aar.sh` pada level *root* untuk mempercepat proses instalasi modul:
1. **Skipping JS Bundling**: Pengguna sudah memiliki sistem *init bundle*, jadi bundling JS via CLI Metro bisa dilewati (*skip*).
2. **Kompilasi AAR**: Script ini mengeksekusi `./gradlew :android-rn-bridge:assembleRelease` dan me-lokasikan file `.aar` akhir yang siap di-*deploy* atau dihubungkan ke Maven Local.

### D. Penyesuaian `BaseApp.kt` pada Host App
Karena Host App tidak lagi memiliki plugin `com.facebook.react`, fitur Autolinking CLI (yang biasanya menghasilkan `PackageList.java`) **tidak beroperasi**.
Sebagai gantinya, semua `ReactPackage` didaftarkan secara manual pada method `createReactPackagesList()` di dalam `BaseApp.kt`:
```kotlin
fun createReactPackagesList(): List<ReactPackage> {
    return mutableListOf(
        MainReactPackage(),
        RNBrimodSDKPackage(),
        // Third-party packages harus ditambahkan secara eksplisit
        FastImageViewPackage(),
        CameraRollPackage(),
        ClipboardPackage()
        // Dll.
    )
}
```

## Kesimpulan
Melalui arsitektur Pure Consumer Mode, kita memastikan bahwa hanya ada satu *instance* dari React Native JNI libraries yang di-*load* ke memori saat aplikasi berjalan, dan itu bersumber langsung dari `android-rn-bridge.aar`. Pendekatan ini berhasil menghilangkan error `PlatformConstants` dan `BaseViewManagerInterface` secara permanen.