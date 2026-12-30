#!/usr/bin/env bash
set -euo pipefail

# Builds Disk Map for this Mac and installs it, signed with the same identity as the
# release DMGs so macOS keeps its permissions. A local build is never quarantined, so
# there's no "Open Anyway" step.
#
#   INSTALL_DIR  defaults to /Applications

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
APP="Disk Map.app"
INSTALL_DIR="${INSTALL_DIR:-/Applications}"
INSTALLED_APP="$INSTALL_DIR/$APP"

cd "$ROOT"

# Asked rather than killed: it could be in the middle of a cleanup.
require_closed () {
  if pgrep -f "$INSTALLED_APP/Contents/MacOS/" >/dev/null; then
    echo "error: quit Disk Map first, then run this again" >&2
    exit 1
  fi
}
require_closed

if [ -z "${APPLE_SIGNING_IDENTITY:-}" ]; then
  if security find-certificate -c "Disk Map Signing" >/dev/null 2>&1; then
    APPLE_SIGNING_IDENTITY="Disk Map Signing"
  else
    echo "warning: no \"Disk Map Signing\" identity, so macOS will ask for permissions again" >&2
    APPLE_SIGNING_IDENTITY="-"
  fi
fi
export APPLE_SIGNING_IDENTITY

bun install --frozen-lockfile
bun run tauri build --bundles app

BUILT_APP="$ROOT/src-tauri/target/release/bundle/macos/$APP"
codesign --verify --deep --strict "$BUILT_APP"

require_closed
mkdir -p "$INSTALL_DIR"
rm -rf "$INSTALLED_APP"
ditto "$BUILT_APP" "$INSTALLED_APP"
codesign --verify --deep --strict "$INSTALLED_APP"

echo "Installed $INSTALLED_APP"
