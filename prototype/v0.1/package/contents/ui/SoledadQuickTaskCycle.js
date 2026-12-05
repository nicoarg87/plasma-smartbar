.pragma library
// SPDX-License-Identifier: MIT
// Pure policy: wheel detents, current grouped order and safe window choice.
function wheelStep(remainder, delta) {
    if (!Number.isFinite(delta) || delta === 0) return { steps: 0, remainder: remainder }
    const total = remainder + delta
    const steps = Math.trunc(total / 120)
    return { steps: steps, remainder: total - steps * 120 }
}
function nextGroup(groups, previousUuid, steps) {
    if (!groups.length || !Number.isInteger(steps) || steps === 0) return null
    const previous = groups.findIndex(g => g.ids.indexOf(previousUuid) >= 0)
    const start = previous >= 0 ? previous : steps > 0 ? -1 : 0
    const index = ((start + steps) % groups.length + groups.length) % groups.length
    return groups[index]
}
function chooseWindow(group, windows) {
    if (!group) return null
    const candidates = windows.filter(w => group.ids.indexOf(w.uuid) >= 0)
    const active = candidates.find(w => w.active && !w.minimized)
    if (active) return active
    let best = null
    for (const w of candidates) {
        if (w.minimized || !Number.isFinite(w.stacking) || w.stacking < 0) continue
        if (!best || w.stacking > best.stacking) best = w
    }
    // Stable fallback in the group's current UUID order, including minimized windows.
    return best || group.ids.map(id => candidates.find(w => w.uuid === id)).find(w => w) || null
}
