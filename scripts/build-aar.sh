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

# [PERF] Compile to Hermes bytecode for faster startup
# Without this, Hermes has to parse JS → compile to bytecode at runtime.
# Pre-compiling skips the parse step entirely → ~20-40% faster startup.
# In RN 0.85.x, hermesc is in the hermes-compiler package (not react-native/sdks/)
HERMESC="$PROJECT_ROOT/node_modules/hermes-compiler/hermesc/osx-bin/hermesc"
if [ ! -f "$HERMESC" ]; then
  # Try linux path as fallback
  HERMESC="$PROJECT_ROOT/node_modules/hermes-compiler/hermesc/linux64-bin/hermesc"
fi

if [ -f "$HERMESC" ]; then
  echo "⚡ Compiling to Hermes bytecode..."
  "$HERMESC" \
    -emit-binary \
    -out "$RNBRIDGE_DIR/src/main/assets/index.android.bundle" \
    "$RNBRIDGE_DIR/src/main/assets/index.android.bundle"
  echo "✅ Hermes bytecode compiled"
else
  echo "⚠️  hermesc not found, skipping bytecode compilation (bundle will still work but slower startup)"
fi

# Also sync to android/assets/ for dev demo mode (IS_FOR_DEMO=true)
cp "$RNBRIDGE_DIR/src/main/assets/index.android.bundle" "$ANDROID_DIR/assets/index.android.bundle"
echo "✅ JS bundle synced to android/assets/ (for demo mode)"
echo ""

# The C++ native libraries (libreactnative.so, libappmodules.so, etc.)
# will now be automatically generated and packaged into the AAR 
# by the React Native Gradle Plugin applied in the rnbridge module.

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
echo "   - react-native-reanimated: $REANIMATED_VERSION"
echo "   - react-native-worklets: $WORKLETS_VERSION"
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

  local SV_INJECT=""
  if ! grep -q "singleVariant" "$BUILD_FILE" 2>/dev/null && ! grep -q "multipleVariants" "$BUILD_FILE" 2>/dev/null; then
    SV_INJECT="android { publishing { multipleVariants { withSourcesJar(); allVariants() } } }"
  fi

  if [[ "$BUILD_FILE" == *.kts ]]; then
    cat >> "$BUILD_FILE" <<EOF

$MARKER
extra.set("publishArtifactId", "$ARTIFACT_ID")
extra.set("publishVersion", "$VERSION")
$SV_INJECT
apply(from = "${SCRIPT_DIR}/publish-module.gradle")
EOF
  else
    cat >> "$BUILD_FILE" <<EOF

$MARKER
ext {
    publishArtifactId = "$ARTIFACT_ID"
    publishVersion = "$VERSION"
}
$SV_INJECT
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
./gradlew :react-native-clipboard_clipboard:publishDefaultPublicationToLocalRepository \
  -PuseLocalAar=false \
  --quiet

# Publish safe-area-context
echo "   📤 Publishing react-native-safe-area-context..."
./gradlew :react-native-safe-area-context:publishDefaultPublicationToLocalRepository \
  -PuseLocalAar=false \
  --quiet

# Publish reanimated
echo "   📤 Publishing react-native-reanimated..."
./gradlew :react-native-reanimated:publishDefaultPublicationToLocalRepository \
  -PuseLocalAar=false \
  --quiet

# Publish worklets
echo "   📤 Publishing react-native-worklets..."
./gradlew :react-native-worklets:publishDefaultPublicationToLocalRepository \
  -PuseLocalAar=false \
  --quiet

# Publish rnbridge
echo "   📤 Publishing rnbridge..."
./gradlew :rnbridge:publishDefaultPublicationToLocalRepository \
  -PuseLocalAar=false \
  -PclipboardVersion="$CLIPBOARD_VERSION" \
  -PsafeAreaVersion="$SAFE_AREA_VERSION" \
  -PreanimatedVersion="$REANIMATED_VERSION" \
  -PworkletsVersion="$WORKLETS_VERSION" \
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
