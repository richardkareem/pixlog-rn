#!/bin/bash
set -e

# =============================================================================
# switch-mode.sh — Switch between dev mode and consumer mode
#
# Usage:
#   bash scripts/switch-mode.sh consumer   # Switch to consumer mode (no node_modules)
#   bash scripts/switch-mode.sh dev        # Switch back to dev mode
# =============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
ANDROID_DIR="$PROJECT_ROOT/android"

MODE="${1:-}"

if [ -z "$MODE" ]; then
  echo "Usage: bash scripts/switch-mode.sh [dev|consumer]"
  echo ""
  echo "  dev       — Use node_modules + Metro bundler (RN developer mode)"
  echo "  consumer  — Use pre-built AARs only (Android developer mode)"
  exit 1
fi

case "$MODE" in
  consumer)
    echo "🔄 Switching to CONSUMER mode..."
    cp "$ANDROID_DIR/settings.consumer.gradle.kts" "$ANDROID_DIR/settings.gradle.kts"
    # Set useLocalAar=true and isForDemo=true in gradle.properties
    sed -i '' 's/useLocalAar=false/useLocalAar=true/' "$ANDROID_DIR/gradle.properties"
    sed -i '' 's/isForDemo=false/isForDemo=true/' "$ANDROID_DIR/gradle.properties"
    echo "✅ Consumer mode active"
    echo ""
    echo "Build with:"
    echo "  cd android && ./gradlew :app:assembleDebug"
    echo ""
    echo "No node_modules or Metro required."
    ;;
  dev)
    echo "🔄 Switching to DEV mode..."
    cat > "$ANDROID_DIR/settings.gradle.kts" <<'EOF'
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
plugins{
    id("com.facebook.react.settings")
}
extensions.configure<com.facebook.react.ReactSettingsExtension> { autolinkLibrariesFromCommand() }
includeBuild("../node_modules/@react-native/gradle-plugin")
dependencyResolutionManagement {
    repositoriesMode.set(RepositoriesMode.PREFER_SETTINGS)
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
include(":rnbridge")
EOF
    # Set useLocalAar=false in gradle.properties
    sed -i '' 's/useLocalAar=true/useLocalAar=false/' "$ANDROID_DIR/gradle.properties"
    echo "✅ Dev mode active"
    echo ""
    echo "Build with:"
    echo "  cd android && ./gradlew :app:assembleDebug"
    echo ""
    echo "Make sure to run 'npm install' first and start Metro with 'npm start'."
    ;;
  *)
    echo "❌ Unknown mode: $MODE"
    echo "Usage: bash scripts/switch-mode.sh [dev|consumer]"
    exit 1
    ;;
esac
