#!/bin/bash
set -e

# =============================================================================
# build-aar.sh — Builds React Native JS bundle + publishes native module AARs
# to android/libs/ local Maven repository.
#
# Usage: bash scripts/build-aar.sh
# =============================================================================

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(cd "$SCRIPT_DIR/.." && pwd)"
ANDROID_DIR="$PROJECT_ROOT/android"
RNBRIDGE_DIR="$ANDROID_DIR/rnbridge"
LIBS_DIR="$ANDROID_DIR/libs"

echo "============================================"
echo "  Phase 3: Build AAR — React Native Bridge"
echo "============================================"
echo ""

echo "🔄 Switching to DEV mode for building..."
bash "$SCRIPT_DIR/switch-mode.sh" dev
echo ""

# ─── Step 1: Bundle JS ─────────────────────────────────────────────────────────
echo "📦 Step 1: Bundling JS..."
mkdir -p "$RNBRIDGE_DIR/src/main/assets"

npx react-native bundle \
  --platform android \
  --dev false \
  --entry-file index.js \
  --bundle-output "$RNBRIDGE_DIR/src/main/assets/index.android.bundle" \
  --assets-dest "$RNBRIDGE_DIR/src/main/res"

echo "✅ JS bundle created at rnbridge/src/main/assets/index.android.bundle"

# Also sync to android/assets/ for dev demo mode (IS_FOR_DEMO=true)
cp "$RNBRIDGE_DIR/src/main/assets/index.android.bundle" "$ANDROID_DIR/assets/index.android.bundle"
echo "✅ JS bundle synced to android/assets/ (for demo mode)"
echo ""

# ─── Step 1b: Copy pre-built native libs ──────────────────────────────────────
echo "📦 Step 1b: Copying pre-built libreactnative.so..."
MERGED_LIBS="$ANDROID_DIR/app/build/intermediates/merged_native_libs/debug/mergeDebugNativeLibs/out/lib"

if [ ! -d "$MERGED_LIBS" ]; then
  echo "   ⚠️  No pre-built .so found. Running dev build first..."
  cd "$ANDROID_DIR"
  ./gradlew :app:assembleDebug -PuseLocalAar=false --quiet
  cd "$PROJECT_ROOT"
fi

for ARCH in "arm64-v8a" "armeabi-v7a" "x86" "x86_64"; do
  mkdir -p "$RNBRIDGE_DIR/src/main/jniLibs/$ARCH"
  
  # Copy core react native
  if [ -f "$ANDROID_DIR/app/build/intermediates/merged_native_libs/debug/mergeDebugNativeLibs/out/lib/$ARCH/libreactnative.so" ]; then
    cp "$ANDROID_DIR/app/build/intermediates/merged_native_libs/debug/mergeDebugNativeLibs/out/lib/$ARCH/libreactnative.so" "$RNBRIDGE_DIR/src/main/jniLibs/$ARCH/"
  fi
  
  # Copy appmodules
  find "$ANDROID_DIR/app/build/intermediates/cxx/Debug" -path "*/obj/$ARCH/libappmodules.so" -exec cp {} "$RNBRIDGE_DIR/src/main/jniLibs/$ARCH/" \; 2>/dev/null || true
  
  # Copy codegen for third-party native modules (e.g., safeareacontext)
  find "$ANDROID_DIR/app/build/intermediates/cxx/Debug" -path "*/obj/$ARCH/libreact_codegen_*.so" -exec cp {} "$RNBRIDGE_DIR/src/main/jniLibs/$ARCH/" \; 2>/dev/null || true
done

echo "✅ libreactnative.so copied to rnbridge/src/main/jniLibs/ (with all TurboModule registrations)"



# ─── Step 2: Prepare local Maven directory ─────────────────────────────────────
echo "📁 Step 2: Preparing local Maven directory..."
mkdir -p "$LIBS_DIR"
echo "✅ Local Maven directory ready at android/libs/"
echo ""

# ─── Step 3: Get module versions ───────────────────────────────────────────────
CLIPBOARD_VERSION=$(node -p "require('$PROJECT_ROOT/node_modules/@react-native-clipboard/clipboard/package.json').version")
SAFE_AREA_VERSION=$(node -p "require('$PROJECT_ROOT/node_modules/react-native-safe-area-context/package.json').version")
REANIMATED_VERSION=$(node -p "require('$PROJECT_ROOT/node_modules/react-native-reanimated/package.json').version")
WORKLETS_VERSION=$(node -p "require('$PROJECT_ROOT/node_modules/react-native-worklets/package.json').version")

