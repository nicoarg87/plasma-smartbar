#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Diagnóstico del pack privado: compila solo el validador Qt, sin iniciar islas.
set -euo pipefail
umask 077
if (( $# > 1 )); then
    printf 'Uso: bash diagnosticar_pack_local.sh [PACK_JSON]\n' >&2
    exit 2
fi
pack="${1:-${XDG_DATA_HOME:-$HOME/.local/share}/plasma-smartbar-experimental/private/.smartbar-runtime-theme-pack.json}"
[[ -f "$pack" ]] || { printf 'SmartBar temas: pack privado ausente\n' >&2; exit 2; }
for tool in git c++ pkg-config tar mktemp; do
    command -v "$tool" >/dev/null || { printf 'Falta herramienta: %s\n' "$tool" >&2; exit 2; }
done
pkg-config --exists Qt6Core Qt6Gui Qt6Qml || { printf 'Faltan metadatos de desarrollo de Qt 6\n' >&2; exit 2; }
here="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
root="$(git -C "$here" rev-parse --show-toplevel)"
rev="$(git -C "$root" rev-parse --verify HEAD^{commit})"
work="$(mktemp -d)"
trap 'rm -rf -- "$work"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
p=prototype/v0.1
git -C "$root" archive "$rev" -- \
    "$p/native_probes/theme_pack_diagnostics.h" \
    "$p/native_probes/appearance_profile_store.h" \
    "$p/native_probes/appearance_profile_read.h" \
    "$p/native_probes/appearance_patch_policy.h" \
    "$p/package/contents/ui/RuntimeAppearance.js" | tar -xf - -C "$work"
mkdir "$work/$p/bin"
cat > "$work/main.cpp" <<'CPP'
#include "theme_pack_diagnostics.h"
int main(int argc, char **argv) {
    QCoreApplication app(argc, argv);
    if (argc != 2) return 2;
    return diagnoseThemePack(QString::fromLocal8Bit(argv[1]));
}
CPP
read -r -a flags <<< "$(pkg-config --cflags --libs Qt6Core Qt6Gui Qt6Qml)"
c++ -std=c++17 -fPIC -I "$work/$p/native_probes" "$work/main.cpp" \
    -o "$work/$p/bin/diagnose" "${flags[@]}"
printf 'SmartBar diagnóstico: revisión %s\n' "$rev"
"$work/$p/bin/diagnose" "$pack"
