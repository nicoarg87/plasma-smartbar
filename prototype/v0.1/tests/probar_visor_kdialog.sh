#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# KDialog real en pantalla X11 virtual, exclusivamente datos sintéticos.
set -euo pipefail
umask 077
HERE="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
tmp="$(mktemp -d)"
viewer_pid=""
cleanup() {
    if [[ -n "$viewer_pid" ]]; then
        kill "$viewer_pid" 2>/dev/null || true
        wait "$viewer_pid" 2>/dev/null || true
    fi
    rm -rf -- "$tmp"
}
trap cleanup EXIT
export XDG_STATE_HOME="$tmp/state"
export XDG_CONFIG_HOME="$tmp/config"
export XDG_CACHE_HOME="$tmp/cache"
export QT_QPA_PLATFORM=xcb
unset WAYLAND_DISPLAY
mkdir -p "$XDG_CONFIG_HOME" "$XDG_CACHE_HOME"
root="$XDG_STATE_HOME/plasma-smartbar/ensayos"
session="sesion-20261207-010203-abcdefgh"
mkdir -p "$root/$session"
printf '%s\n' '{"schemaVersion":1,"incident":{"structuredDetailAvailable":false,"marker":"SMARTBAR_SYNTHETIC_REPORT_736"}}' > "$root/$session/informe-local.json"
printf '%s\n' 'SMARTBAR_SYNTHETIC_LOG_428' > "$root/$session/soledad.log"
before="$(sha256sum "$root/$session/"*)"
run_case() {
    local expected_log="$1" win="" clipboard="" i
    shift
    timeout 35s node "$HERE/../scripts/ver_diagnostico_local.cjs" "$session" "$@" > "$tmp/stdout" 2> "$tmp/stderr" &
    viewer_pid=$!
    for i in $(seq 1 100); do
        win="$(xdotool search --onlyvisible --name 'SmartBar.*diagnóstico local' 2>/dev/null | head -n 1 || true)"
        [[ -z "$win" ]] || break
        kill -0 "$viewer_pid" 2>/dev/null || break
        sleep .1
    done
    [[ -n "$win" ]] || { cat "$tmp/stderr"; echo "No apareció KDialog" >&2; return 1; }
    # Seleccionar y copiar solamente el contenido sintético de la caja de texto.
    xdotool windowfocus --sync "$win"
    xdotool mousemove --window "$win" 140 100 click 1
    xdotool key --clearmodifiers ctrl+a ctrl+c
    for i in $(seq 1 20); do
        clipboard="$(timeout 1s xclip -selection clipboard -o 2>/dev/null || true)"
        [[ "$clipboard" == *SMARTBAR_SYNTHETIC_REPORT_736* ]] && break
        sleep .1
    done
    [[ "$clipboard" == *SMARTBAR_SYNTHETIC_REPORT_736* ]] || { echo "KDialog no mostró/copió el informe esperado" >&2; return 1; }
    if [[ "$expected_log" == yes ]]; then
        [[ "$clipboard" == *SMARTBAR_SYNTHETIC_LOG_428* ]] || { echo "No se mostró el log solicitado" >&2; return 1; }
    else
        [[ "$clipboard" != *SMARTBAR_SYNTHETIC_LOG_428* ]] || { echo "Log expuesto sin solicitud" >&2; return 1; }
    fi
    xdotool key --clearmodifiers Escape
    wait "$viewer_pid"
    viewer_pid=""
    [[ ! -s "$tmp/stdout" && ! -s "$tmp/stderr" ]] || { echo "El visor degradó inesperadamente a terminal" >&2; return 1; }
    [[ "$(sha256sum "$root/$session/"*)" == "$before" ]]
}
run_case no
run_case yes --logs
echo "KDialog real: informe visible, logs solo bajo solicitud, cierre y preservación aprobados en X11 virtual."
