plugins {
    id("com.android.library")
    id("maven-publish")
    id("org.jetbrains.kotlin.android")
    id("org.jetbrains.kotlin.plugin.compose") version "2.1.20"
}

apply(plugin = "com.facebook.react")


android {
    namespace = "com.richard.pixlog.rnbridge"
    compileSdk = 36

    defaultConfig {
        minSdk = 33
        targetSdk = 36
        externalNativeBuild {
            cmake {
                arguments(
                    "-DANDROID_STL=c++_shared",
                    "-DPROJECT_BUILD_DIR=${layout.buildDirectory.get().asFile.absolutePath}"
                )
            }
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    externalNativeBuild {
        cmake {
            path("src/main/jni/CMakeLists.txt")
        }
    }

    buildFeatures {
        prefab = true
        compose = true
    }

    kotlinOptions {
        jvmTarget = "17"
    }

    buildTypes {
        release {
            isMinifyEnabled = false
        }
    }

    publishing {
        multipleVariants {
            withSourcesJar()
            allVariants()
        }
    }

    packaging {
        jniLibs {
            pickFirsts.add("**/*.so")
        }
    }
}

configurations.all {
    resolutionStrategy {
        dependencySubstitution {
            substitute(module("com.facebook.react:react-native"))
                .using(module("com.facebook.react:react-android:0.85.3"))
        }
    }
}

dependencies {
    val isPublishing = gradle.startParameter.taskNames.any { it.contains("publish", ignoreCase = true) }
    if (isPublishing) {
        val clipboardVersion = project.findProperty("clipboardVersion") as String? ?: "1.16.3"
        val safeAreaVersion = project.findProperty("safeAreaVersion") as String? ?: "5.8.0"
        val reanimatedVersion = project.findProperty("reanimatedVersion") as String? ?: "4.5.2"
        val workletsVersion = project.findProperty("workletsVersion") as String? ?: "0.11.1"

        api("com.richard.pixlog:react-native-clipboard:$clipboardVersion")
        api("com.richard.pixlog:react-native-safe-area-context:$safeAreaVersion")
        api("com.richard.pixlog:react-native-reanimated:$reanimatedVersion")
        api("com.richard.pixlog:react-native-worklets:$workletsVersion")
    } else {
        // Digunakan saat running Dev Mode biasa agar langsung menggunakan project lokal dari node_modules
        api(project(":react-native-clipboard_clipboard"))
        api(project(":react-native-safe-area-context"))
        api(project(":react-native-reanimated"))
        api(project(":react-native-worklets"))
        api(project(":react-native-pixlog"))
    }

    // Dependencies needed for PixlogSdkModule
    api(libs.react.android)
    api("com.facebook.hermes:hermes-android:250829098.0.10")
    implementation(libs.androidx.datastore.preferences)
    implementation(libs.kotlinx.coroutines.core)
    implementation(libs.kotlinx.coroutines.android)

    // Jetpack Compose
    val composeBom = platform("androidx.compose:compose-bom:2024.02.00")
    implementation(composeBom)
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    debugImplementation("androidx.compose.ui:ui-tooling")
    api(libs.coil)
    api(libs.coil.gif)
}

afterEvaluate {
    publishing {
        publications {
            create<MavenPublication>("default") {
                from(components["default"])
                groupId = "com.richard.pixlog"
                artifactId = "rnbridge"
                version = "1.0.0"
            }
        }
        repositories {
            maven {
                name = "local"
                url = uri("${rootProject.projectDir}/libs")
            }
        }
    }

    val isPublishing = gradle.startParameter.taskNames.any { it.contains("publish", ignoreCase = true) }
    if (!isPublishing) {
        extensions.findByName("react")?.let { reactExt ->
            try {
                val method = reactExt.javaClass.getMethod("autolinkLibrariesWithApp")
                method.invoke(reactExt)
            } catch (e: Exception) {
                println("Warning: autolinkLibrariesWithApp not found on react plugin in rnbridge.")
            }
        }
    }
}

// Tambahan custom clean task untuk memastikan folder build dan cache C++ (.cxx) benar-benar terhapus
tasks.register<Delete>("cleanRnbridge") {
    delete(layout.buildDirectory)
    delete(file(".cxx"))
}

// Jika task "clean" bawaan Android sudah ada, kita gabungkan agar ikut menghapus file C++
tasks.named("clean") {
    dependsOn("cleanRnbridge")
}
