#!/bin/bash
set -euo pipefail

ROOT="$(cd "$(dirname "$0")" && pwd)"
OUT="$ROOT/build"
APP="$OUT/DshDesktopSprite.app"
CONTENTS="$APP/Contents"
MACOS="$CONTENTS/MacOS"
RESOURCES="$CONTENTS/Resources"

mkdir -p "$MACOS" "$RESOURCES"

swiftc -O -swift-version 5 -parse-as-library -target arm64-apple-macos14.0 "$ROOT/WidgetGeometry.swift" "$ROOT/DshDesktopSprite.swift" -o "$MACOS/DshDesktopSprite" \
  -framework SwiftUI -framework AppKit -framework UserNotifications

cp -f "$ROOT/anim/"*.png "$RESOURCES/"
cp -f "$ROOT/AppIcon.icns" "$RESOURCES/AppIcon.icns"
cp -f "$ROOT/assets/LICENSE.txt" "$RESOURCES/assets-LICENSE.txt"
cp -f "$ROOT/assets/ASSET_LICENSE.md" "$RESOURCES/assets-ASSET_LICENSE.md"

cat > "$CONTENTS/Info.plist" <<'PLIST'
<?xml version="1.0" encoding="UTF-8"?>
<!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
<plist version="1.0">
<dict>
  <key>CFBundleDevelopmentRegion</key><string>zh_CN</string>
  <key>CFBundleDisplayName</key><string>DSH 桌面精灵</string>
  <key>CFBundleName</key><string>DSH 桌面精灵</string>
  <key>CFBundleExecutable</key><string>DshDesktopSprite</string>
  <key>CFBundleIdentifier</key><string>local.jun.dsh-desk-widget</string>
  <key>CFBundleInfoDictionaryVersion</key><string>6.0</string>
  <key>CFBundlePackageType</key><string>APPL</string>
  <key>CFBundleShortVersionString</key><string>0.3.0</string>
  <key>CFBundleVersion</key><string>8</string>
  <key>CFBundleIconFile</key><string>AppIcon</string>
  <key>LSMinimumSystemVersion</key><string>14.0</string>
  <key>LSUIElement</key><true/>
  <key>NSHighResolutionCapable</key><true/>
  <key>NSPrincipalClass</key><string>NSApplication</string>
  <key>NSUserNotificationUsageDescription</key><string>DSH 桌面精灵用来提醒你 DSH 会话的等你确认、出错与新完成状态。</string>
</dict>
</plist>
PLIST

chmod +x "$MACOS/DshDesktopSprite"
codesign --force --deep --sign - "$APP"
echo "built: $APP"
