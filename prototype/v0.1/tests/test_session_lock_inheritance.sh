#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
command -v flock >/dev/null
work="$(mktemp -d)"
child=""
cleanup() {
    if [[ -n "$child" ]]; then kill "$child" 2>/dev/null || true; fi
    rm -rf -- "$work"
}
trap cleanup EXIT
# The supervisor owns the lock, a surviving child must not retain it.
bash -c '
    exec 9>"$1/session.lock"
    flock -n 9
    sleep 30 9>&- &
    echo "$!" > "$1/child.pid"
    if flock -n "$1/session.lock" true; then exit 91; fi
' _ "$work"
child="$(cat "$work/child.pid")"
kill -0 "$child"
flock -n "$work/session.lock" true
script="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")/.." && pwd)/probar_islas_juntas.sh"
bash -n "$script"
grep -F '9>&- >"$SESSION_DIR/soledad.log" 2>&1 &' "$script" >/dev/null
grep -F '9>&- >"$SESSION_DIR/malvina.log" 2>&1 &' "$script" >/dev/null
printf 'OK: exclusión durante supervisión y liberación aunque sobreviva el hijo\n'
