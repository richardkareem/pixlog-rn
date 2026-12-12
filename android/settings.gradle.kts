pluginManagement {
    includeBuild("../node_modules/@react-native/gradle-plugin")
    repositories {
        google {
            content {
                includeGroupByRegex("com\\.android.*")
                includeGroupByRegex("com\\.google.*")
                includeGroupByRegex("androidx.*")
            }
        }
        mavenCentral()
        gradlePluginPortal()
    }
}

plugins {
    id("com.facebook.react.settings")
}

val useLocalAar = providers.gradleProperty("useLocalAar").orNull == "true"

if (!useLocalAar) {
    extensions.configure<com.facebook.react.ReactSettingsExtension> {
        autolinkLibrariesFromCommand()
    }
}

dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.PREFER_PROJECT)
    repositories {
        google()
        mavenCentral()
        maven {
            url = uri("${rootProject.projectDir}/libs")
        }
    }
}

rootProject.name = "Pixlog"
include(":app")

if (!useLocalAar) {
    include(":rnbridge")
    includeBuild("../node_modules/@react-native/gradle-plugin")
}
