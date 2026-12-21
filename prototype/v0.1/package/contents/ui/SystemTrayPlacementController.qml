// SPDX-License-Identifier: MIT
// Controlador local de arrastre; nunca ejecuta acciones de un indicador.
import QtQuick
import QtCore as QtCore
import "SystemTrayPlacement.js" as Placement
Item {
    id: controller
    visible: false
    property var entries: []
    property bool operational: false
    readonly property string mimeType: "application/x-plasma-smartbar-tray"
    property var preferences: ({})
    property string token: ""
    property string sourceZone: ""
    property string targetZone: ""
    property string targetBeforeKey: ""
    property var snapshot: null
    property int serial: 0
    QtCore.Settings {
        id: storage
        category: "plasma-smartbar-v01-tray-placement"
        property string locations: "{}"
    }
    Component.onCompleted: {
        try { preferences = Placement.normalize(JSON.parse(storage.locations)) }
        catch (e) { preferences = ({}) }
    }
    onOperationalChanged: if (!operational) cancel()
    function pinLabel(entry) {
        const title = String(entry.title || entry.itemId || "Indicador KDE")
        if (entry.provider === "native-applet" &&
                entry.itemId === "org.kde.plasma.volume")
            return "Volumen de Plasma — acceso en ventana" + (entry.catalogOnly === true ? " (disponible)" : "")
        if (!entry.provider && Placement.defaultRole(entry) === "volume")
            return title + " — indicador de bandeja"
        return title + (entry.catalogOnly === true ? " — disponible para añadir" : "")
    }
    function canPin(entry) {
        return !!Placement.uniqueIdentity(Array.from(entries || []), entry) && !token
    }
    function pinned(entry) {
        return Placement.isPinned(Array.from(entries || []), preferences, entry)
    }
    function setPinned(entry, value) {
        if (token) return
        const all = Array.from(entries || [])
        const key = Placement.uniqueIdentity(all, entry)
        if (!key) return
        const current = all.find(e => Placement.identity(e) === key && e.service === entry.service)
        if (!current) return
        const next = Placement.setPinned(all, preferences, current, value)
        if (!next.ok) return
        storage.locations = JSON.stringify(next.preferences)
        storage.sync()
        preferences = next.preferences
    }
    function currentEntry(all) {
        if (!snapshot) return null
        all = all || Array.from(entries || [])
        const matches = all.filter(e => e && e.service === snapshot.service &&
            e.objectPath === snapshot.objectPath && Placement.identity(e) === snapshot.identity)
        return matches.length === 1 && Placement.uniqueIdentity(all, matches[0]) ? matches[0] : null
    }
    function begin(entry, zone) {
        if (!operational || token || (zone !== "primary" && zone !== "secondary")) return ""
        const all = Array.from(entries || [])
        const key = Placement.identity(entry)
        if (!key) return ""
        const matches = all.filter(e => e && e.service === entry.service &&
            e.objectPath === entry.objectPath && Placement.identity(e) === key)
        if (!key || matches.length !== 1 || !Placement.uniqueIdentity(all, matches[0])) return ""
        const group = Placement.partition(all, preferences)[zone]
        if (!group.includes(matches[0])) return ""
        snapshot = {service: entry.service, objectPath: entry.objectPath, identity: key}
        sourceZone = zone
        targetZone = ""
        token = String(++serial) + "-" + Math.random().toString(36).slice(2)
        return token
    }
    function eligible(value, zone) {
        return operational && token.length > 0 && value === token &&
            (zone === "primary" || zone === "secondary") &&
            currentEntry() !== null
    }
    function stage(value, zone, beforeKey) {
        if (!eligible(value, zone)) return false
        if (zone === sourceZone && beforeKey === undefined) return false
        targetBeforeKey = beforeKey || ""
        targetZone = zone
        return true
    }
    function cancel() {
        token = ""
        sourceZone = ""
        targetZone = ""
        targetBeforeKey = ""
        snapshot = null
    }
    function finish(value, accepted) {
        if (!token || token !== value) return
        const all = Array.from(entries || [])
        const item = currentEntry(all)
        const zone = targetZone
        const allowed = accepted && eligible(value, zone)
        const next = allowed ? Placement.move(all, preferences, item, zone, targetBeforeKey) : null
        cancel()
        if (!next || !next.ok) return
        // Guardar únicamente después de una entrega aceptada por nuestra superficie.
        storage.locations = JSON.stringify(next.preferences)
        storage.sync()
        preferences = next.preferences
        console.log("SmartBar bandeja: ubicación actualizada; zona=" + zone)
    }
}
