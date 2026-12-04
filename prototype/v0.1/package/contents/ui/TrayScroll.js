.pragma library
// SPDX-License-Identifier: MIT
function limit(count, cell, viewport) {
    return Math.max(0, count * cell - Math.max(0, viewport))
}
function clamp(offset, maximum) {
    return Math.max(0, Math.min(maximum, offset))
}
function step(offset, direction, cell, maximum) {
    return clamp(offset + (direction < 0 ? -cell : cell), maximum)
}
function insertionIndex(x, offset, cell, count) {
    return Math.max(0, Math.min(count, Math.floor((x + offset + cell / 2) / cell)))
}

// No mostrar controles sin contenido restante en su dirección.
function canScroll(offset, direction, maximum) {
    const position = clamp(offset, maximum)
    return direction < 0 ? position > 0.001 : position < maximum - 0.001
}

function wheelDistance(pixelX, pixelY, angleX, angleY, cell) {
    const pixel = pixelX || pixelY
    return pixel ? -pixel : -(angleX || angleY) * cell / 120
}
// Distance per frame, ramped toward the edge and limited to the viewport.
function edgeVelocity(x, viewport, edge) {
    if (viewport <= 0 || edge <= 0) return 0
    const zone = Math.min(edge, viewport / 2)
    if (x < zone) return -Math.min(7, 1 + 6 * (zone - x) / zone)
    if (x > viewport - zone) return Math.min(7, 1 + 6 * (x - viewport + zone) / zone)
    return 0
}
