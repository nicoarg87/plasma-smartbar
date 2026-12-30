#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Isolated, unprivileged CI: not a user audio session, not Spectacle.
set -euo pipefail
[[ $# == 1 && -x "$1" && $(id -u) != 0 ]] || exit 2
[[ -z ${DISPLAY:-} && -z ${WAYLAND_DISPLAY:-} && -z ${WAYLAND_SOCKET:-} ]] || exit 2
: "${DBUS_SESSION_BUS_ADDRESS:?private dbus-run-session required}"
out=$(realpath "$1")
work=$(mktemp -d)
pids=()
cleanup() {
  rc=$?
  trap - EXIT
  for pid in "${pids[@]}"; do kill "$pid" 2>/dev/null || true; done
  for pid in "${pids[@]}"; do wait "$pid" 2>/dev/null || true; done
  if (( rc != 0 )); then
    for file in "$work"/*.log; do [[ ! -f "$file" ]] || { echo "=== ${file##*/} ==="; tail -n 30 "$file"; }; done
  fi
  rm -rf -- "$work"
  exit "$rc"
}
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
unset PULSE_SINK PULSE_SOURCE PULSE_COOKIE PIPEWIRE_CORE PIPEWIRE_RUNTIME_DIR PIPEWIRE_CONFIG_DIR PIPEWIRE_CONFIG_PREFIX
export HOME="$work/home" XDG_CONFIG_HOME="$work/config" XDG_DATA_HOME="$work/data" XDG_STATE_HOME="$work/state" XDG_CACHE_HOME="$work/cache" XDG_RUNTIME_DIR="$work/runtime"
mkdir -m 700 "$HOME" "$XDG_CONFIG_HOME" "$XDG_DATA_HOME" "$XDG_STATE_HOME" "$XDG_CACHE_HOME" "$XDG_RUNTIME_DIR"
export PIPEWIRE_REMOTE=pipewire-0 PULSE_SERVER="unix:$XDG_RUNTIME_DIR/pulse/native" LC_ALL=C.UTF-8
pipewire >"$work/pipewire.log" 2>&1 & pids+=("$!")
for ((i=0;i<100;i++)); do
  if [[ -S "$XDG_RUNTIME_DIR/pipewire-0" ]] && timeout 2 pw-cli info 0 >/dev/null 2>&1; then break; fi
  kill -0 "${pids[0]}"; sleep .1
done
timeout 2 pw-cli info 0 >/dev/null
wireplumber >"$work/wireplumber.log" 2>&1 & pids+=("$!")
pipewire-pulse >"$work/pulse.log" 2>&1 & pids+=("$!")
for ((i=0;i<100;i++)); do
  if [[ -S "$XDG_RUNTIME_DIR/pulse/native" ]] && timeout 2 pactl info >/dev/null 2>&1; then break; fi
  kill -0 "${pids[2]}"; sleep .1
done
test -S "$XDG_RUNTIME_DIR/pulse/native"
timeout 2 pactl info | grep -F 'PulseAudio (on PipeWire'
# Visible fixture-only identity evidence; no command arguments or user processes.
for idx in 0 2; do
  printf "Fixture executable=%s comm=%s\n" "$(basename "$(readlink "/proc/${pids[$idx]}/exe")")" "$(cat "/proc/${pids[$idx]}/comm")"
done
timeout 5 pactl load-module module-null-sink sink_name=smartbar_test rate=48000 channels=2
# Generated zero PCM, no microphones, files or real device access.
pacat --playback --raw --format=s16le --rate=48000 --channels=2 --device=smartbar_test --client-name=SmartBarFixture --stream-name=SmartBarFixture </dev/zero >"$work/player.log" 2>&1 & pids+=("$!")
for ((i=0;i<100;i++)); do
  if [[ $(timeout 2 pactl list sink-inputs short | wc -l) == 1 ]]; then break; fi
  kill -0 "${pids[3]}"; sleep .1
done
[[ $(timeout 2 pactl list sink-inputs short | wc -l) == 1 ]]
# Require a running graph, not merely an available socket.
for ((i=0;i<50;i++)); do
  pw-dump >"$work/graph.json"
  if python3 - "$work/graph.json" <<'PY'
import json,sys
nodes=[o for o in json.load(open(sys.argv[1])) if o.get("type")=="PipeWire:Interface:Node"]
assert any(n.get("info",{}).get("state")=="running" and n.get("info",{}).get("props",{}).get("media.class")=="Stream/Output/Audio" for n in nodes), "real running audio stream required"
PY
  then break; fi
  sleep .1
done
(( i < 50 ))
diag=prototype/v0.1/scripts/diagnosticar_carga_grabacion.cjs
report=recording-load-results
mkdir -p "$report"
# Cross-over order: each mode twice, encode and no encode. The graph and
# playback stay alive; software video workload is explicitly NOT capture.
for entry in playback-off recording-on recording-off playback-on; do
  phase=${entry%-*}; mode=${entry#*-}
  "$out" "$mode" >"$work/$entry.log" 2>&1 & observer=$!; pids+=("$observer")
  for ((i=0;i<100;i++)); do
    if grep -Fx READY "$work/$entry.log" >/dev/null; then break; fi
    kill -0 "$observer"; sleep .1
  done
  grep -Fx READY "$work/$entry.log"
  if [[ "$phase" == recording ]]; then
    ffmpeg -nostdin -hide_banner -loglevel error -re -f lavfi -i testsrc2=size=1280x720:rate=30 -t 11 -an -c:v libx264 -preset medium -threads 2 -filter_threads 1 -f null - >"$work/$entry-encode.log" 2>&1 &
    encoder=$!; pids+=("$encoder")
    sleep .4
    kill -0 "$encoder"
  fi
  node "$diag" "$phase" 8 >"$report/$entry.json"
  cat "$report/$entry.json"
  if [[ "$phase" == recording ]]; then wait "$encoder"; unset 'pids[-1]'; fi
  wait "$observer"; unset 'pids[-1]'
  grep '^CPU_PERCENT ' "$work/$entry.log" >"$report/$entry.cpu"
  [[ $(timeout 2 pactl list sink-inputs short | wc -l) == 1 ]]
done
python3 prototype/v0.1/tests/recording-load/check.py "$report"
