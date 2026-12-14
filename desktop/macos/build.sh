#!/bin/bash
set -euo pipefail
cd "$(dirname "$0")"
out="$PWD/dist"
app="$out/Amoret.app"
mkdir -p "$app/Contents/MacOS" "$app/Contents/Resources"
cat > "$app/Contents/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0"><dict>
<key>CFBundleName</key><string>Amoret</string>
<key>CFBundleDisplayName</key><string>Amoret</string>
<key>CFBundleExecutable</key><string>Amoret</string>
<key>CFBundleIdentifier</key><string>com.amoret.desktop</string>
<key>CFBundlePackageType</key><string>APPL</string>
<key>CFBundleShortVersionString</key><string>0.1.0</string>
<key>CFBundleVersion</key><string>1</string>
<key>LSMinimumSystemVersion</key><string>12.0</string>
<key>NSHighResolutionCapable</key><true/>
<key>NSMicrophoneUsageDescription</key><string>Amoret 使用麦克风进行语音通话。</string>
<key>NSCameraUsageDescription</key><string>Amoret 在你允许时使用相机。</string>
</dict></plist>
PLIST
sdk="$(xcrun --sdk macosx --show-sdk-path)"
tmp="$(mktemp -d)"
trap 'rm -rf "$tmp"' EXIT
for arch in arm64 x86_64; do
  xcrun swiftc -swift-version 5 -O -sdk "$sdk" -target "${arch}-apple-macos12.0" main.swift -o "$tmp/Amoret-$arch"
done
lipo -create "$tmp/Amoret-arm64" "$tmp/Amoret-x86_64" -output "$app/Contents/MacOS/Amoret"
chmod +x "$app/Contents/MacOS/Amoret"
plutil -lint "$app/Contents/Info.plist"
codesign --force --sign - "$app"
codesign --verify --deep --strict --verbose=2 "$app"
lipo -archs "$app/Contents/MacOS/Amoret"
mkdir "$tmp/dmg"
ditto "$app" "$tmp/dmg/Amoret.app"
ln -s /Applications "$tmp/dmg/Applications"
hdiutil create -ov -volname Amoret -srcfolder "$tmp/dmg" -format UDZO "$out/Amoret-macOS-universal.dmg"
hdiutil verify "$out/Amoret-macOS-universal.dmg"
