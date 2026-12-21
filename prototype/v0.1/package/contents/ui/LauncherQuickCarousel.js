.pragma library
// SPDX-License-Identifier: MIT
// Pure circular indexing: the viewport is transitory; source order never mutates.
function wrap(index, count) {
    if (count <= 0) return -1
    return ((index % count) + count) % count
}
function visibleOffset(index, first, count) {
    if (index < 0 || count <= 0) return -1
    return wrap(index - first, count)
}
function windowRows(entries, first, capacity) {
    const count = entries.length
    const result = []
    for (let slot = 0; slot < Math.min(count, Math.max(0, capacity)); slot++)
        result.push(entries[wrap(first + slot, count)])
    return result
}
function reveal(index, first, count, capacity, direction) {
    if (index < 0 || count <= 0) return 0
    const offset = visibleOffset(index, first, count)
    if (offset < capacity) return wrap(first, count)
    return wrap(index - (direction > 0 ? Math.max(0, capacity - 1) : 0), count)
}

// Continuous visual focus; the inter-cell gap is not a gap in magnification.
// Clamp the outer edges without wrapping the visual wave across the viewport.
function waveCenter(x, cellSize, pitch, count) {
    if (!Number.isFinite(x) || cellSize <= 0 || pitch <= 0 || count <= 0) return -1
    return Math.max(0, Math.min(count - 1, (x - cellSize / 2) / pitch))
}
function blendScale(from, to, fraction) {
    // Tiny stable plateaus at the centres tolerate subpixel pointer rounding.
    if (fraction <= 0.06) return from
    if (fraction >= 0.94) return to
    const t = (fraction - 0.06) / 0.88
    return from + (to - from) * t * t * (3 - 2 * t)
}
function waveScale(index, center) {
    if (center < 0 || index < 0) return 0.55
    const distance = Math.abs(index - center)
    if (distance <= 1) return blendScale(1, 0.825, distance)
    if (distance < 2) return blendScale(0.825, 0.55, distance - 1)
    return 0.55
}
