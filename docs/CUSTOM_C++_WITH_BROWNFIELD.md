# Panduan Integrasi Custom C++ pada Android Brownfield + React Native New Architecture + Hermes

## Tujuan

Dokumen ini menjelaskan aturan yang **WAJIB** diikuti ketika project Android Brownfield memiliki:

* React Native (New Architecture)
* Hermes (`hermesEnabled=true`)
* `newArchEnabled=true`
* React Native Reanimated
* Custom C++ library

Tujuannya adalah mencegah crash ketika membuka React Native screen, terutama crash yang berhubungan dengan JSI, Hermes, TurboModules, Fabric, dan Reanimated.

---

# Arsitektur yang Benar

```
Android Application
        │
        ▼
ReactHost / ReactNativeHost
        │
        ▼
React Native
        │
        ├── Hermes Runtime
        ├── JSI Runtime
        ├── TurboModules
        ├── Fabric
        └── Reanimated
                │
                ▼
        Custom C++ Library
```

**Prinsip utama:**

> Custom C++ hanyalah "plugin" yang menggunakan runtime milik React Native.

Bukan membuat runtime sendiri.

---

# Rule 1

## Jangan Pernah Membuat Hermes Runtime Sendiri

❌ Salah

```cpp
auto runtime = facebook::hermes::makeHermesRuntime();
```

atau

```cpp
std::unique_ptr<jsi::Runtime> runtime;
```

atau

```cpp
new HermesRuntime(...)
```

Semua contoh di atas akan membuat runtime kedua.

Pada New Architecture hanya boleh ada SATU runtime.

✔ Benar

```cpp
void install(jsi::Runtime &runtime)
{
    ...
}
```

Runtime harus diberikan oleh React Native.

---

# Rule 2

## Jangan Mengompilasi Hermes Sendiri

Project tidak boleh memiliki:

```
add_subdirectory(hermes)
```

atau

```
add_subdirectory(jsi)
```

atau

```
FetchContent(Hermes)
```

atau source Hermes yang dicopy manual.

Gunakan Hermes bawaan React Native.

---

# Rule 3

## Jangan Membawa Copy JSI Sendiri

Pastikan project tidak memiliki folder seperti:

```
third_party/jsi
```

atau

```
external/jsi
```

atau

```
vendor/jsi
```

Semua include harus berasal dari React Native.

Contoh:

```cpp
#include <jsi/jsi.h>
```

tetapi header tersebut harus berasal dari React Native.

Bukan hasil copy project lain.

---

# Rule 4

## Jangan Duplicate Folly

Sering terjadi project meng-copy:

```
folly/
```

atau

```
fbjni/
```

atau

```
react/
```

sendiri.

Ini dapat menyebabkan:

* symbol conflict
* ODR violation
* random crash

Gunakan dependency bawaan React Native.

---

# Rule 5

## Jangan Menyimpan Runtime Global

❌ Salah

```cpp
jsi::Runtime *runtime;
```

atau

```cpp
static Runtime *runtime;
```

atau singleton runtime.

Runtime dapat dihancurkan ketika React Instance di-recreate.

Pointer tersebut menjadi dangling pointer.

✔ Lebih aman

```cpp
void execute(jsi::Runtime &runtime)
{
    ...
}
```

atau gunakan lifecycle React Native.

---

# Rule 6

## Jangan Install Saat Application.onCreate()

Pada New Architecture,

Runtime BELUM ADA ketika:

```
Application.onCreate()
```

atau

```
MainActivity.onCreate()
```

Jangan melakukan:

```
installJSI()
```

di sana.

Runtime baru tersedia setelah React Instance selesai dibuat.

---

# Rule 7

## Install Setelah Runtime Siap

Gunakan mekanisme resmi New Architecture.

Misalnya:

* RuntimeExecutor
* TurboModule initialization
* Native Module initialization
* ReactInstanceEventListener
* mekanisme resmi yang diberikan React Native

Jangan membuat runtime sendiri.

---

# Rule 8

## Jangan Memanggil JNI Sebelum React Runtime Siap

Semua kode seperti:

```
nativeInstall()
```

harus dipastikan berjalan ketika runtime sudah tersedia.

Jangan dipanggil terlalu awal.

---

# Rule 9

## Gunakan STL yang Sama

Pastikan semua library menggunakan

```
c++_shared
```

Jangan ada campuran:

```
c++_static
```

dan

```
c++_shared
```

Karena dapat menyebabkan:

* duplicate std::string
* duplicate exception
* allocator conflict

---

# Rule 10

## ABI Harus Sama

Semua library harus dibangun menggunakan ABI yang sama.

Misalnya:

