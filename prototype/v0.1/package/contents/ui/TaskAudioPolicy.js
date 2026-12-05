// SPDX-License-Identifier: MIT
.pragma library
// Never match a display name, title, partial string or the system default sink.
function normalizedId(value) {
    return String(value || "").trim().replace(/\.desktop$/, "")
}
function matching(streams, appId, pid) {
    const id = normalizedId(appId)
    const p = Number(pid)
    return Array.from(streams || []).filter(s => s && s.key &&
        ((id.length > 0 && normalizedId(s.appId) === id) ||
         (Number.isSafeInteger(p) && p > 0 && Number(s.pid) === p)))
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
