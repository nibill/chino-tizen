#!/usr/bin/env bash
# The built app (dist/) in an older TV's engine: fetches it
# (tools/old-engine/fetch.sh), gives it a display where there is none (Xvfb),
# and runs tests/old-engine/check.mjs. Linux x86-64 only - the engines are
# Linux builds; on Ubuntu 22.04 tools/old-engine/deps.sh installs what they
# need. Pictures of each step go to test-results/old-engine/<version>/.
#
# Usage: bash tools/old-engine/run.sh <version>     e.g. 56
set -euo pipefail

version=${1:?usage: run.sh <version>}
root=$(cd "$(dirname "$0")/../.." && pwd)
chrome=$(bash "$root/tools/old-engine/fetch.sh" "$version")

if [ -z "${DISPLAY:-}" ]; then
  Xvfb :99 -screen 0 1920x1080x24 -nolisten tcp >/dev/null 2>&1 &
  xvfb=$!
  trap 'kill $xvfb 2>/dev/null || true' EXIT
  export DISPLAY=:99
  for _ in $(seq 1 50); do
    [ -e /tmp/.X11-unix/X99 ] && break
    sleep 0.2
  done
fi

reports=$(node -p "require('$root/tests/old-engine/engines.json').engines['$version'].reports")
node "$root/tests/old-engine/check.mjs" "$chrome" --expect "$reports" --out "$root/test-results/old-engine/$version"
