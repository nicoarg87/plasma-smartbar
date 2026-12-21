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
