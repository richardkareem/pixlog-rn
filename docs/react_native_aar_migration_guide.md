# Migrasi React Native Bridge ke Local AAR Consumer Model

Dokumen ini merangkum seluruh langkah, file yang diubah/ditambahkan, serta daftar error dan solusi dari awal proses memisahkan integrasi React Native ke dalam modul mandiri (`rnbridge`) yang didistribusikan dalam bentuk AAR.

---

## 🎯 Latar Belakang & Tujuan
**Tujuan Utama:** Memisahkan tanggung jawab kompilasi C++ (`.so`) dan *React Native lifecycle* ke dalam modul mandiri `rnbridge`. Modul utama Android (`app`) tidak boleh lagi berurusan dengan setup C++, JNI, ataupun build dari *source*, melainkan hanya bertugas sebagai **consumer** yang memakan file pre-built `.aar`.

---

## 🛠️ Langkah-Langkah Implementasi

### Step 1: Membuat Skrip Maven Publish
Kita membutuhkan cara seragam untuk mem-publish (mengekspor) file AAR dari `rnbridge` maupun module 3rd-party React Native ke direktori lokal.
- **File Ditambahkan:** `scripts/publish-module.gradle`
- **Fungsi:** Menggunakan `maven-publish` plugin untuk mengonfigurasi `groupId`, `artifactId`, `version`, dan tujuan folder penyimpanan (`android/libs`).

### Step 2: Konfigurasi `rnbridge` untuk Ekspor AAR
Modul `rnbridge` perlu dikonfigurasi agar tidak hanya menjadi library biasa, namun juga mendukung *Prefab* (untuk C++ libs) dan *publishing*.
- **File Diubah:** `android/rnbridge/build.gradle.kts`
- **Perubahan:**
  1. Mengaktifkan `buildFeatures { prefab = true }`.
  2. Menambahkan `packaging { jniLibs { pickFirsts.add("**/*.so") } }` untuk mencegah tabrakan file `.so`.
  3. Mendaftarkan `publish-module.gradle` sebagai script utama publikasi.

### Step 3: Membuat Bash Script Otomatisasi (Build AARs)
Untuk mem-publish `rnbridge` beserta seluruh modul React Native (*reanimated, worklets, clipboard, safe-area-context*), kita membuat sebuah skrip bash otomatis.
- **File Ditambahkan:** `scripts/build-aar.sh`
- **Fungsi:**
  1. Melakukan *bundle* JavaScript menggunakan Metro (`index.android.bundle`).
  2. Mempersiapkan folder `android/libs/` lokal.
  3. Menginjeksi (*patching*) blok `publishing` ke dalam file `build.gradle` milik setiap library `node_modules`.
  4. Menjalankan perintah Gradle (misal: `./gradlew :react-native-reanimated:publishDefaultPublicationToLocalRepository`) secara berurutan.

---

## 🐛 Daftar Error yang Terjadi & Cara Fix (Troubleshooting)

### Error 1: `EvalIssueException` (Duplicate Single Variant)
- **Error:** `A problem occurred evaluating project ':react-native-reanimated' ... publishArtifactId`
- **Penyebab:** Pada percobaan awal, blok `singleVariant("release")` ditulis secara *hardcode* di dalam `publish-module.gradle`, sekaligus diinjeksi juga oleh script `build-aar.sh`. Hal ini menyebabkan deklarasi ganda di dalam Gradle.
- **Solusi:** 
  Menghapus *hardcoded variant* dari `publish-module.gradle` dan memindahkan kontrol seutuhnya ke `build-aar.sh`. Skrip bash ditambahkan logika pengecekan `grep` agar hanya menginjeksi blok `publishing` jika file tersebut belum pernah di-patch.

