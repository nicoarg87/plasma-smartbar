#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
set -euo pipefail
# No usar jamás el bus de sistema del equipo.
exec dbus-run-session -- bash -c '
    set -euo pipefail
    export DBUS_SYSTEM_BUS_ADDRESS="$DBUS_SESSION_BUS_ADDRESS"
    export SMARTBAR_PRIVATE_DBUS_TEST=1
    exec "$1"
' smartbar-private "$1"
