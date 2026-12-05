// SPDX-License-Identifier: MIT
.pragma library
// Never match a display name, title, partial string or the system default sink.
function normalizedId(value) {
    return String(value || "").trim().replace(/\.desktop$/, "")
}
// These aliases identify only the standard Brave installation; do not
// conflate Beta/Nightly, Flatpak, or PWA desktop IDs with it.
function nativeBraveId(id) {
    const key = String(id || "").toLowerCase()
    return key === "brave-browser" || key === "brave"
}
function matchesIdentity(s, id, p) {
    const client = s.clientIdentity || {}
    const clientPortal = normalizedId(client.portalAppId)
    const streamPortal = normalizedId(s.portalAppId)
    // A sandbox PID can collide with a host PID; prefer the portal identity.
    if (clientPortal || streamPortal)
        return !!id && (!clientPortal || clientPortal === id) &&
            (!streamPortal || streamPortal === id)
    const clientId = normalizedId(client.appId)
    const streamId = normalizedId(s.appId)
    const ownerId = clientId || streamId
    if (id && ownerId === id) return true
    const pid = Number(client.pid || s.pid)
    if (Number.isSafeInteger(p) && p > 1 &&
        (pid === p || Array.from(s.ancestorPids || []).some(parent => Number(parent) === p)))
        return true
    if (!nativeBraveId(id)) return false
    if (ownerId) return nativeBraveId(ownerId)
    const binary = String(client.binary || s.binary || "")
    const icon = normalizedId(client.iconName || s.iconName)
    return binary === "brave" && nativeBraveId(icon)
}
function matching(streams, appId, pid) {
    const id = normalizedId(appId)
    const p = Number(pid)
    return Array.from(streams || []).filter(s => s && s.key && matchesIdentity(s,id,p))
}
function state(streams, appId, pid) {
    const rows = matching(streams, appId, pid)
    return summarize(rows)
}
function stateForIdentities(streams, identities) {
    const keys = new Set()
    const rows = []
    for (const identity of identities || []) {
        for (const row of matching(streams, identity.appId, identity.pid)) {
            if (keys.has(row.key)) continue
            keys.add(row.key)
            rows.push(row)
        }
    }
    return summarize(rows)
}
function summarize(rows) {
    const adjustable = rows.filter(s => s.writable === true)
    return {
        available: rows.length > 0,
        playing: rows.some(s => s.playing === true),
        muted: rows.length > 0 && rows.every(s => s.muted === true),
        keys: rows.map(s => s.key),
        volumeKeys: adjustable.map(s => s.key),
        volume: adjustable.length ? Math.max(...adjustable.map(s => Number(s.volume)||0)) : 0
    }
}
function sameKeys(a,b) {
    return a.length === b.length && a.every(k => b.indexOf(k) >= 0)
}
