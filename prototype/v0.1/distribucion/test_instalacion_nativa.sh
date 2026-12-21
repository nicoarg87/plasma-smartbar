#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Run as an unprivileged test user in a disposable target-distribution container.
set -euo pipefail
[[ $(id -u) != 0 ]]
sandbox="$(mktemp -d)"
trap 'rm -rf -- "$sandbox"' EXIT
export HOME="$sandbox" XDG_DATA_HOME="$sandbox/data" XDG_CONFIG_HOME="$sandbox/config" XDG_STATE_HOME="$sandbox/state"
mkdir -p "$XDG_CONFIG_HOME"
fixture="$XDG_CONFIG_HOME/plasma-org.kde.plasma.desktop-appletsrc"
printf 'KDE fixture\n' > "$fixture"
plasma-smartbar --help
plasma-smartbar install
plasma-smartbar status
root="$XDG_DATA_HOME/plasma-smartbar-experimental"
binary="$root/releases/$1/prototype/v0.1/bin/smartbar_input_mask_probe"
test -x "$binary"
ldd "$binary" | tee "$sandbox/ldd.txt"
! grep -q 'not found' "$sandbox/ldd.txt"
test ! -e "$XDG_CONFIG_HOME/autostart/plasma-smartbar-experimental.desktop"
plasma-smartbar uninstall
test ! -e "$root/releases/$1"
test "$(cat "$fixture")" == 'KDE fixture'
printf 'NATIVE_PACKAGE_INSTALL: package manager installed, per-user activation, ELF dependencies, uninstall and KDE preserved\n'
