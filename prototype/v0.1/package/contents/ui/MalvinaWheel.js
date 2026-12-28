// SPDX-License-Identifier: MIT
// Rueda local de Malvina: una muesca vertical (120 unidades) avanza una opción.
.pragma library
function step(remainder, delta) {
    if (!Number.isFinite(remainder) || Math.abs(remainder) >= 120)
        remainder = 0
    if (!Number.isFinite(delta) || delta === 0)
        return {steps: 0, remainder: remainder}
    // Qt: positivo arriba; avanzar en el orden visual al bajar.
    const total = remainder - delta
    const steps = Math.trunc(total / 120)
    return {steps: steps || 0, remainder: total - steps * 120}
}
// Conserva el orden visible, omite candidatos deshabilitados ya filtrados
// y permite volver del último al primero (y viceversa).
function choice(eligible, current, steps) {
    if (!eligible.length || !Number.isSafeInteger(steps) || steps === 0)
        return undefined
    const count = eligible.length
    let at = eligible.indexOf(current)
    if (at < 0) at = steps > 0 ? -1 : 0
    return eligible[((at + steps % count) % count + count) % count]
}