echo "📋 Module versions:"
echo "   - @react-native-clipboard/clipboard: $CLIPBOARD_VERSION"
echo "   - react-native-safe-area-context: $SAFE_AREA_VERSION"
echo ""

# ─── Step 4: Patch native modules with maven-publish ───────────────────────────
echo "🔧 Step 4: Patching native modules for maven-publish..."

CLIPBOARD_BUILD="$PROJECT_ROOT/node_modules/@react-native-clipboard/clipboard/android/build.gradle"
SAFE_AREA_BUILD="$PROJECT_ROOT/node_modules/react-native-safe-area-context/android/build.gradle"
REANIMATED_BUILD="$PROJECT_ROOT/node_modules/react-native-reanimated/android/build.gradle"
WORKLETS_BUILD="$PROJECT_ROOT/node_modules/react-native-worklets/android/build.gradle"

# Function to inject publish script into a module's build.gradle
inject_publish() {
  local BUILD_FILE="$1"
  local ARTIFACT_ID="$2"
  local VERSION="$3"
  local MARKER="// PIXLOG_PUBLISH_INJECTED"

  # Fallback to .kts if standard .gradle doesn't exist
  if [ ! -f "$BUILD_FILE" ]; then
    if [ -f "${BUILD_FILE}.kts" ]; then
      BUILD_FILE="${BUILD_FILE}.kts"
    else
      echo "   ⚠️  Could not find build file for $ARTIFACT_ID"
      return
    fi
  fi

  if grep -q "$MARKER" "$BUILD_FILE" 2>/dev/null; then
    echo "   ⏭️  $ARTIFACT_ID already patched"
    return
  fi

  if [[ "$BUILD_FILE" == *.kts ]]; then
    cat >> "$BUILD_FILE" <<EOF

$MARKER
extra.set("publishArtifactId", "$ARTIFACT_ID")
extra.set("publishVersion", "$VERSION")
android {
    publishing {
        singleVariant("release") {
            withSourcesJar()
        }
    }
}
apply(from = "${SCRIPT_DIR}/publish-module.gradle")
EOF
  else
    cat >> "$BUILD_FILE" <<EOF

$MARKER
ext {
    publishArtifactId = "$ARTIFACT_ID"
    publishVersion = "$VERSION"
}
apply from: "${SCRIPT_DIR}/publish-module.gradle"
EOF
  fi

  echo "   ✅ Patched $ARTIFACT_ID"
}

inject_publish "$CLIPBOARD_BUILD" "react-native-clipboard" "$CLIPBOARD_VERSION"
inject_publish "$SAFE_AREA_BUILD" "react-native-safe-area-context" "$SAFE_AREA_VERSION"
inject_publish "$REANIMATED_BUILD" "react-native-reanimated" "$REANIMATED_VERSION"
inject_publish "$WORKLETS_BUILD" "react-native-worklets" "$WORKLETS_VERSION"

echo ""

# ─── Step 5: Create build-mode settings for publishing ─────────────────────────
echo "🏗️  Step 5: Building and publishing AARs..."

cd "$ANDROID_DIR"

# Publish clipboard
echo "   📤 Publishing react-native-clipboard..."
./gradlew :react-native-clipboard_clipboard:publishReleasePublicationToLocalRepository \
  -PuseLocalAar=false \
  --quiet

# Publish safe-area-context
echo "   📤 Publishing react-native-safe-area-context..."
./gradlew :react-native-safe-area-context:publishReleasePublicationToLocalRepository \
  -PuseLocalAar=false \
  --quiet
# Publish reanimated
echo "   📤 Publishing react-native-reanimated..."
./gradlew :react-native-reanimated:publishReleasePublicationToLocalRepository \
  -PuseLocalAar=false \
  --quiet
# Publish rnbridge
echo "   📤 Publishing rnbridge..."
./gradlew :rnbridge:publishReleasePublicationToLocalRepository \
  -PuseLocalAar=false \
  --quiet

echo ""
echo "✅ All AARs published to android/libs/"
echo ""

# ─── Step 6: Summary ──────────────────────────────────────────────────────────
echo "============================================"
echo "  Build Complete! 🎉"
echo "============================================"
echo ""
echo "Published AARs:"
find "$LIBS_DIR" -name "*.aar" 2>/dev/null | while read f; do
  echo "  📦 $(basename "$f")"
done
echo ""
echo "To use consumer mode (no node_modules needed):"
echo "  cd android && ./gradlew :app:assembleDebug -PuseLocalAar=true"
echo ""
