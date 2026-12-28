// SPDX-License-Identifier: MIT
// Rueda local de Malvina: una muesca vertical (120 unidades) avanza una opción.
.pragma library
// angleDelta tiene prioridad: una muesca de ratón = 120.
// Alternativa para eventos Wayland de sólo píxeles, 15 px por paso.
// No sumar ambas unidades del mismo evento ni mezclar restos.
function verticalDelta(angleY, pixelY) {
    if (Number.isFinite(angleY) && angleY !== 0)
        return {kind: "angle", units: angleY}
    if (Number.isFinite(pixelY) && pixelY !== 0)
        return {kind: "pixel", units: pixelY * 8}
    return undefined
}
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
// Aplana categorías según su orden visual, y fichas habilitadas en
// su orden de visualización. Una sola secuencia circular y bidireccional.
function nextProvider(groups, section, index, steps) {
    if (!Number.isSafeInteger(steps) || steps === 0)
        return undefined
    const candidates = []
    let current = -1, first = 0, after = 0, sectionFound = false
    for (const group of groups) {
        const active = group.section === section
        if (active) {
            sectionFound = true
            first = candidates.length
        }
        for (const row of group.indices) {
            if (active && row === index) current = candidates.length
            candidates.push({section: group.section, index: row})
        }
        if (active) after = candidates.length
    }
    if (!candidates.length) return undefined
    // Sin candidato válido (pestaña vacía o ficha retirada), partir del
    // primer/último habilitado de esa categoría, o de la siguiente/anterior.
    if (current < 0) {
        if (!sectionFound) { first = 0; after = candidates.length }
        current = steps > 0 ? first - 1 : after
    }
    const n = candidates.length
    return candidates[((current + steps % n) % n + n) % n]
}

// Confirmación explícita seguida de un segundo clic independiente. Una
// selección cambiada, vacía o deshabilitada no hereda autorización de abrir.
function middleAction(section, index, selectedKey, confirmedKey) {
    if (section !== 0) return index >= 0 ? "confirm" : "ignore"
    if (!selectedKey) return "ignore"
    return selectedKey === confirmedKey ? "execute" : "arm"
}
