.pragma library
// SPDX-License-Identifier: MIT
// Política de ubicación, sin acciones D-Bus ni dependencias de QML.
// La identidad de presentación jamás autoriza una acción remota.
function identity(entry) {
    if (!entry || typeof entry.itemId !== "string" || !entry.itemId.trim() ||
        entry.itemId.length > 255) return ""
    if (typeof entry.objectPath !== "string" ||
        !/^\/(?:[A-Za-z0-9_]+(?:\/[A-Za-z0-9_]+)*)?$/.test(entry.objectPath) ||
        entry.objectPath.length > 255) return ""
    if (entry.provider === "native-network") {
        if (entry.itemId !== "network" || entry.objectPath !== "/org/freedesktop/NetworkManager") return ""
        return JSON.stringify(["native-network", entry.itemId])
    }
    if (entry.provider === "native-applet") {
        if (!/^[A-Za-z0-9][A-Za-z0-9_.-]{0,254}$/.test(entry.itemId) || entry.objectPath !== "/") return ""
        return JSON.stringify(["native-applet", entry.itemId])
    }
    if (entry.provider === "native-clipboard") {
        if (entry.itemId !== "clipboard" || entry.objectPath !== "/klipper") return ""
        return JSON.stringify(["native-clipboard", entry.itemId])
    }
    if (entry.provider === "native-bluetooth") {
        if (entry.itemId !== "bluetooth" || entry.objectPath !== "/") return ""
        return JSON.stringify(["native-bluetooth", entry.itemId])
    }
    return JSON.stringify(["sni", entry.itemId, entry.objectPath])
}
function normalize(raw) {
    const result = Object.create(null)
    if (!raw || typeof raw !== "object" || Array.isArray(raw)) return result
    for (const key of Object.keys(raw).slice(0, 512)) {
        if (key.length <= 1600 && (raw[key] === "primary" || raw[key] === "secondary"))
            result[key] = raw[key]
    }
    if (Array.isArray(raw.$order)) result.$order = Array.from(new Set(raw.$order.filter(k => typeof k === "string" && k.length <= 1600))).slice(0, 512)
    return result
}
function uniqueIdentity(entries, entry) {
    const key = identity(entry)
    if (!key || !Array.isArray(entries)) return ""
    return entries.filter(item => identity(item) === key).length === 1 ? key : ""
}
function partition(entries, preferences) {
    const result = {primary: [], secondary: []}
    if (!Array.isArray(entries)) return result
    const saved = normalize(preferences)
    for (const entry of entries) {
        const key = uniqueIdentity(entries, entry)
        // Preservar la fila existente hasta que se ratifique otra política
        // para indicadores nuevos. Una identidad ambigua no se persiste.
        const target = key && saved[key] ? saved[key] :
            entry && (entry.provider === "native-network" || entry.provider === "native-bluetooth" || entry.provider === "native-clipboard" || entry.provider === "native-applet") ? "secondary" : "primary"
        result[target].push(entry)
    }
    const order = saved.$order || []
    for (const zone of ["primary", "secondary"]) {
        const rank = item => { const i = order.indexOf(uniqueIdentity(entries, item)); return i < 0 ? order.length : i }
        result[zone].sort((a,b) => rank(a) - rank(b))
    }
    return result
}
function move(entries, preferences, entry, target, beforeKey) {
    const saved = normalize(preferences)
    if (target !== "primary" && target !== "secondary")
        return {ok: false, preferences: saved}
    if (!Array.isArray(entries) || !entries.includes(entry))
        return {ok: false, preferences: saved}
    const key = uniqueIdentity(entries, entry)
    if (!key || (!Object.prototype.hasOwnProperty.call(saved, key) &&
                 Object.keys(saved).length >= 512))
        return {ok: false, preferences: saved}
    if (beforeKey === key) return {ok: false, preferences: saved}
    const groups = partition(entries, saved)
    const targetKeys = groups[target].map(item => uniqueIdentity(entries, item)).filter(k => k && k !== key)
    if (beforeKey && !targetKeys.includes(beforeKey)) return {ok: false, preferences: saved}
    targetKeys.splice(beforeKey ? targetKeys.indexOf(beforeKey) : targetKeys.length, 0, key)
    const otherKeys = (saved.$order || []).filter(k => k !== key && !targetKeys.includes(k))
    saved.$order = targetKeys.concat(otherKeys).slice(0, 512)
    saved[key] = target
    return {ok: true, preferences: saved}
}
