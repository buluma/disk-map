#!/usr/bin/env bash
set -euo pipefail

# Signs the app inside a built DMG, then the DMG itself: sign-dmg.sh <in.dmg> <out.dmg>.
#
# CI runs this on a separate runner from the build, with nothing but macOS tools. Build
# dependencies can run any code they like, and must never share a machine with the key.
# Working on the finished DMG keeps the layout Tauri gave it.
#
#   APPLE_SIGNING_IDENTITY  name of an identity codesign can find

INPUT="${1:?usage: sign-dmg.sh <in.dmg> <out.dmg>}"
OUTPUT="${2:?usage: sign-dmg.sh <in.dmg> <out.dmg>}"
IDENTITY="${APPLE_SIGNING_IDENTITY:?set APPLE_SIGNING_IDENTITY}"

WORK="$(mktemp -d)"
MOUNT="$WORK/mount"
MOUNTED=false
cleanup () {
  if $MOUNTED; then hdiutil detach -quiet -force "$MOUNT" || true; fi
  rm -rf "$WORK"
}
trap cleanup EXIT
mkdir "$MOUNT"

hdiutil convert -quiet "$INPUT" -format UDRW -o "$WORK/writable.dmg"
hdiutil attach -quiet "$WORK/writable.dmg" -nobrowse -noautoopen -mountpoint "$MOUNT"
MOUNTED=true

APP="$MOUNT/Disk Map.app"
# There is no nested code to sign first. Fail if that changes, rather than ship it unsigned.
if [ -d "$APP/Contents/Frameworks" ] || [ -d "$APP/Contents/PlugIns" ]; then
  echo "error: the app now contains nested code, which has to be signed first" >&2
  exit 1
fi
codesign --force --options runtime --sign "$IDENTITY" "$APP"
codesign --verify --deep --strict "$APP"

hdiutil detach -quiet "$MOUNT"
MOUNTED=false
hdiutil convert -quiet "$WORK/writable.dmg" -format UDZO -imagekey zlib-level=9 -o "$OUTPUT"
codesign --force --sign "$IDENTITY" "$OUTPUT"
echo "Signed $OUTPUT"