### Error 2: `ProcessException` (Prefab ABI Collision / Double Link)
- **Error:** `[CXX1211] ... library react_nativemodule_core is defined in more than one module` saat build App.
- **Penyebab:** React Native memiliki mekanisme *Autolinking* bawaan (`autolinkLibrariesWithApp()`). Di satu sisi App mengambil modul via AAR (`api(com.richard.pixlog:react-native-reanimated)`), namun di sisi lain script Autolink memaksa linking ulang dari *source*.
- **Solusi:**
  Memodifikasi `android/rnbridge/build.gradle.kts`. Menambahkan flag argumen `-PisPublishing=true` saat skrip AAR berjalan. Jika flag ini aktif, mekanisme *Autolinking* React Native untuk dependencies **dinonaktifkan** sepenuhnya:
  ```kotlin
  val isPublishing = project.hasProperty("isPublishing") && project.property("isPublishing") == "true"
  if (!isPublishing) {
      apply(from = "../../node_modules/@react-native-community/cli-platform-android/native_modules.gradle")
      val autolinkLibrariesWithApp = extra["autolinkLibrariesWithApp"] as (Project) -> Unit
      autolinkLibrariesWithApp(project)
  }
  ```

### Error 3: Fatal Signal 11 `SIGSEGV` (C++ ABI Mismatch Runtime Crash)
- **Error:** Aplikasi mengalami Force Close (Crash) saat memasuki screen React Native dengan error di logcat: `Fatal signal 11 (SIGSEGV), code 1 (SEGV_MAPERR) ... HostPlatformViewProps`.
- **Penyebab:** Awalnya, AAR selalu di-generate menggunakan variant **Release** (yakni `singleVariant("release")`). Namun App Android di-build menggunakan mode **Debug** (`app:assembleDebug`). Pada ekosistem C++ React Native Fabric (terutama `reanimated` dan `worklets`), layout memori class dan C++ `std::function` berbeda drastis antara Debug vs Release, menyebabkan *pointer crash* (segmentation fault) di level mesin.
- **Solusi:** (Lihat Langkah Dinamis di Bawah)

---

## 🌟 Solusi Final Dinamis (Multiple Variants)

Untuk menyelesaikan isu *SIGSEGV* secara elegan tanpa *hardcode* ke *Debug*, kita mengubah arsitektur publishing AAR menjadi mendukung **Variant-Aware Dependency Resolution** milik Gradle.

1. **Mengganti `singleVariant` dengan `multipleVariants`**
   Di `rnbridge/build.gradle.kts` serta seluruh *node_modules*, kode publishing diubah dari `singleVariant("release")` menjadi:
   ```kotlin
   publishing {
       multipleVariants {
           withSourcesJar()
           allVariants()
       }
   }
   ```
2. **Menggunakan `default` Maven Publication**
   Pada `scripts/publish-module.gradle`, komponen publish diubah menargetkan komponen `"default"` yang di-generate otomatis oleh `multipleVariants`.
3. **Efek `.module` (Gradle Metadata)**
   Kini script `build-aar.sh` akan mem-publish file `.aar` untuk **Debug** dan **Release** sekaligus secara berbarengan, serta menghasilkan file metadata `*-1.0.0.module`.
4. **Keuntungan Dinamis:**
   Ketika `app` Android dijalankan dengan `./gradlew :app:assembleDebug`, Gradle akan otomatis membaca file `.module` dan memilih `rnbridge-1.0.0-debug.aar`. Saat rilis produksi, ia akan otomatis mengambil `-release.aar`. Tidak ada lagi *ABI mismatch* atau `SIGSEGV`!

---

## 🚀 Cara Menjalankan (Workflow Baru)

Setiap ada perubahan pada kode React Native, ikuti 2 tahap berikut:

1. **Generate AARs Terlebih Dahulu**
   ```bash
   bash scripts/build-aar.sh
   ```
   *Skrip ini akan membuat JS Bundle, melakukan patching, mengompilasi AAR, dan menaruh semuanya ke dalam folder `android/libs/`.*

2. **Jalankan Aplikasi Android (Local AAR Consumer Mode)**
   ```bash
   cd android
   ./gradlew :app:assembleDebug -PuseLocalAar=true
   ```
   *Modul utama Android akan build secara normal (cepat) tanpa peduli kerumitan C++ React Native karena hanya menarik file `.aar` lokal.*
