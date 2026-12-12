#!/usr/bin/env bash
# Fetches the desktop Chromium of an older TV's engine (Linux x86-64), by the
# version named in tests/old-engine/engines.json, into .old-engines/<version>/:
# the browser (chrome-linux/chrome), or the content shell of the same revision
# where the engine names "shell": "content_shell" (content-shell/content_shell).
# Prints the path of its binary.
#
# Usage: bash tools/old-engine/fetch.sh <version>     e.g. 56
set -euo pipefail

version=${1:?usage: fetch.sh <version>}
root=$(cd "$(dirname "$0")/../.." && pwd)
engine() {
  node -p "(require('$root/tests/old-engine/engines.json').engines['$version'] ?? {})['$1'] ?? ''"
}
revision=$(engine revision)
if [ -z "$revision" ]; then
  echo "no engine $version in tests/old-engine/engines.json" >&2
  exit 2
fi
case "$(engine shell)" in
  content_shell) zip=content-shell.zip binary=content-shell/content_shell ;;
  '') zip=chrome-linux.zip binary=chrome-linux/chrome ;;
  *) echo "engine $version: unknown shell $(engine shell)" >&2; exit 2 ;;
esac
dir="$root/.old-engines/$version"
if [ ! -x "$dir/$binary" ]; then
  mkdir -p "$dir"
  curl -fsSL --retry 3 -o "$dir/$zip" \
    "https://storage.googleapis.com/chromium-browser-snapshots/Linux_x64/$revision/$zip"
  unzip -q -o "$dir/$zip" -d "$dir"
  rm "$dir/$zip"
fi
echo "$dir/$binary"
