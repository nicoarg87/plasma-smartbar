.pragma library

// Solo presentación; no decide ni ejecuta acciones SNI.
function iconName(row) {
    if (!row || row.type === "separator") return ""
    const supplied = String(row.iconName || "")
    if (/^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(supplied)) return supplied
    return fallbackIconName(row)
}

function fallbackIconName(row) {
    if (!row || row.type === "separator") return ""
    const label = String(row.label || "").replace(/_/g, "").toLowerCase()
    if (/^(de)?silenciar\b|^(un)?mute\b|^activar sonido\b/.test(label))
        return /^(des|un|activar)/.test(label) ? "audio-volume-high" : "audio-volume-muted"
    if (/mezclador|mixer/.test(label)) return "audio-volume-high"
    if (/canal maestro|master channel/.test(label)) return "audio-volume-medium"
    if (/configurar|configure|settings|preferencias|preferences/.test(label)) return "configure"
    if (/^(salir|quit|exit)\b/.test(label)) return "application-exit"
    if (/^(mostrar|show|abrir|open)\b/.test(label)) return "window"
    return ""
}
