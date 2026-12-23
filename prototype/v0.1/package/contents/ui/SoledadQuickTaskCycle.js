.pragma library
// SPDX-License-Identifier: MIT
// Pure policy: wheel detents, individual UUID order within the grouped drawer.
function wheelStep(remainder, delta) {
    if (!Number.isFinite(delta) || delta === 0) return { steps: 0, remainder: remainder }
    const total = remainder + delta
    const steps = Math.trunc(total / 120)
    return { steps: steps, remainder: total - steps * 120 }
}
// Groups retain the drawer order; sibling UUIDs use a stable order independent
// of focus/stacking and of KDE's changing WinIdList order. Only individually
// observed rows may be selected. Do not select an ambiguous UUID twice.
function nextWindow(groups, windows, previousUuid, steps) {
    if (!Number.isInteger(steps) || steps === 0) return null
    const byUuid = new Map()
    for (const w of windows) {
        if (!w.uuid || !Number.isInteger(w.row) || w.row < 0) continue
        byUuid.set(w.uuid, byUuid.has(w.uuid) ? null : w)
    }
    const targets = []
    const seen = new Set()
    for (const group of groups) {
        for (const uuid of group.ids.slice().sort()) {
            const w = byUuid.get(uuid)
            if (!w || seen.has(uuid)) continue
            seen.add(uuid)
            targets.push({ uuid: uuid, row: w.row, name: group.name, icon: group.icon })
        }
    }
    if (!targets.length) return null
    const previous = targets.findIndex(w => w.uuid === previousUuid)
    const start = previous >= 0 ? previous : steps > 0 ? -1 : 0
    const index = ((start + steps) % targets.length + targets.length) % targets.length
    return targets[index]
}
