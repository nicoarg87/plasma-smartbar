#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
[[ $# -eq 1 || ( $# -eq 2 && "$2" == --no-playback ) ]] || exit 2
root=$(mktemp -d)
server_pid=
player_pid=
cleanup() {
    if [[ -n "$player_pid" ]]; then kill "$player_pid" 2>/dev/null || true; fi
    if [[ -n "$server_pid" ]]; then
        kill -CONT "$server_pid" 2>/dev/null || true
        kill "$server_pid" 2>/dev/null || true
    fi
    if [[ -n "$player_pid" ]]; then wait "$player_pid" 2>/dev/null || true; fi
    if [[ -n "$server_pid" ]]; then wait "$server_pid" 2>/dev/null || true; fi
    rm -rf -- "$root"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
export HOME="$root" XDG_CONFIG_HOME="$root/config" XDG_RUNTIME_DIR="$root/runtime"
mkdir -m 700 "$XDG_CONFIG_HOME" "$XDG_RUNTIME_DIR"
export PULSE_SERVER="unix:$root/pulse.sock" PULSE_COOKIE="$root/cookie"
export PULSE_RUNTIME_PATH="$XDG_RUNTIME_DIR"
unset PULSE_SINK PULSE_SOURCE
cat > "$root/pulse.pa" <<EOF
load-module module-native-protocol-unix socket=$root/pulse.sock auth-anonymous=1
load-module module-null-sink sink_name=smartbar_test
set-default-sink smartbar_test
EOF
pulseaudio --daemonize=no --use-pid-file=no --exit-idle-time=-1 --log-target=stderr -n -F "$root/pulse.pa" >"$root/server.log" 2>&1 &
server_pid=$!
for ((i=0; i<100; i++)); do
    kill -0 "$server_pid" 2>/dev/null || { cat "$root/server.log"; exit 1; }
    if timeout 1 pactl info >/dev/null 2>&1; then break; fi
    sleep 0.1
done
timeout 2 pactl info >/dev/null
export SMARTBAR_TEST_EXPECT_STREAM=0
if [[ ${2:-} != --no-playback ]]; then
    export SMARTBAR_TEST_EXPECT_STREAM=1
    pacat --playback --raw --format=s16le --rate=44100 --channels=1 --device=smartbar_test --client-name=SmartBarFixture --stream-name=SmartBarFixture </dev/zero >"$root/player.log" 2>&1 &
    player_pid=$!
fi
export SMARTBAR_TEST_PULSE_PID="$server_pid"
if ! "$1"; then
    cat "$root/server.log"
    if [[ -f "$root/player.log" ]]; then cat "$root/player.log"; fi
    exit 1
fi
