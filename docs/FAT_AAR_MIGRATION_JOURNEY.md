# Perjalanan Migrasi ke Arsitektur Fat AAR (Embedded RN SDK) 🚀

Dokumen ini mencatat seluruh proses, tantangan, dan solusi dalam mengubah proyek Pixlog dari sekadar *proof of concept* menjadi sebuah **Embedded React Native SDK yang Production-Ready (Fat AAR)**. Target akhir kita adalah mencapai skor 100% dari rekomendasi audit.

---

## 1. Kondisi Awal & Masalah Utama
Pada awalnya, proyek ini memiliki dua mode (Dev dan Consumer), tetapi mode Consumer masih sangat "kotor" dan menyulitkan Host App:
- Host App (`app`) dipaksa memuat file Java hasil Codegen dan file `.so` secara manual dari folder `app/src/consumer`.
- Terjadi konflik library C++ (`.so` conflict) antara `libreactnative.so` dari versi React Native asli dan versi lokal yang berujung pada *crash*.
- Host App memerlukan banyak konfigurasi *workaround* di `build.gradle.kts` seperti `packaging.jniLibs.pickFirsts` dan injeksi *sourceSets*.
- Tidak portabel; Host App tahu terlalu banyak tentang jeroan React Native.

## 2. Fase Refaktorisasi Arsitektur (Sentralisasi ke `rnbridge`)
Langkah pertama yang kita lakukan adalah memindahkan semua beban integrasi RN dari Host App ke dalam modul AAR mandiri (`rnbridge`):
1. **Memindahkan Kelas TurboModule**: `PixlogSdkModule.kt` dan `PixlogSdkPackage.kt` dipindah secara fisik ke `rnbridge`.
2. **Memindahkan Codegen**: File Java hasil *autolinking* dan Codegen (`NativeLocalStorageSpec.java` & `PackageList.java`) disatukan ke dalam *source code* `rnbridge`.
3. **Pembersihan Host App**: Menghapus folder `app/src/consumer/` sepenuhnya dan membersihkan `app/build.gradle.kts` dari semua logika *workaround* C++.

## 3. Fase Otomatisasi Build (Script `build-aar.sh`)
Kita mengubah skrip `build-aar.sh` agar cerdas dalam membungkus file ke dalam AAR:
- Skrip otomatis *switch* ke **DEV mode** sebelum proses build agar React Native Gradle Plugin (RNGP) berjalan dan menghasilkan file C++.
- Skrip menyalin `libreactnative.so` dan `libappmodules.so` langsung ke dalam folder `jniLibs` di `rnbridge` sebelum AAR di-*publish* ke Maven lokal.

## 4. Rintangan Terbesar: *Silently Failing TurboModules* (`PlatformConstants` Crash)
Saat kita mencoba mode Consumer, aplikasi sukses di-build (sukses kompilasi). Namun ketika dijalankan, muncul error *Runtime* yang fatal dari JavaScript:
> `Invariant Violation: TurboModuleRegistry.getEnforcing(...): 'PlatformConstants' could not be found. Verify that a module by this name is registered in the native binary.`

**Analisis Root Cause:**
- Meskipun `libreactnative.so` dan `libappmodules.so` sudah ada di dalam AAR, modul inti (`PlatformConstants`) gagal ditemukan oleh JS.
- Usut punya usut, Android's `SoLoader` ternyata **gagal memuat `libappmodules.so`** secara diam-diam (silently).
- Kenapa gagal dimuat? Karena `libappmodules.so` memiliki dependensi terhadap pustaka C++ dari *third-party package* (yaitu `libreact_codegen_safeareacontext.so`). File ini terlewat dan tidak kita masukkan ke dalam AAR!
- Karena C++ gagal *load*, fungsi registrasi TurboModule (`JNI_OnLoad`) tidak pernah tereksekusi.

**Solusi Jitu:**
- Kita merombak `build-aar.sh` dengan perintah iteratif untuk mencari dan menyalin **seluruh** pustaka Codegen pihak ketiga (`libreact_codegen_*.so`) dari direktori build `cxx` ke dalam `jniLibs` milik AAR.

## 5. Hasil Akhir: Kesuksesan Fat AAR 🎉
Dengan masuknya seluruh `.so` dependencies, kita akhirnya memiliki `rnbridge-1.0.0.aar` yang merupakan **True Fat AAR**.
- **100% Self-Contained:** AAR ini sudah mencakup JS Bundle (`index.android.bundle`), Java Classes (Codegen & TurboModules), dan *semua* pustaka C++ yang saling terkait.
- **Plug & Play:** Android Developer kini hanya perlu menambahkan satu baris di dependensinya (`implementation("com.richard.pixlog:rnbridge:1.0.0")`) di mode Consumer, tanpa perlu pusing soal node_modules, Metro Bundler, atau konflik C++.

Misi mencapai arsitektur Embedded RN SDK yang sempurna telah selesai! 🚀
