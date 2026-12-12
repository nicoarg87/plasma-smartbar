.pragma library
// SPDX-License-Identifier: MIT
// Presentation-only failure labels; never add to provider inventory or settings.
function project(entries, enabled, networkState, bluetoothState) {
    const result = Array.from(entries || [])
    if (!enabled) return result
    for (const item of [
        ["native-network", "network", "/org/freedesktop/NetworkManager", networkState, "Red", "Redes"],
        ["native-bluetooth", "bluetooth", "/", bluetoothState, "BT", "Bluetooth"]
    ]) {
        if (item[3] !== "detection_error" || result.some(e => e && e.provider === item[0])) continue
        result.push({provider: item[0], itemId: item[1], objectPath: item[2],
            recoveryOnly: true, recoveryLabel: item[4] + "!",
            title: item[5] + ": error de detección. Reintentar consulta",
            iconSource: ""})
    }
    return result
}
function request(provider, enabled, fullscreen, network, bluetooth) {
    if (!enabled || fullscreen) return false
    const target = provider === "native-network" ? network :
        provider === "native-bluetooth" ? bluetooth : null
    return !!target && target.detectionState === "detection_error" &&
        target.requestRecovery() === true
}
