#!/usr/bin/env bash
# SPDX-License-Identifier: MIT
# Use the existing T48/T49 builder; wrap the verified archive in the native package.
set -euo pipefail
umask 077
here="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd -P)"
if [[ ${1:-} == --help ]]; then
    printf '%s\n' 'Uso: bash prototype/v0.1/distribucion/empaquetar_nativo.sh deb|arch DIRECTORIO_EXISTENTE [SHA_COMPLETO|HEAD]' \
        'Construye localmente, no instala ni toca preferencias.'
    exit
fi
[[ $# == 2 || $# == 3 ]] || exit 2
format="$1"
[[ "$format" == deb || "$format" == arch ]] || exit 2
[[ -d "$2" && $(uname -m) == x86_64 && $(id -u) != 0 ]] || { printf 'Requiere x86_64, directorio existente y usuario sin root.\n' >&2; exit 2; }
# Refuse accidental cross-distro builds: never repackage an Ubuntu artifact.
. /etc/os-release
case "$format:$ID" in
    deb:debian) [[ "$VERSION_ID" == 13 ]] || { printf 'El objetivo es Debian 13.\n' >&2; exit 2; }; tool=dpkg-deb ;;
    arch:arch|arch:cachyos) tool=makepkg ;;
    *) printf 'Construí para la distribución de destino.\n' >&2; exit 2 ;;
esac
for cmd in "$tool" git python3 sha256sum; do command -v "$cmd" >/dev/null || { printf 'Falta %s\n' "$cmd" >&2; exit 3; }; done
[[ "$format" != deb ]] || command -v dpkg-shlibdeps >/dev/null
root="$(git -C "$here" rev-parse --show-toplevel)"
ref="${3:-HEAD}"
[[ "$ref" == HEAD || "$ref" =~ ^[a-f0-9]{40}$ ]] || exit 2
rev="$(git -C "$root" rev-parse --verify "$ref^{commit}")"
# Builder and launcher must themselves be identical to the selected revision.
p=prototype/v0.1
for f in empaquetar_experimental.sh distribucion/empaquetar_nativo.sh distribucion/plasma-smartbar; do
    git -C "$root" show "$rev:$p/$f" | cmp - "$root/$p/$f" || { printf 'Actualizá el constructor a la revisión indicada.\n' >&2; exit 4; }
done
epoch="$(git -C "$root" show -s --format=%ct "$rev")"
export SOURCE_DATE_EPOCH="$epoch"
version="0.1.0.experimental.$epoch.${rev:0:12}"
name=plasma-smartbar-experimental
out="$(cd -- "$2" && pwd -P)"
work="$(mktemp -d "$out/.smartbar-native.XXXXXXXX")"
trap 'rm -rf -- "$work"' EXIT
stage="$work/stage"
share="$stage/usr/share/$name"
mkdir -p "$share" "$stage/usr/bin" "$stage/usr/share/licenses/$name"
SMARTBAR_REQUIRE_GLOBALACCEL=1 bash "$here/../empaquetar_experimental.sh" "$work" "$rev" --installer
bundle="plasma-smartbar-instalador-${rev:0:12}-x86_64"
tar -xzf "$work/$bundle.tar.gz" -C "$work"
(cd "$work/$bundle"; sha256sum -c --strict SHA256SUMS)
install -m 644 "$work/$bundle/plasma-smartbar-experimental-${rev:0:12}-x86_64.tar.gz" "$share/runtime.tar.gz"
install -m 644 "$work/$bundle/instalar_experimental.py" "$share/manager.py"
install -m 755 "$here/plasma-smartbar" "$stage/usr/bin/plasma-smartbar"
git -C "$root" show "$rev:LICENSE" > "$stage/usr/share/licenses/$name/LICENSE"
git -C "$root" show "$rev:docs/LICENCIAS_RECURSOS_GRAFICOS.md" > "$stage/usr/share/licenses/$name/LICENCIAS_RECURSOS_GRAFICOS.md"
(cd "$share"; sha256sum runtime.tar.gz manager.py > SHA256SUMS)
# System staging must be readable by normal users. The private manager will
# create its own 0700 user-owned state when explicitly invoked.
find "$stage" -type d -exec chmod 755 {} +
find "$stage" -type f ! -path "$stage/usr/bin/plasma-smartbar" -exec chmod 644 {} +
if [[ "$format" == deb ]]; then
    mkdir -p "$work/shlib/debian" "$work/shlib/payload" "$stage/DEBIAN" "$stage/usr/share/doc/$name"
    chmod 755 "$stage/DEBIAN" "$stage/usr/share/doc/$name"
    tar -xzf "$share/runtime.tar.gz" -C "$work/shlib/payload"
    cat > "$work/shlib/debian/control" <<'CONTROL'
