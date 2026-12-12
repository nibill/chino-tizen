#!/usr/bin/env bash
# Fetches the desktop Chromium of an older TV's engine (Linux x86-64), by the
# version named in tests/old-engine/engines.json, into .old-engines/<version>/:
# the browser (chrome-linux/chrome), or the content shell of the same revision
# where the engine names "shell": "content_shell" (content-shell/content_shell).
# The zip's sha256 has to be the one engines.json names, or nothing is
# unpacked. Prints the path of its binary.
#
# Usage: bash tools/old-engine/fetch.sh <version>     e.g. 56
set -euo pipefail

version=${1:?usage: fetch.sh <version>}
root=$(cd "$(dirname "$0")/../.." && pwd)
engine() {
  node -p "(require('$root/tests/old-engine/engines.json').engines['$version'] ?? {})['$1'] ?? ''"
}
revision=$(engine revision)
sha256=$(engine sha256)
if [ -z "$revision" ] || [ -z "$sha256" ]; then
  echo "no engine $version, or none with a revision and a sha256, in tests/old-engine/engines.json" >&2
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
  got=$(sha256sum "$dir/$zip" | cut -d' ' -f1)
  if [ "$got" != "$sha256" ]; then
    echo "engine $version: $zip of revision $revision is not the file named (sha256 $got, not $sha256)" >&2
    rm -f "$dir/$zip"
    exit 3
  fi
  unzip -q -o "$dir/$zip" -d "$dir"
  rm "$dir/$zip"
fi
echo "$dir/$binary"
