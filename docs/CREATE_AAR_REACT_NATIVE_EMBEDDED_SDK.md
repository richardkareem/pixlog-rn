# React Native 0.85+ Brownfield SDK (AAR) with New Architecture

> Status: Recommended Architecture
>
> Target:
>
> - React Native 0.85.x
> - New Architecture enabled
> - Hermes enabled
> - Android Brownfield
> - Android application MUST NOT depend on node_modules
> - React Native distributed as an internal SDK (AAR + native libraries)

---

# Background

Prior to React Native New Architecture (approximately RN <= 0.73 using the old architecture), packaging React Native libraries into AARs was relatively straightforward.

Native modules were registered through Java/Kotlin `ReactPackage`, therefore publishing an Android library was enough.

Typical flow:

```

node_modules
↓
gradlew assembleRelease
↓
publish AAR
↓
Android app

```

No C++ TurboModule registration existed.

---

With React Native 0.85.x (New Architecture):

- TurboModules
- Fabric
- Codegen
- JSI
- Hermes

introduce a native C++ registration pipeline.

Native modules are **no longer registered only from Java**.

Instead they are generated and linked through:

```

Codegen
↓
Generated C++
↓
CMake
↓
JNI
↓
TurboModule Provider
↓
libappmodules.so

```

Therefore **building an AAR without executing the complete native build pipeline is generally insufficient**.

---

# Common Error

If the SDK is incorrectly packaged, React Native usually crashes with:

```

TurboModuleRegistry.getEnforcing(...):
'PlatformConstants' could not be found.

```

This DOES NOT necessarily mean PlatformConstants is missing.

Instead it usually means:

```

TurboModule Provider
was not correctly registered
inside native binary.

```

---

# Root Cause

The following native artifacts are generated during build:

- generated C++
- libappmodules.so
- libreact_codegen_*.so
- TurboModule delegate
- Fabric registration

These files are produced only after:

```

GenerateCodegenArtifactsTask

```

followed by

```

CMake compilation

```

followed by

```

native linking

```

Without this pipeline, TurboModule registration is incomplete.

---

# Design Goal

The Android consumer application should contain:

```

Android App
│
├── app
├── feature modules
└── React Native SDK (AAR)

```

The Android application SHOULD NOT contain:

```

node_modules

```

or execute:

```

react-native-gradle-plugin

```

during consumer build.

---

# Recommended Architecture

The React Native project becomes an SDK producer.

```

React Native Project

```

↓

```

Generate Codegen

```

↓

```

Compile Native Libraries

```

↓

```

Assemble SDK

```

↓

```

Publish AAR

```

↓

```

Android Consumer

```

The consumer only imports:

```

AAR
JNI libraries
JS bundle

```

Nothing else.

---

# Correct Build Pipeline

The SDK pipeline MUST execute the following steps.

---

## Step 1

Install dependencies

```

npm install

```

---

## Step 2

Generate Codegen

This is mandatory.

The build MUST execute React Native Codegen before native compilation.

Expected outputs include generated C++ sources.

---

## Step 3

Compile Native Code

Run Gradle so CMake builds:

- libappmodules.so
- libreact_codegen_*.so
- generated JNI

Example:

```

./gradlew assembleRelease

```

or

```

./gradlew assembleDebug

```

depending on SDK variant.

---

## Step 4

Bundle JavaScript

```

npx react-native bundle

```

Output:

```

index.android.bundle

```

Assets should also be generated.

---

## Step 5

Package SDK

The SDK should contain:

```

AAR

```

plus

```

index.android.bundle

```

plus

```

native .so libraries

```

for every ABI.

Example:

```

arm64-v8a

armeabi-v7a

x86

x86_64

```

---

## Step 6

Publish

Publish to:

- Maven Local
- Artifactory
- Nexus
- internal Maven repository

The Android consumer only downloads published artifacts.

---

# Important Notes

## DO NOT manually build an AAR directly from node_modules

Example:

```

node_modules

↓

publishReleasePublication

```

This is NOT sufficient under New Architecture.

Reason:

Codegen and native registration have not necessarily completed.

---

## DO NOT assume Java registration still exists

TurboModules are no longer registered solely through:

```

ReactPackage

```

Registration now depends on generated native code.

---

## DO NOT skip Codegen

Skipping Codegen often results in:

```

TurboModuleRegistry.getEnforcing()

```

errors.

---

## DO NOT publish stale native binaries

Every SDK build MUST generate fresh native libraries from the current source.

Avoid reusing binaries produced by unrelated builds.

---

# About libreactnative.so

Avoid treating `libreactnative.so` as a standalone distributable artifact copied from arbitrary build output directories.

It should originate from the same build that produced the rest of the SDK so that all native components remain version-compatible.

Mixing binaries produced by different builds or React Native versions may lead to undefined behavior.

---

# About libappmodules.so

This library contains application-specific TurboModule registration.

It is generated during native compilation.

It cannot exist before:

- Codegen
- CMake
- Native link

Therefore it is expected that a native build must occur before packaging the SDK.

---

# Consumer Responsibilities

The Android application should only:

- import SDK
- initialize React Native
- load JS bundle

The consumer should NOT:

- execute Codegen
- own node_modules
- compile React Native native sources

Those responsibilities belong to the SDK producer.

---

# CI/CD Recommendation

A dedicated pipeline is recommended.

```

Checkout

↓

npm install

↓

Generate Codegen

↓

Native Compile

↓

Bundle JS

↓

Assemble SDK

↓

Publish Maven

↓

Consumer Build

```

This guarantees that:

- generated code
- JNI
- TurboModules
- Fabric
- Hermes

are always built together.

---

# Summary

For React Native 0.85+ New Architecture:

Old Architecture:

```

node_modules

↓

publish AAR

↓

Android App

```

New Architecture:

```

node_modules

↓

Generate Codegen

↓

Compile Native

↓

Link JNI

↓

Generate TurboModule Provider

↓

Package SDK

↓

Publish AAR

↓

Android App

```

The essential architectural change is that TurboModule registration is now produced through generated native code rather than Java-only registration.

The SDK producer is responsible for generating every native artifact before publishing.

The Android consumer should consume only the published SDK and should not require node_modules.