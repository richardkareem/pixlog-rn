// Top-level build file where you can add configuration options common to all sub-projects/modules.
val useLocalAar: String by project

ext {
    set("compileSdkVersion", 36)
    set("targetSdkVersion", 36)
    set("minSdkVersion", 33)
}

buildscript{
    dependencies{
        classpath(libs.androidx.navigation.safe.args.gradle.plugin)
        //React — only needed in dev mode
        if (project.property("useLocalAar") != "true") {
            classpath(libs.react.native.gradle.plugin)
        }
    }
}
plugins {
    alias(libs.plugins.android.application) apply false
    alias(libs.plugins.kotlin.android) apply false
    alias(libs.plugins.kotlin.parcelize) apply false
    //for add ksp
    id("com.google.devtools.ksp") version "2.1.20-2.0.1" apply false
    alias(libs.plugins.google.android.libraries.mapsplatform.secrets.gradle.plugin) apply false
}

allprojects {
    configurations.all {
        resolutionStrategy {
            dependencySubstitution {
                substitute(module("com.facebook.react:react-native"))
                    .using(module("com.facebook.react:react-android:0.85.3"))
                substitute(module("com.facebook.react:react-android"))
                    .using(module("com.facebook.react:react-android:0.85.3"))
                substitute(module("com.facebook.react:hermes-android"))
                    .using(module("com.facebook.hermes:hermes-android:250829098.0.10"))
            }
        }
    }
    tasks.withType<org.jetbrains.kotlin.gradle.tasks.KotlinCompile>().configureEach {
        kotlinOptions {
            jvmTarget = "17"
        }
    }
    afterEvaluate {
        if (extensions.findByName("android") != null) {
            val androidExt = extensions.getByName("android") as? com.android.build.gradle.BaseExtension
            androidExt?.compileOptions?.apply {
                sourceCompatibility = JavaVersion.VERSION_17
                targetCompatibility = JavaVersion.VERSION_17
            }
        }
    }
}