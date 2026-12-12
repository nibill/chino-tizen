#!/usr/bin/env bash
# What the older engines (tests/old-engine/engines.json) need on Ubuntu 22.04,
# the last release that still has GConf, which Chromium 56 and 63 link: a
# virtual display, fonts for what the app's own faces don't cover, and the
# libraries the four builds are linked with.
set -euo pipefail

export DEBIAN_FRONTEND=noninteractive
apt-get update
apt-get install -y --no-install-recommends \
  ca-certificates curl unzip xvfb xauth fonts-dejavu-core libatomic1 \
  libgconf-2-4 libgtk2.0-0 libgtk-3-0 libnss3 libxss1 libasound2 libxtst6 libx11-xcb1 \
  libatk-bridge2.0-0 libcups2 libdbus-1-3 libxcomposite1 libxcursor1 libxdamage1 libxi6 \
  libxrandr2 libgbm1 libdrm2 libxkbcommon0
