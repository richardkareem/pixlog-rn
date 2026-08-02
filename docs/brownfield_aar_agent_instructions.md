# React Native Brownfield AAR Generation (Agent Instructions)

**Context for the AI Agent:**
You have been tasked to implement a "Local AAR Consumer Model" for a React Native Brownfield application. The goal is to completely isolate React Native and its 3rd-party native dependencies (like Reanimated, Worklets, etc.) into pre-compiled `.aar` files. The main Android module (`app`) must NOT build React Native C++ from source; it must only consume `.aar` files to avoid C++ pollution and speed up build times.

Please follow these exact instructions and adapt them to the current project's structure.

---

## 1. Create Maven Publish Script
Create a reusable gradle script to handle publishing for all node modules and the RN bridge.

**File:** `scripts/publish-module.gradle`
**Content:**
```gradle
apply plugin: 'maven-publish'

afterEvaluate {
    publishing {
        publications {
            "default"(MavenPublication) {
                def defaultComponent = components.findByName("default")
                if (defaultComponent != null) {
                    from defaultComponent
                } else {
                    println("Warning: default component not found for ${project.name}. Available components: ${components.names}")
                }
                // Adapt groupId if necessary
                groupId = "com.yourcompany.app" 
                artifactId = project.ext.has('publishArtifactId') ? project.ext.publishArtifactId : project.name
                version = project.ext.has('publishVersion') ? project.ext.publishVersion : "1.0.0"
            }
        }
        repositories {
            maven {
                name = "local"
                url = uri("${rootProject.projectDir}/libs")
            }
        }
    }
}
```

---

## 2. Configure The React Native Bridge Module (e.g., `rnbridge`)
The bridge module that hosts React Native must be configured for publishing, prefab, and most importantly: **multipleVariants**.

**Modifications in `android/rnbridge/build.gradle.kts` (or `.gradle` equivalent):**
1. **Disable Autolinking during publish:** (CRITICAL to prevent `ProcessException` prefab double link).
   ```kotlin
   val isPublishing = project.hasProperty("isPublishing") && project.property("isPublishing") == "true"
   if (!isPublishing) {
       apply(from = "../../node_modules/@react-native-community/cli-platform-android/native_modules.gradle")
       val autolinkLibrariesWithApp = extra["autolinkLibrariesWithApp"] as (Project) -> Unit
       autolinkLibrariesWithApp(project)
   }
   ```
2. **Enable Prefab & Setup JNI Packaging:**
   ```kotlin
   buildFeatures { prefab = true }
   packaging { jniLibs { pickFirsts.add("**/*.so") } }
   ```
3. **Configure Multiple Variants Publishing:** (CRITICAL to prevent `SIGSEGV` due to C++ ABI Mismatch between Debug & Release).
   ```kotlin
   publishing {
       multipleVariants {
           withSourcesJar()
           allVariants()
       }
   }
   ```
4. **Apply Publish Script:**
   ```kotlin
   apply(from = "${rootDir}/../scripts/publish-module.gradle")
   ```

---

## 3. Create the AAR Builder Bash Script
You must create a bash script that patches `node_modules` dynamically and publishes everything.

**File:** `scripts/build-aar.sh`
**Key Requirements inside the script:**
1. **Bundle JS:** `npx react-native bundle --platform android ...`
2. **Patching `node_modules`:** 
   Iterate over necessary 3rd party modules (e.g., reanimated, safe-area-context, gesture-handler) and inject this exact block into their `build.gradle` / `build.gradle.kts`:
   ```gradle
   ext {
       publishArtifactId = "react-native-module-name"
       publishVersion = "1.0.0"
   }
   android { publishing { multipleVariants { withSourcesJar(); allVariants() } } }
   apply from: "../../scripts/publish-module.gradle"
   ```
   *Note: For `.kts`, use `extra.set()` instead of `ext { }`.*
3. **Execute Publish Tasks:**
   Run `./gradlew :react-native-module-name:publishDefaultPublicationToLocalRepository -PuseLocalAar=false` for every patched module, and finally for the `rnbridge` module.

---

## 4. Main App Integration (`app/build.gradle.kts`)
Update the main Android application to consume the AARs dynamically using a Gradle flag.

```kotlin
val useLocalAar = project.hasProperty("useLocalAar") && project.property("useLocalAar") == "true"

repositories {
    if (useLocalAar) {
        maven { url = uri("${project.rootDir}/libs") }
    }
}

dependencies {
    if (useLocalAar) {
        implementation("com.yourcompany.app:rnbridge:1.0.0")
        implementation("com.yourcompany.app:react-native-reanimated:1.0.0")
        // ... add all other AARs
    } else {
        implementation(project(":rnbridge"))
        // Normal autolinking
    }
}
```

## Summary of Agent Safety Checks
- **Check 1:** Ensure `multipleVariants { allVariants() }` is used everywhere. Using `singleVariant("release")` will cause a `SIGSEGV (SEGV_MAPERR)` when consumed by `app:assembleDebug`.
- **Check 2:** Ensure RN autolinking is completely wrapped in `if (!isPublishing)` in the bridge module. Otherwise, prefab will crash stating library is defined in more than one module.
- **Check 3:** Verify that all `node_modules` dependencies referenced inside the RN bridge are using `compileOnly` or `implementation` properly. When publishing AARs, do not use `api` for autolinked local projects if they are also being published as separate AARs.
