.pragma library
// SPDX-License-Identifier: MIT
// Presentation-only failure labels; never add to provider inventory or settings.
function project(entries, enabled, networkState, bluetoothState, sniState, volumeState) {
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
    // Preserve the existing local applet placement identity, not KMix's.
    if (volumeState === "detection_error" && !result.some(e => e &&
            e.provider === "native-applet" && e.itemId === "org.kde.plasma.volume"))
        result.push({provider: "native-applet", itemId: "org.kde.plasma.volume", objectPath: "/",
            recoveryOnly: true, recoveryLabel: "Vol!",
            title: "Acceso de volumen Plasma: error. Revalidar acceso",
            iconSource: ""})
    // The observer is not an individual SNI item and has no persistent key.
    if (sniState === "detection_error")
        result.push({provider: "sni-observer-recovery", recoveryOnly: true,
            recoveryLabel: "SNI!", title: "Bandeja SNI: error de consulta. Reintentar",
            iconSource: ""})
    return result
}
function request(provider, enabled, fullscreen, network, bluetooth, sni, applets) {
    if (!enabled || fullscreen) return false
    // Only the local volume access has this recovery route; never open an applet here.
    if (provider === "native-applet")
        return !!applets && applets.volumeDetectionState === "detection_error" &&
            applets.requestVolumeRecovery() === true
    const target = provider === "native-network" ? network :
        provider === "native-bluetooth" ? bluetooth :
        provider === "sni-observer-recovery" ? sni : null
    return !!target && target.detectionState === "detection_error" &&
        target.requestRecovery() === true
}
