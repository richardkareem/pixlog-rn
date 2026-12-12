plugins {
    alias(libs.plugins.android.application)
    alias(libs.plugins.kotlin.android)
    alias(libs.plugins.kotlin.parcelize)
    //safe args
    id("androidx.navigation.safeargs")
    //room
    id("com.google.devtools.ksp")
    alias(libs.plugins.google.android.libraries.mapsplatform.secrets.gradle.plugin)
}

val useLocalAar: String by project

android {
    namespace = "com.richard.pixlog"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.richard.pixlog"
        minSdk = 33
        targetSdk = 35
        versionCode = 1
        versionName = "1.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
    }

    // externalNativeBuild {
    //     cmake {
    //         path("src/main/jni/CMakeLists.txt")
    //     }
    // }

    buildTypes {
        val isForDemo = project.property("isForDemo").toString()
        release {
            buildConfigField("String", "BASE_URL", "\"https://story-api.dicoding.dev/v1/\"")
            buildConfigField("boolean", "IS_NEW_ARCHITECTURE_ENABLED", "true")
            buildConfigField("boolean", "IS_HERMES_ENABLED", "true")
            buildConfigField("boolean", "IS_FOR_DEMO", isForDemo)
            isMinifyEnabled = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            signingConfig = signingConfigs.getByName("debug")
        }
        getByName("debug") {
            buildConfigField("String", "BASE_URL", "\"https://story-api.dicoding.dev/v1/\"")
            buildConfigField("boolean", "IS_NEW_ARCHITECTURE_ENABLED", "true")
            buildConfigField("boolean", "IS_HERMES_ENABLED", "true")
            buildConfigField("boolean", "IS_FOR_DEMO", isForDemo)
            isDebuggable = true
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    kotlinOptions {
        jvmTarget = "17"
        freeCompilerArgs = freeCompilerArgs + "-Xopt-in=kotlin.RequiresOptIn"
    }
    buildFeatures {
        viewBinding = true
        buildConfig = true
    }

    packaging {
        jniLibs {
            pickFirsts.add("**/*.so")
        }
    }

    // The pre-built .so and Codegen sources are now embedded within the rnbridge AAR.

    // Include pre-built bundle assets for demo mode
    sourceSets {
        getByName("main") {
            assets.srcDir("${rootProject.projectDir}/assets")
        }
    }

}

//kotlin{
//    jvmToolchain(11)
//    compilerOptions {
//        optIn.add("kotlin.RequiresOptIn")
//    }
//}

dependencies {
    //Glide buat foto
    implementation(libs.glide)
    //DATASTORE
    implementation(libs.androidx.datastore.preferences)
    implementation(libs.kotlinx.coroutines.core)
    implementation(libs.kotlinx.coroutines.android)
    //
    implementation(libs.protolite.well.known.types)
    // retrofit
    implementation(libs.logging.interceptor)//DEBUG API
    implementation(libs.retrofit)
    implementation(libs.converter.gson)
    //KTX
    implementation(libs.androidx.core.ktx)
    implementation(libs.androidx.appcompat)
    implementation(libs.material)
    implementation(libs.androidx.constraintlayout)
    implementation(libs.androidx.lifecycle.livedata.ktx)
    implementation(libs.androidx.lifecycle.viewmodel.ktx)
    implementation(libs.androidx.navigation.fragment.ktx)
    implementation(libs.androidx.navigation.ui.ktx)
    implementation(libs.androidx.activity)
    implementation(libs.play.services.maps)
    implementation(libs.play.services.location)
    testImplementation(libs.junit)
    // ui test espresso
    androidTestImplementation(libs.espresso.intents) //IntentsTestRule
    implementation(libs.androidx.espresso.idling.resource)

    //test
    androidTestImplementation(libs.androidx.core.testing) //InstantTaskExecutorRule
    androidTestImplementation(libs.kotlinx.coroutines.test) //TestDispatcher

    testImplementation(libs.androidx.core.testing) // InstantTaskExecutorRule
    testImplementation(libs.kotlinx.coroutines.test) //TestDispatcher
    testImplementation(libs.mockito.core)
    testImplementation(libs.androidx.core) // ApplicationProvider
    androidTestImplementation(libs.androidx.junit)
    androidTestImplementation(libs.androidx.espresso.core)
    //image circle
    implementation(libs.circleimageview)
    //camera
    implementation(libs.androidx.camera.camera2)
    implementation(libs.androidx.camera.lifecycle)
    implementation(libs.androidx.camera.view)
    //paging
    implementation(libs.androidx.paging.runtime.ktx)
    // room & paging live mediator
    ksp(libs.room.compiler)
    implementation(libs.androidx.room.ktx)
    implementation(libs.androidx.room.paging)
    //rn
    if (useLocalAar == "true") {
        // Consumer mode: use pre-built AAR from local Maven
        implementation("com.richard.pixlog:rnbridge:1.0.0")
    } else {
        // Dev mode: depend on the rnbridge project
        implementation(project(":rnbridge"))
    }
}

// Force resolution of react-native → react-android (POM from native modules references react-native:+)
configurations.all {
    resolutionStrategy {
        dependencySubstitution {
            substitute(module("com.facebook.react:react-native"))
                .using(module("com.facebook.react:react-android:0.85.3"))
        }
    }
}

