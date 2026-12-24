#!/usr/bin/env bash
# Installs a browser and the system packages it needs on a GitHub machine: install-test-browser.sh webkit
#
# GitHub's nearest Ubuntu server sometimes slows to a crawl, which has held up a run for over ten minutes. apt only
# moves on from a server that goes silent, so a first try that takes too long is stopped, and the second skips it.
set -euo pipefail

browser=$1
playwright="$(command -v node) node_modules/playwright/cli.js"
packages="$playwright install-deps $browser"
if [ "$browser" = firefox ]; then packages="$packages && apt-get install -y pulseaudio"; fi

# The limit runs as root, because apt does: an ordinary user couldn't stop it, and it would keep its lock.
if ! sudo timeout --kill-after=10 "${FIRST_TRY:-120}" bash -c "$packages"; then
  echo '::warning::Installing packages failed or took too long. Trying again without the first Ubuntu server.'
  sudo sed -i '/priority:1/d' /etc/apt/apt-mirrors.txt
  # Stopped halfway through installing, dpkg still finishes what it's doing. Let it, then set up what's left.
  timeout 120 bash -c 'while pgrep -x "apt-get|dpkg" > /dev/null; do sleep 1; done'
  sudo dpkg --configure -a
  sudo timeout --kill-after=10 300 bash -c "$packages"
fi

timeout --kill-after=10 120 $playwright install "$browser" || timeout --kill-after=10 240 $playwright install "$browser"
