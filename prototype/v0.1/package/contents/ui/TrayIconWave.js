.pragma library
// SPDX-License-Identifier: MIT
// No wrap and no magnification outside the indicator row.
function centerAt(x, firstX, cellWidth, pitch, count) {
    if (!Number.isFinite(x) || count <= 0 || cellWidth <= 0 || pitch <= 0) return -1
    const local = x - firstX
    if (local < 0 || local > (count - 1) * pitch + cellWidth) return -1
    return Math.max(0, Math.min(count - 1, (local - cellWidth / 2) / pitch))
}
function blend(from, to, t) {
    if (t <= 0.06) return from
    if (t >= 0.94) return to
    const f = (t - 0.06) / 0.88
    return from + (to - from) * f * f * (3 - 2 * f)
}
function scaleAt(index, center) {
    if (center < 0 || index < 0) return 1
    const d = Math.abs(index - center)
    if (d <= 1) return blend(1.20, 1.12, d)
    if (d < 2) return blend(1.12, 1, d - 1)
    return 1
}
