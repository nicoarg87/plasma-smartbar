.pragma library
// SPDX-License-Identifier: MIT
// Persist only desktop IDs, never paths, commands, names or icon data.
function valid(id) {
    return typeof id === "string" && id.length <= 200 &&
        /^[A-Za-z0-9][A-Za-z0-9._+-]*\.desktop$/.test(id)
}
function normalize(ids) {
    if (!Array.isArray(ids)) return []
    const result = []
    for (const id of ids) {
        if (valid(id) && result.indexOf(id) < 0) result.push(id)
        if (result.length >= 512) break
    }
    return result
}
function parse(raw) {
    try { return normalize(JSON.parse(String(raw))) }
    catch (error) { return [] }
}
function rows(ids, catalog) {
    const result = []
    const byId = Object.create(null)
    for (const entry of catalog || [])
        if (entry && valid(entry.desktopId) && !byId[entry.desktopId])
            byId[entry.desktopId] = entry
    for (const id of normalize(ids))
        if (byId[id]) result.push(byId[id])
    return result
}
function change(ids, id, add) {
    const result = normalize(ids)
    if (!valid(id)) return result
    const at = result.indexOf(id)
    if (add && at < 0 && result.length < 512) result.push(id)
    if (!add && at >= 0) result.splice(at, 1)
    return result
}

// Move an existing shortcut relative to another existing shortcut by identity.
// Missing/uninstalled entries keep their order; neither list is recreated from names.
function move(ids, id, targetId, before) {
    const result = normalize(ids)
    if (!valid(id) || !valid(targetId) || id === targetId) return result
    const at = result.indexOf(id)
    if (at < 0 || result.indexOf(targetId) < 0) return result
    result.splice(at, 1)
    result.splice(result.indexOf(targetId) + (before ? 0 : 1), 0, id)
    return result
}
