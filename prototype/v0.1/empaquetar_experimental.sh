#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Build a local experimental archive from committed sources only. No install.
set -euo pipefail
umask 077
HERE="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
if [[ "${1:-}" == --help ]]; then
    printf 'Uso: bash prototype/v0.1/empaquetar_experimental.sh DIRECTORIO_EXISTENTE [SHA_COMPLETO|HEAD] [--installer]\n'
    printf 'Compila para el equipo actual y crea un tar.gz versionado; no instala ni toca KDE.\n'
    printf 'Con --installer, incluye el gestor de instalación de la misma revisión y el paquete de ejecución.\n'
    exit 0
fi
if (( $# < 1 || $# > 3 )) || [[ $# == 3 && "$3" != --installer ]]; then printf 'Usá --help.\n' >&2; exit 2; fi
BUNDLE=false
if [[ "${3:-}" == --installer ]]; then BUNDLE=true; fi
for tool in git cmake c++ tar gzip sha256sum node readelf; do
    command -v "$tool" >/dev/null || { printf 'Falta dependencia de construcción: %s\n' "$tool" >&2; exit 3; }
done
[[ -d "$1" ]] || { printf 'El directorio de salida debe existir.\n' >&2; exit 2; }
OUT="$(cd -- "$1" && pwd -P)"
ROOT="$(git -C "$HERE" rev-parse --show-toplevel)"
REF="${2:-HEAD}"
if [[ "$REF" != HEAD && ! "$REF" =~ ^[0-9a-f]{40}$ ]]; then
    printf 'Indicá un SHA completo o usá HEAD.\n' >&2; exit 2
fi
REV="$(git -C "$ROOT" rev-parse --verify "$REF^{commit}")"
EPOCH="$(git -C "$ROOT" show -s --format=%ct "$REV")"
ARCH="$(uname -m)"
[[ "$REV" =~ ^[0-9a-f]{40}$ && "$EPOCH" =~ ^[0-9]+$ && "$ARCH" =~ ^[A-Za-z0-9_+-]+$ ]] || exit 2
NAME="plasma-smartbar-experimental-${REV:0:12}-$ARCH.tar.gz"
BUNDLE_NAME="plasma-smartbar-instalador-${REV:0:12}-$ARCH"
DEST="$OUT/$NAME"
if "$BUNDLE"; then DEST="$OUT/$BUNDLE_NAME.tar.gz"; fi
[[ ! -e "$DEST" && ! -L "$DEST" ]] || { printf 'Ya existe el paquete; no se sobrescribe.\n' >&2; exit 6; }
WORK="$(mktemp -d "$OUT/.smartbar-package.XXXXXXXX")"
trap 'rm -rf -- "$WORK"' EXIT
trap 'exit 130' INT
trap 'exit 143' TERM
PAYLOAD="$WORK/payload"
mkdir -p -- "$PAYLOAD"
P="prototype/v0.1"
# Explicit runtime helpers plus the complete tracked QML/JS/config tree.
runtime=(
    "$P/probar_islas_juntas.sh" "$P/preview_soledad_input_mask.qml" "$P/preview_malvina_input_mask.qml"
    "$P/catalogo_aplicaciones.py"
)
for script in probe_kwin_highlight.sh leer_apariencia_playa.qml importar_apariencia_conjunta.cjs \
    wallpaper_playa_kde.cjs wallpaper_fade_package.cjs leer_menu_sni_seguro.cjs sni_dbusmenu_reader.js \
    sni_dbusmenu_layout.js sni_dbusmenu_action_policy.js \
    ejecutar_menu_sni_seguro.cjs sni_dbusmenu_dispatch.js sni_dbusmenu_revalidation.js \
    informe_supervisor.cjs diagnostico_informe.cjs diagnostico_metadatos.cjs \
    diagnostico_procedencia.cjs diagnostico_proveedores.cjs revisar_informe_local.cjs \
    ver_diagnostico_local.cjs decidir_informe_local.cjs medir_recursos.cjs \
    resource_detail.cjs resource_graphics_energy.cjs resource_targets.cjs resource_session.cjs comparar_recursos.cjs; do
    runtime+=("$P/scripts/$script")
done
# Only the five authorized original image files. No local .smartbar-* resources.
A="$P/package/contents/ui/assets"
assets=(
    "$A/FactoryNightTheme.js" "$A/FactorySunsetTheme.js" "$A/FactoryDayTheme.js"
    "$A/so-tropical.png" "$A/so-tropical.gif"
    "$A/wallpapers/day.png" "$A/wallpapers/sunset.png" "$A/wallpapers/night.png"
    "$A/wallpapers/manifest.json"
)
runtime+=("$P/wallpaper-fade/metadata.json" "$P/wallpaper-fade/contents/config/main.xml" "$P/wallpaper-fade/contents/ui/main.qml" "$P/wallpaper-fade/contents/ui/FadeSurface.qml")
required=(LICENSE docs/LICENCIAS_RECURSOS_GRAFICOS.md "$P/package/metadata.json" "${runtime[@]}" "${assets[@]}")
declare -A selected=()
for file in "${required[@]}"; do selected["$file"]=required; done
git -C "$ROOT" ls-tree -rz "$REV" -- LICENSE docs/LICENCIAS_RECURSOS_GRAFICOS.md "$P/package" "$P/native_probes" "${runtime[@]}" > "$WORK/tree"
paths=()
while IFS= read -r -d '' record; do
    meta="${record%%$'\t'*}"; file="${record#*$'\t'}"; mode="${meta%% *}"
    # Refuse unusual path names in the distributable tree; never follow symlinks.
    if [[ -v 'selected[$file]' ]]; then :
    elif [[ "$file" == "$P/package/"* && "$file" != */.* && "$file" != "$A/"* ]]; then
        case "$file" in *.qml|*.js|*.json|*.xml|*/qmldir) ;; *) continue ;; esac
    elif [[ "$file" == "$P/native_probes/"* && "$file" != "$P/native_probes/tests/"* && "$file" != */.* ]]; then
        case "$file" in *.cpp|*.h|*/CMakeLists.txt) ;; *) continue ;; esac
    else continue
    fi
    [[ "$mode" == 100644 || "$mode" == 100755 ]] || { printf 'Recurso no regular en el commit: %s\n' "$file" >&2; exit 4; }
    [[ "$file" =~ ^[A-Za-z0-9_./+-]+$ ]] || { printf 'Ruta no admitida en paquete.\n' >&2; exit 4; }
    paths+=("$file"); selected["$file"]=found
