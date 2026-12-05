# SPDX-License-Identifier: MIT
# Read-only probe: never activate an effect or start a D-Bus service.
if command -v busctl >/dev/null 2>&1; then
    if signature=$(busctl --user --timeout=1s --auto-start=no introspect \
        org.kde.KWin.HighlightWindow /org/kde/KWin/HighlightWindow \
        org.kde.KWin.HighlightWindow 2>/dev/null); then
        if printf '%s\n' "$signature" | awk '$1 == ".highlightWindows" && $2 == "method" && $3 == "as" { found=1 } END { exit !found }'; then
            printf '%s\n' 'SmartBar KWin: highlightWindows(as) disponible; solo introspección'
        else
            printf '%s\n' 'SmartBar KWin: interfaz de resaltado sin firma esperada'
        fi
    else
        printf '%s\n' 'SmartBar KWin: interfaz de resaltado no disponible o inaccesible'
    fi
else
    printf '%s\n' 'SmartBar KWin: busctl no disponible; resaltado no comprobado'
fi
