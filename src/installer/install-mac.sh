#!/bin/bash
# Installs Shruty, the dictation app, on a Mac with Apple silicon.
#
#   curl -fsSL __INSTALL_URL__ | bash
#
# Why a script: Shruty's Mac build is signed, but not notarised by Apple. A
# copy downloaded in a browser is marked as downloaded, and macOS stops it the
# first time it opens. A file fetched with curl carries no such mark, so macOS
# opens it directly.
#
# What it does, and nothing else:
#   1. downloads the DMG below with curl;
#   2. checks it against the SHA-256 checksum below, written in when the site
#      was built, and stops if they differ;
#   3. copies Shruty.app into /Applications (or ~/Applications when
#      /Applications cannot be written to), replacing an older Shruty there;
#   4. opens it.
set -euo pipefail

DMG_URL="__DMG_URL__"
DMG_SHA256="__DMG_SHA256__"

say() { printf 'Shruty: %s\n' "$1"; }
fail() {
  printf 'Shruty: %s\n' "$1" >&2
  exit 1
}

[ -n "$DMG_URL" ] || fail "this installer was built without the site's address. Download the DMG from the website instead."
[ "$(uname -s)" = "Darwin" ] || fail "this installer is for macOS."
[ "$(uname -m)" = "arm64" ] || fail "Shruty needs a Mac with Apple silicon (M1 or later)."

# SHRUTY_INSTALL_DIR puts the app somewhere else, for example to try it.
if [ -n "${SHRUTY_INSTALL_DIR:-}" ]; then
  apps="$SHRUTY_INSTALL_DIR"
elif [ -w /Applications ]; then
  apps="/Applications"
else
  apps="$HOME/Applications"
fi
mkdir -p "$apps"
app="$apps/Shruty.app"

work="$(mktemp -d)"
disk=""
cleanup() {
  if [ -n "$disk" ]; then hdiutil detach "$disk" -quiet 2>/dev/null || true; fi
  rm -rf "$work"
}
trap cleanup EXIT

say "downloading…"
curl -fL --progress-bar -o "$work/Shruty.dmg" "$DMG_URL"

actual="$(shasum -a 256 "$work/Shruty.dmg" | cut -d ' ' -f 1)"
[ "$actual" = "$DMG_SHA256" ] || fail "the download does not match its checksum, so nothing was installed. Please try again later."

# hdiutil's notes go to a log, shown only if it fails: newer macOS prints a
# deprecation notice on every run.
mkdir "$work/disk"
if ! hdiutil attach "$work/Shruty.dmg" -nobrowse -readonly -mountpoint "$work/disk" -quiet 2>"$work/attach.log"; then
  cat "$work/attach.log" >&2
  fail "the download could not be opened, so nothing was installed."
fi
disk="$work/disk"
[ -d "$disk/Shruty.app" ] || fail "the download holds no Shruty.app, so nothing was installed."

# A Shruty running from this place is quit first, so its files can be replaced.
if pkill -f "$app/Contents/MacOS/" 2>/dev/null; then sleep 1; fi
rm -rf "$app"
ditto "$disk/Shruty.app" "$app"

say "installed in $apps."
open "$app"
say "opening Shruty. Allow the microphone, Input Monitoring and Accessibility when it asks."