done < "$WORK/tree"
for file in "${required[@]}"; do
    [[ "${selected[$file]}" == found ]] || { printf 'Falta recurso versionado: %s\n' "$file" >&2; exit 4; }
done
git -C "$ROOT" archive --format=tar "$REV" -- "${paths[@]}" | tar -xf - -C "$PAYLOAD"
for file in "${paths[@]}"; do
    [[ -f "$PAYLOAD/$file" && ! -L "$PAYLOAD/$file" ]] || { printf 'Recurso ausente al exportar: %s\n' "$file" >&2; exit 4; }
done
# Check the exact authorized bytes, not a filename or a local replacement.
(
    cd "$PAYLOAD"
    sha256sum -c --strict <<'HASHES'
0c6e646886ba293db5b53d13f81a7421b4ceaee56d6bd92ed99745da273d4137  prototype/v0.1/package/contents/ui/assets/so-tropical.png
a10b34548abae1d3e699d5b92a23f38745b349f9cf73ebc59806fce6f56f5621  prototype/v0.1/package/contents/ui/assets/so-tropical.gif
57c05a589acfc17e8adf9688cce1ee0f69cf585bd407de3c7d4956c4f0b90401  prototype/v0.1/package/contents/ui/assets/wallpapers/day.png
426ad76fdab09aa28feba4d3d4b076c2638ec8ec7df02e743f949c796cf462ea  prototype/v0.1/package/contents/ui/assets/wallpapers/sunset.png
643454f74565e13782a42a0d7c5dc247a3d278f1ca5a1aa7669ecc4c96141633  prototype/v0.1/package/contents/ui/assets/wallpapers/night.png
HASHES
)
# Local target toolchain; archive reproducibility does not certify binary equality
# across different distributions, compilers, dependencies or build configurations.
export SOURCE_DATE_EPOCH="$EPOCH"
cmake -S "$PAYLOAD/$P/native_probes" -B "$WORK/build" -DCMAKE_BUILD_TYPE=Release
cmake --build "$WORK/build" --target smartbar_input_mask_probe --parallel 2
mkdir -p -- "$PAYLOAD/$P/bin"
install -m 700 -- "$WORK/build/smartbar_input_mask_probe" "$PAYLOAD/$P/bin/smartbar_input_mask_probe"
rm -rf -- "$PAYLOAD/$P/native_probes"
readelf -d "$PAYLOAD/$P/bin/smartbar_input_mask_probe" > "$WORK/dynamic"
node - "$REV" "$ARCH" "$EPOCH" "$WORK/dynamic" > "$PAYLOAD/BUILD_INFO.json" <<'JS'
const fs=require("node:fs");
const {execFileSync}=require("node:child_process");
const [revision,architecture,epoch,dynamic]=process.argv.slice(2);
const first=command=>execFileSync(command,["--version"],{encoding:"utf8"}).split("\n")[0];
const needed=[...fs.readFileSync(dynamic,"utf8").matchAll(/\(NEEDED\).*\[([^\]]+)\]/g)].map(m=>m[1]).sort();
if(!needed.length)throw Error("missing ELF dependencies");
process.stdout.write(JSON.stringify({format:1,channel:"experimental",revision,architecture,sourceDateEpoch:Number(epoch),
    compiler:first("c++"),cmake:first("cmake"),needed,launch:"bash prototype/v0.1/probar_islas_juntas.sh --prebuilt",
    runtime:["KDE Plasma 6","KWin/Wayland","Qt 6 compatible with local build","KDE TaskManager, LayerShellQt and KPipeWire QML modules","Bash >=5.1","util-linux flock","Node.js","Python 3","Qt QML runtime"],source:"https://github.com/nicoarg87/plasma-smartbar"},null,2)+"\n");
