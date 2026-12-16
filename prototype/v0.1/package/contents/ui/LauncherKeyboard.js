.pragma library
// SPDX-License-Identifier: MIT
// Bounded navigation over the currently visible rows; never launch anything here.
function move(index, count, delta) {
    if (!Number.isInteger(count) || count <= 0 || (delta !== 1 && delta !== -1)) return -1
    if (!Number.isInteger(index) || index < 0 || index >= count)
        return delta === 1 ? 0 : count - 1
    return Math.max(0, Math.min(count - 1, index + delta))
}
function selected(rows, index) {
    return Array.isArray(rows) && Number.isInteger(index) && index >= 0 &&
        index < rows.length ? rows[index] : null
}
