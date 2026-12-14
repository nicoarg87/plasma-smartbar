// SPDX-License-Identifier: MIT
.pragma library

// Unknown scope or roles fail closed; never fall back to every desktop.
function scope(desktop, activity) {
    if ((typeof desktop !== "string" && typeof desktop !== "number") ||
            !desktop || typeof activity !== "string" || !activity) return null
    return { desktop: String(desktop), activity: activity,
        key: JSON.stringify([String(desktop), activity]) }
}

function list(value) {
    return value !== null && value !== undefined &&
        typeof value !== "string" && Number.isInteger(value.length) && value.length >= 0
}

function inScope(row, current) {
    if (!current || !row || row.window !== true || row.minimizable !== true ||
            row.fullscreen !== false || !list(row.ids) || row.ids.length !== 1 ||
            typeof row.ids[0] !== "string" || !row.ids[0] ||
            !list(row.activities) || !Number.isInteger(row.row) || row.row < 0)
        return false
    const desktopMatches = row.allDesktops === true ||
        (list(row.desktops) && Array.from(row.desktops, String).includes(current.desktop))
    return desktopMatches && (row.activities.length === 0 ||
        Array.from(row.activities, String).includes(current.activity))
}

function matches(row, current, target, restore) {
    return inScope(row, current) && row.row === target.row &&
        row.ids[0] === target.uuid && row.minimized === restore
}

// Snapshot only individual, visible windows; restore only UUIDs remembered
// from the preceding minimize request in the same desktop/activity.
function plan(rows, current, remembered) {
    const restore = remembered.length > 0
    const wanted = new Set(remembered)
    const counts = new Map()
    for (const row of rows) {
        if (row && list(row.ids))
            for (const id of row.ids) counts.set(id, (counts.get(id) || 0) + 1)
    }
    const targets = []
    for (const row of rows) {
        if (!inScope(row, current) || row.minimized !== restore) continue
        const uuid = row.ids[0]
        if (counts.get(uuid) !== 1 || (restore && !wanted.has(uuid))) continue
        targets.push({ row: row.row, uuid: uuid })
    }
    return { restore: restore, targets: targets }
}