JS
cat > "$PAYLOAD/README-PILOTO.txt" <<'README'
Plasma SmartBar Islands — paquete experimental, no versión estable.
No incluye preferencias ni recursos personales; no sustituye el panel KDE.
Ver LICENSE, docs/LICENCIAS_RECURSOS_GRAFICOS.md y BUILD_INFO.json.
Los cinco recursos gráficos verificados son originales autorizados CC0-1.0;
las dependencias del sistema conservan sus licencias. No se redistribuyen bibliotecas del sistema.
No habilita autoinicio ni migra configuraciones. T49 verifica instalación y rollback.
README
(
    cd "$PAYLOAD"
    find . -type f ! -name SHA256SUMS -print0 | LC_ALL=C sort -z | xargs -0 sha256sum > SHA256SUMS
    sha256sum -c --strict SHA256SUMS >/dev/null
)
tar --sort=name --mtime="@$EPOCH" --owner=0 --group=0 --numeric-owner -C "$PAYLOAD" -cf - . | gzip -n > "$WORK/archive.tar.gz"
PUBLISH="$WORK/archive.tar.gz"
if "$BUNDLE"; then
    # Companion installer from exactly the same commit, not the working tree.
    installer="$P/instalar_experimental.py"
    mode="$(git -C "$ROOT" ls-tree "$REV" -- "$installer" | cut -d ' ' -f 1)"
    [[ "$mode" == 100644 || "$mode" == 100755 ]] || { printf 'Gestor versionado no regular o ausente.\n' >&2; exit 4; }
    bundle="$WORK/$BUNDLE_NAME"
    mkdir -m 700 -- "$bundle"
    mv -- "$PUBLISH" "$bundle/$NAME"
    git -C "$ROOT" show "$REV:$installer" > "$bundle/instalar_experimental.py"
    chmod 700 "$bundle/instalar_experimental.py"
    cat > "$bundle/INSTALAR.txt" <<'README'
Plasma SmartBar Islands — instalador experimental para un usuario.
Requiere un entorno compatible con el equipo y las bibliotecas de compilación.
Extraé este directorio completo en una carpeta nueva y verificá SHA256SUMS.
Desde el directorio extraído, con Fish:
  sha256sum -c --strict SHA256SUMS
  and python3 instalar_experimental.py install plasma-smartbar-experimental-*.tar.gz
Antes de actualizar, cerrá SmartBar mediante su gestor instalado (stop).
No requiere root, no cambia KDE, no inicia la aplicación ni activa autoinicio.
Para uso y rollback: https://github.com/nicoarg87/plasma-smartbar/blob/main/docs/INSTALACION_EXPERIMENTAL_T49.md
Los hashes verifican integridad, no autenticidad de un origen desconocido.
README
    (cd "$bundle"; sha256sum -- "$NAME" instalar_experimental.py INSTALAR.txt > SHA256SUMS
        sha256sum -c --strict SHA256SUMS >/dev/null)
    PUBLISH="$WORK/installer.tar.gz"
    tar --sort=name --mtime="@$EPOCH" --owner=0 --group=0 --numeric-owner -C "$WORK" -cf - "$BUNDLE_NAME" | gzip -n > "$PUBLISH"
fi
# No overwrite even if another builder published the same name meanwhile.
ln -- "$PUBLISH" "$DEST" || { printf 'No se publicó; destino ocupado.\n' >&2; exit 6; }
printf 'Paquete experimental creado (no instalado): %s\n' "$DEST"
sha256sum -- "$DEST"
