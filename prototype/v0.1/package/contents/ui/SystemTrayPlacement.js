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
    if (Array.isArray(raw.$pinned)) result.$pinned = Array.from(new Set(raw.$pinned.filter(k => typeof k === "string" && k.length <= 1600))).slice(0, 512)
    return result
}
function uniqueIdentity(entries, entry) {
    const key = identity(entry)
    if (!key || !Array.isArray(entries)) return ""
    return entries.filter(item => identity(item) === key).length === 1 ? key : ""
}
// Only known audio providers, network and battery default to primary.
// A microphone SNI is promoted only when its provider reports Active/NeedsAttention;
// never infer hardware use from the presence of an icon alone.
function defaultRole(entry) {
    if (!entry) return ""
    const id = String(entry.itemId || "").toLowerCase()
    if (entry.provider === "native-network") return "network"
    if (entry.provider === "native-applet") {
        if (id === "org.kde.plasma.battery") return "battery"
        if (id === "org.kde.plasma.volume") return "volume"
        return ""
    }
    if (entry.provider) return ""
    if (["kmix","org.kde.kmix","org.kde.plasma.volume","plasma-volume-control"].includes(id)) return "volume"
    if (["org.kde.plasma.micindicator","microphone","microphoneindicator","micindicator"].includes(id) &&
        (entry.status === "Active" || entry.status === "NeedsAttention")) return "microphone"
    return ""
}
// Build one transient index per calculation. Duplicate identities remain
// ambiguous (never pinnable); original entry references and stable ties stay intact.
function isVolumeNotifier(entry) {
    return !!entry && !entry.provider && entry.recoveryOnly !== true && defaultRole(entry) === "volume"
}
function partitionIndexed(entries, preferences) {
    const result = {primary: [], secondary: []}
    if (!Array.isArray(entries)) return result
    const saved = normalize(preferences)
    const keys = Array.from(entries, identity)
    const counts = Object.create(null)
    for (const key of keys)
        if (key) counts[key] = (counts[key] || 0) + 1
    const order = saved.$order || []
    const ranks = Object.create(null)
    for (let i = 0; i < order.length; ++i) ranks[order[i]] = i
    const pins = new Set(saved.$pinned || [])
    const hasKmix = entries.some(e => e && !e.provider && defaultRole(e) === "volume")
    for (let i = 0; i < entries.length; ++i) {
        const entry = entries[i]
        const key = counts[keys[i]] === 1 ? keys[i] : ""
        const role = defaultRole(entry)
        const secondaryVolume = role === "volume" && entry.provider === "native-applet" && hasKmix
        const pinned = !!key && pins.has(key)
        // Installed but not enabled in KDE: offer in the pin catalog, do not
        // alter the visible tray except after an explicit SmartBar selection.
        if (entry && entry.catalogOnly === true && entry.provider === "native-applet" &&
                !pinned && !(key && saved[key])) continue
        const observerNotice = entry && entry.recoveryOnly === true && entry.provider === "sni-observer-recovery"
        const target = observerNotice ? "primary" : pinned ? "primary" : key && saved[key] ? saved[key] :
            role && !secondaryVolume ? "primary" : "secondary"
        const rank = ranks[key] === undefined ? order.length : ranks[key]
        result[target].push({entry, pinned, rank, index: i})
    }
    for (const zone of ["primary", "secondary"])
        result[zone].sort((a,b) => a.rank - b.rank || a.index - b.index)
    return result
}
function partition(entries, preferences) {
    const indexed = partitionIndexed(entries, preferences)
    return {primary: indexed.primary.map(row => row.entry),
        secondary: indexed.secondary.map(row => row.entry)}
}
// Both presentation bindings share the same index and sorted references.
function project(entries, preferences) {
    const indexed = partitionIndexed(entries, preferences)
    return {
        placement: {primary: indexed.primary.map(row => row.entry),
                    secondary: indexed.secondary.map(row => row.entry)},
        pinned: indexed.primary.filter(row => row.pinned).map(row => row.entry)
    }
}
function move(entries, preferences, entry, target, beforeKey) {
    const saved = normalize(preferences)
    if (entry && entry.recoveryOnly === true) return {ok: false, preferences: saved}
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
    if (target === "secondary" && saved.$pinned) saved.$pinned = saved.$pinned.filter(k => k !== key)
    return {ok: true, preferences: saved}
}

function isPinned(entries, preferences, entry) {
    const key = uniqueIdentity(entries, entry)
    return !!key && (normalize(preferences).$pinned || []).includes(key)
}
function pinnedEntries(entries, preferences) {
    return partitionIndexed(entries, preferences).primary.filter(row => row.pinned).map(row => row.entry)
}
function setPinned(entries, preferences, entry, pinned) {
    const saved = normalize(preferences)
    if (entry && entry.recoveryOnly === true) return {ok: false, preferences: saved}
    const key = uniqueIdentity(entries, entry)
    if (!key || !entries.includes(entry)) return {ok: false, preferences: saved}
    // Pinning is a visibility overlay, never a write to the placement or order.
    const keys = (saved.$pinned || []).filter(k => k !== key)
    if (pinned) {
        if (keys.length >= 512) return {ok: false, preferences: saved}
        keys.push(key)
    } else if (entry.provider === "native-applet" &&
               entry.itemId === "org.kde.plasma.volume" &&
               entries.some(e => !e.provider && defaultRole(e) === "volume") &&
               saved[key] === "primary") {
        // Correct the explicitly unwanted duplicate access when it is unchecked.
        // Older pin implementation wrote "primary" even for a secondary entry.
        saved[key] = "secondary"
    }
    saved.$pinned = keys
    return {ok: true, preferences: saved}
}