Source: plasma-smartbar-experimental
Section: utils
Priority: optional
Maintainer: Plasma SmartBar Islands <nicoarg87@users.noreply.github.com>

Package: plasma-smartbar-experimental
Architecture: any
Description: Experimental Plasma SmartBar Islands
CONTROL
    # Derive actual ELF library dependency names/versions on Debian, including
    # optional Pulse/GIO when compiled in. QML imports are runtime dependencies.
    shlibs="$(cd "$work/shlib"; dpkg-shlibdeps -O -e payload/prototype/v0.1/bin/smartbar_input_mask_probe)"
    shlibs="${shlibs#shlibs:Depends=}"
    [[ -n "$shlibs" && "$shlibs" != *$'\n'* ]] || exit 4
    depends='bash (>= 5.1), python3 (>= 3.9), nodejs, util-linux, coreutils, plasma-workspace (>= 6), kwin-wayland, qt6-wayland, qml6-module-qtcore, qml6-module-qtqml, qml6-module-qtqml-models, qml6-module-qtqml-workerscript, qml6-module-qtquick, qml6-module-qtquick-controls, qml6-module-qtquick-templates, qml6-module-qtquick-window, qml6-module-qtquick-layouts, qml6-module-qtquick-dialogs, qml6-module-qtquick-effects, qml6-module-qt-labs-folderlistmodel, qml6-module-org-kde-layershell, qml6-module-org-kde-pipewire, qml6-module-org-kde-kirigami'
    cat > "$stage/DEBIAN/control" <<CONTROL
Package: $name
Version: 0.1.0~experimental.$epoch.${rev:0:12}-1
Section: utils
Priority: optional
Architecture: amd64
Maintainer: Plasma SmartBar Islands <nicoarg87@users.noreply.github.com>
Depends: $depends, $shlibs
Homepage: https://github.com/nicoarg87/plasma-smartbar
Description: Plasma SmartBar Islands (experimental)
 Install a packaged runtime for KDE Plasma 6 Wayland.
 Activate explicitly as a normal user with plasma-smartbar install.
 No automatic launch or modification of the KDE panel.
CONTROL
    cat "$stage/usr/share/licenses/$name/LICENSE" "$stage/usr/share/licenses/$name/LICENCIAS_RECURSOS_GRAFICOS.md" > "$stage/usr/share/doc/$name/copyright"
    chmod 644 "$stage/DEBIAN/control" "$stage/usr/share/doc/$name/copyright"
    filename="$name"_0.1.0~experimental."$epoch.${rev:0:12}"-1_amd64.deb
    dpkg-deb --root-owner-group --build "$stage" "$work/$filename"
else
    cat > "$work/PKGBUILD" <<PKG
pkgname=$name
pkgver=$version
pkgrel=1
pkgdesc='Plasma SmartBar Islands experimental (user activation)'
arch=('x86_64')
url='https://github.com/nicoarg87/plasma-smartbar'
license=('MIT' 'CC0-1.0')
depends=('bash' 'python' 'nodejs' 'util-linux' 'coreutils' 'glibc' 'gcc-libs' 'qt6-base>=6.8' 'qt6-declarative>=6.8' 'qt6-wayland' 'plasma-workspace>=6' 'kwin' 'layer-shell-qt' 'kpipewire' 'kirigami' 'kglobalaccel' 'libpulse' 'glib2')
options=('!strip' '!debug')
package() {
    cp -a "\$startdir/stage/usr" "\$pkgdir/"
}
PKG
    (cd "$work"; PKGDEST="$work" makepkg --nodeps --noconfirm)
    mapfile -t built < <(find "$work" -maxdepth 1 -type f -name "$name-*.pkg.tar.zst")
    [[ ${#built[@]} == 1 ]] || { printf 'No se generó un único pkg.tar.zst.\n' >&2; exit 4; }
    filename="${built[0]##*/}"
fi
# Publish atomically without overwriting an existing package.
ln -- "$work/$filename" "$out/$filename" || { printf 'Ya existe el paquete.\n' >&2; exit 6; }
printf 'Paquete nativo generado (no instalado): %s\n' "$out/$filename"
sha256sum -- "$out/$filename"
