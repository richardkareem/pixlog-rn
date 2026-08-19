# React Native Brownfield: Startup Performance Optimization

> **Result: ~3 detik → <1 detik** — Feels like native! 🚀

Dokumentasi ini menjelaskan 3 teknik optimasi yang digunakan untuk membuat React Native bundle di brownfield Android app load secepat native screen.

---

## Table of Contents

1. [Overview](#overview)
2. [Prewarm — ReactHost Warmup](#1-prewarm--reacthost-warmup)
3. [Lazy Screen Registration](#2-lazy-screen-registration)
4. [Hermes Bytecode Compilation](#3-hermes-bytecode-compilation)
5. [Timeline & Impact](#timeline--impact)

---

## Overview

Dalam brownfield integration, React Native berjalan sebagai **embedded module** di dalam existing Android app. Homepage dirender oleh RN, sehingga startup time RN = startup time homepage. 

**Masalah:** Ketika menambahkan screen dari 2 → 12, startup time membengkak dari <1 detik menjadi ~3 detik karena semua screen dan dependency-nya (Redux, axios, dll) di-load sekaligus saat bundle dimuat.

**Solusi:** Kombinasi 3 teknik berikut:

```
┌─────────────────────────────────────────────────────────┐
│                    STARTUP TIMELINE                     │
├─────────────────────────────────────────────────────────┤
│  App.onCreate()                                         │
│    ├─ SoLoader.init()          ← load native libs       │
│    ├─ reactHost.start()        ← [1] PREWARM            │
│    │    ├─ Initialize Hermes VM                         │
│    │    └─ Load bundle (bytecode) ← [3] HERMES BYTECODE │
│    │         └─ Execute index.js                        │
│    │              ├─ import HomeScreen  ← EAGER (fast)  │
│    │              └─ require(others)   ← [2] LAZY       │
│    └─ ...                                               │
│                                                         │
│  User sees HomeScreen         ← < 1 detik! 🎉          │
│                                                         │
│  User taps "Pokemon Screen 1"                           │
│    └─ require() executes      ← load on demand          │
│         ├─ PokemonScreen1.tsx                           │
│         ├─ Redux store + slice                          │
│         └─ axios                                        │
└─────────────────────────────────────────────────────────┘
```

---

## 1. Prewarm — ReactHost Warmup

**File:** `android/app/src/main/java/com/richard/pixlog/MainApplication.kt`

```kotlin
override fun onCreate() {
    super.onCreate()
    SoLoader.init(this, OpenSourceMergedSoMapping)
    if (BuildConfig.IS_NEW_ARCHITECTURE_ENABLED) {
        load()
    }

    // [PERF] Prewarm: start ReactHost on main thread at app launch
    // This initializes Hermes VM + loads JS bundle BEFORE the user
    // navigates to any RN screen, so it's ready instantly.
    Handler(Looper.getMainLooper()).post {
        reactHost.start()
    }
}
```

### Apa yang dilakukan Prewarm?

| Tanpa Prewarm | Dengan Prewarm |
|---|---|
| ReactHost di-init saat user **pertama kali buka RN screen** | ReactHost di-init saat **app startup** (background) |
| User harus tunggu: init Hermes + load bundle + execute JS | Semua sudah ready, screen langsung muncul |
| Delay terasa ~1-2 detik saat pertama kali | Delay 0 — sudah pre-loaded |

### Kenapa Prewarm SAJA tidak cukup?

Prewarm hanya mempercepat **native initialization** (SoLoader, Hermes VM, bridge setup). Tapi **JS execution time** — yaitu waktu untuk parse & execute semua module di `index.js` — tetap sama. Jika semua 12 screen di-import eagerly, JS execution tetap memakan ~2-3 detik.

**Kesimpulan:** Prewarm + Lazy Loading harus digunakan bersamaan.

---

## 2. Lazy Screen Registration

**File:** `index.js`

### Sebelum (Eager — Lambat ❌)

```javascript
import { AppRegistry } from 'react-native';
import App from './App';
import { HomeScreen } from './app';
import { SettingScreen } from './app';
import PokemonScreen1 from './app/modules/pokemon/PokemonScreen1';
import PokemonScreen2 from './app/modules/pokemon/PokemonScreen2';
// ... 8 more imports — SEMUA di-load sekaligus!

AppRegistry.registerComponent('HomeScreen', () => HomeScreen);
AppRegistry.registerComponent('PokemonScreen1', () => withReduxProvider(PokemonScreen1));
// ...
```

**Masalah:** `import` di top-level = **eager execution**. Saat bundle dimuat, JS engine harus:
1. Parse & execute SEMUA 17 import statements
2. Setiap PokemonScreen → import `@reduxjs/toolkit`, `axios`, `react-redux`, `redux-logger`
3. `withReduxProvider` → inisialisasi Redux store + middleware
4. Total: ~12 screen × dependency tree = ribuan module di-resolve sekaligus

### Sesudah (Lazy — Cepat ✅)

```javascript
/**
 * [PERF] Lazy Screen Registration
 * Only HomeScreen is eagerly imported (needed at startup).
 * All other screens use require() INSIDE the factory function.
 */
import { AppRegistry } from 'react-native';
import { HomeScreen } from './app'; // eager — first screen at startup

AppRegistry.registerComponent('HomeScreen', () => HomeScreen);

// Lazy — hanya di-load saat screen benar-benar ditampilkan
AppRegistry.registerComponent('PokemonScreen1', () =>
  require('./app/components/withReduxProvider').withReduxProvider(
    require('./app/modules/pokemon/PokemonScreen1').default
  ));
// ...
```

### Kenapa `.default`?

```javascript
// ES Module export:
export default PokemonScreen1;

// import (auto-resolve default):
import PokemonScreen1 from './PokemonScreen1';
// → PokemonScreen1

// require (returns module object):
const module = require('./PokemonScreen1');
// → { default: PokemonScreen1, __esModule: true }

// Jadi perlu .default:
require('./PokemonScreen1').default
// → PokemonScreen1
```

### Kenapa lazy `require()` di dalam factory?

`AppRegistry.registerComponent(name, () => Component)` — argument kedua adalah **factory function**. Factory ini **hanya dipanggil saat `AppRegistry.runApplication()` untuk screen tersebut**. 

Dengan menaruh `require()` di dalam factory:
- **Bundle load time:** Hanya HomeScreen yang di-parse & execute
- **PokemonScreen1 dibuka:** Baru saat itu `require()` dipanggil → parse PokemonScreen1 + Redux + axios
- **PokemonScreen2-10:** Tidak pernah di-load sampai user benar-benar navigasi ke sana

### Tambahan: `inlineRequires` di Metro

**File:** `metro.config.js`

```javascript
transformer: {
    getTransformOptions: async () => ({
        transform: {
            experimentalImportSupport: false,
            inlineRequires: true, // [PERF]
        },
    }),
},
```

`inlineRequires: true` membuat Metro **secara otomatis** mengubah top-level `require()` di semua file menjadi inline require. Module baru di-initialize saat pertama kali variabelnya diakses, bukan saat file di-load.

**Contoh transformasi Metro:**

```javascript
// SEBELUM (yang kamu tulis):
const { useAppDispatch } = require('../../redux/hooks');
const { fetchPokemon } = require('../../redux/pokemonSlice');

function PokemonScreen1() {
  const dispatch = useAppDispatch();
  dispatch(fetchPokemon(1));
}

// SESUDAH (yang Metro generate di bundle):
function PokemonScreen1() {
  const dispatch = require('../../redux/hooks').useAppDispatch();
  require('../../redux/pokemonSlice').fetchPokemon(1);
}
// → require() dipanggil saat function dijalankan, bukan saat file di-load!
```

---

## 3. Hermes Bytecode Compilation

**File:** `scripts/build-aar.sh` dan `package.json` (`build:bundle`)

### Tanpa Hermes Bytecode

```
JS Source Code → [Hermes VM parse] → [Compile to bytecode] → [Execute]
                 ^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^^
                 Ini terjadi di runtime, lambat!
```

### Dengan Hermes Bytecode (Pre-compiled)

```
JS Source Code → [hermesc compile] → Bytecode file → [Hermes VM execute]
                 ^^^^^^^^^^^^^^^^^^                   ^^^^^^^^^^^^^^^^^^^^
                 Build time (1x)                      Runtime (fast!)
```

### Cara Compile

```bash
# Di package.json (build:bundle):
react-native bundle ... --bundle-output android/assets/index.android.bundle \
  && node_modules/hermes-compiler/hermesc/osx-bin/hermesc \
     -emit-binary \
     -out android/assets/index.android.bundle \
     android/assets/index.android.bundle
```

**Catatan:** Untuk RN 0.85.x, `hermesc` ada di package `hermes-compiler` (bukan `react-native/sdks/hermesc/`).

### Cara Verifikasi Bundle Sudah Bytecode

```bash
# Cek header file — Hermes bytecode dimulai dengan magic bytes
xxd android/assets/index.android.bundle | head -1
# Bytecode: c61fbc03 ...  (Hermes magic number)
# Plain JS: dimulai dengan text "var __..."
```

### Impact

| Metric | Plain JS | Hermes Bytecode |
|---|---|---|
| Parse time | ~200-500ms | ~0ms (sudah bytecode) |
| Bundle size | Larger (plain text) | Smaller (binary) |
| Startup improvement | Baseline | **~20-40% faster** |

---

## Timeline & Impact

### Gabungan Ketiga Teknik

```
┌──────────────────────────┬──────────────┬──────────────┐
│ Teknik                   │ Tanpa        │ Dengan       │
├──────────────────────────┼──────────────┼──────────────┤
│ Prewarm                  │ +1-2s delay  │ 0s (ready)   │
│ Lazy require             │ +2s (12 scr) │ +0s (1 scr)  │
│ Hermes bytecode          │ +200-500ms   │ ~0ms         │
├──────────────────────────┼──────────────┼──────────────┤
│ TOTAL                    │ ~3-4.5s      │ < 1s ✅      │
└──────────────────────────┴──────────────┴──────────────┘
```

### Key Takeaway

> Menambahkan screen baru di brownfield RN **tidak harus menambah startup time**, 
> selama screen tersebut di-register dengan **lazy `require()`** di `index.js`.
> 
> Kamu bisa punya 100 screen dan startup tetap <1 detik — 
> karena yang di-load saat startup hanya screen yang benar-benar ditampilkan.

---

## Quick Reference

| File | Optimasi | Deskripsi |
|---|---|---|
| `MainApplication.kt` | Prewarm | `reactHost.start()` di `onCreate()` |
| `index.js` | Lazy require | Hanya HomeScreen eager, sisanya `require()` di factory |
| `metro.config.js` | inlineRequires | Metro auto-defer module initialization |
| `build-aar.sh` | Hermes bytecode | `hermesc -emit-binary` setelah bundle |
| `package.json` | Hermes bytecode | `build:bundle` chain dengan `hermesc` |