```
arm64-v8a
```

atau

```
armeabi-v7a
```

Jangan mencampur hasil build berbeda.

---

# Rule 11

## NDK Harus Konsisten

Gunakan NDK yang sama dengan React Native.

Jangan membangun custom C++ menggunakan NDK yang jauh berbeda.

---

# Rule 12

## Jangan Duplicate JNI_OnLoad

Jika custom library berada pada file `.so` sendiri:

```
libcustom.so
```

maka memiliki

```
JNI_OnLoad()
```

tidak masalah.

Namun jika semua object digabung menjadi satu `.so`, hanya boleh ada SATU `JNI_OnLoad`.

---

# Rule 13

## Jangan Mengubah Namespace Facebook

Hindari membuat:

```cpp
namespace facebook
{
namespace jsi
{
...
}
}
```

untuk class buatan sendiri.

Gunakan namespace project sendiri.

---

# Rule 14

## Reanimated Memiliki Installer Sendiri

Reanimated akan melakukan:

* install scheduler
* install worklet runtime
* install host function
* install UI runtime

Jangan mencoba mengulang proses tersebut.

Jangan melakukan monkey patch terhadap runtime Reanimated.

---

# Rule 15

## Jangan Override Runtime Milik Reanimated

Custom C++ tidak boleh:

* mengganti Runtime
* mengganti Scheduler
* mengganti CallInvoker
* mengganti RuntimeExecutor

Semua komponen tersebut dimiliki React Native.

---

# Rule 16

## Gunakan API Resmi React Native

Prioritaskan penggunaan:

* RuntimeExecutor
* CallInvoker
* TurboModule
* Fabric API
* JSI API resmi

Jangan mengakses object internal Hermes yang tidak didokumentasikan.

---

# Rule 17

## Jangan Bergantung pada Detail Internal Hermes

Hindari include seperti:

```
hermes/VM/*
```

atau

```
hermes/BCGen/*
```

atau API internal lainnya.

Gunakan JSI sebagai abstraction layer.

---

# Rule 18

## Jangan Menyimpan Reference ke JS Object

Contoh berbahaya:

```cpp
jsi::Object object;
```

yang disimpan secara global.

Object JavaScript dapat di-GC.

Lebih aman hanya digunakan pada scope eksekusi.

---

# Rule 19

## Selalu Asumsikan React Instance Bisa Direcreate

Pada Android:

* Activity restart
* Configuration change
* Developer reload
* Fast Refresh
* Process recreation

dapat menyebabkan Runtime baru dibuat.

Semua state C++ harus siap menghadapi kondisi tersebut.

---

# Rule 20

## Jangan Mengasumsikan Hanya Ada Satu React Instance

Ke depan React Native memungkinkan lebih dari satu ReactHost.

Jangan membuat desain yang mengasumsikan hanya ada satu Runtime global.

---

# Checklist untuk Agent

Sebelum menerima implementasi C++ apa pun, lakukan pengecekan berikut:

* Apakah project membuat Hermes Runtime sendiri?
* Apakah project meng-copy JSI?
* Apakah project meng-copy Hermes?
* Apakah project meng-copy Folly?
* Apakah ada Runtime global?
* Apakah install dilakukan sebelum Runtime siap?
* Apakah Runtime berasal dari React Native?
* Apakah menggunakan RuntimeExecutor?
* Apakah menggunakan API resmi React Native?
* Apakah ada duplicate `JNI_OnLoad`?
* Apakah STL menggunakan `c++_shared` secara konsisten?
* Apakah ABI dan NDK konsisten?
* Apakah ada pointer atau reference ke object JSI yang disimpan melewati lifecycle runtime?
* Apakah ada dependensi terhadap API internal Hermes atau implementasi internal Reanimated?

Jika salah satu jawaban adalah **YA** pada kondisi yang dilarang, hentikan implementasi dan jelaskan potensi masalah beserta solusi yang sesuai dengan arsitektur React Native New Architecture.

---

# Prinsip Emas

Pada React Native New Architecture dengan Hermes:

* React Native adalah pemilik (`owner`) dari Hermes Runtime.
* React Native adalah pemilik (`owner`) dari JSI Runtime.
* Reanimated adalah tamu (`guest`) yang memasang kemampuan tambahan (scheduler, worklets, host functions) pada runtime tersebut.
* Custom C++ juga harus menjadi tamu (`guest`) yang **menggunakan** runtime yang diberikan, bukan membuat, mengganti, atau mengelolanya.

Dengan mengikuti prinsip ini, integrasi akan tetap kompatibel dengan TurboModules, Fabric, Reanimated, dan perubahan internal React Native di masa mendatang.
