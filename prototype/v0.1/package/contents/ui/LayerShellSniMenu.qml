// SPDX-License-Identifier: MIT
// Menú SNI real de SOLO LECTURA; separado de la superficie de Soledad.
// No envía eventos, no cambia preferencias ni contrae la bandeja.
import QtQuick
import QtQuick.Window
import QtQuick.Controls as QQC2
import org.kde.layershell 1.0 as LayerShell

Window {
    id: menu
    property var reader: null
    property var sourceEntries: []
    property bool runtimeActive: false
    property real topOffset: 48
    property real centerX: 0
    property string requestedId: ""
    property string itemTitle: ""
    property bool waiting: false
    property bool loading: false
    property bool wasActive: false
    property var rows: []
    readonly property bool requested: requestedId.length > 0
    readonly property int rowHeight: 30
    readonly property int headerHeight: 32

    function stillRegistered(id) {
        if (!id || !sourceEntries) return false
        for (let i = 0; i < sourceEntries.length; ++i) {
            const item = sourceEntries[i]
            if (String(item.service || "") + String(item.objectPath || "") === id)
                return true
        }
        return false
    }

    function closeMenu() {
        // Invalidar primero para impedir que una respuesta tardía reabra el menú.
        requestedId = ""
        waiting = false
        loading = false
        rows = []
        wasActive = false
        if (reader && reader.busy) reader.cancel()
    }

    function startWaiting() {
        if (!requested || !waiting || !runtimeActive || !reader ||
            !reader.available || reader.busy) return
        if (!stillRegistered(requestedId)) {
            closeMenu()
            return
        }
        waiting = false
        if (!reader.readMenu(requestedId)) closeMenu()
        else console.log("SmartBar SNI: consulta de menú de solo lectura iniciada")
    }

    function openFor(id, title, x) {
        if (!runtimeActive || !reader || !reader.available || !stillRegistered(id))
            return
        if (requestedId === id) {
            closeMenu()
            return
        }
        closeMenu()
        centerX = x
        itemTitle = title
        rows = []
        waiting = true
        loading = true
        requestedId = id
        // Si un proceso anterior está cancelándose, la última solicitud
        // espera busyChanged; nunca se solapan dos lecturas.
        startWaiting()
    }

    function acceptResult(registeredId, data) {
        if (!runtimeActive || !requested ||
            requestedId !== registeredId || waiting ||
            !stillRegistered(registeredId)) return
        const visibleRows = []
        for (let i = 0; i < data.entries.length; ++i)
            if (data.entries[i].visible === true) visibleRows.push(data.entries[i])
        rows = visibleRows
        loading = false
        console.log("SmartBar SNI: menú leído; opciones visibles=" + visibleRows.length)
    }

    onRuntimeActiveChanged: if (!runtimeActive) closeMenu()
    onSourceEntriesChanged: if (requested && !stillRegistered(requestedId)) closeMenu()
    onActiveChanged: {
        if (active && requested) wasActive = true
        else if (!active && wasActive) closeMenu()
    }
    onClosing: closeMenu()

    Connections {
        target: menu.reader
        function onBusyChanged() {
            if (!menu.reader.busy) menu.startWaiting()
        }
        function onMenuReady(registeredId, data) {
            menu.acceptResult(registeredId, data)
        }
        function onMenuFailed(registeredId) {
            if (menu.requestedId !== registeredId || menu.waiting) return
            console.warn("SmartBar SNI: lectura del menú no disponible")
            menu.closeMenu()
        }
    }

    visible: runtimeActive && requested
    width: Math.max(1, Math.min(300, Screen.width - 12))
    height: Math.max(1, Math.min(Math.max(1, Screen.height - topOffset - 8),
        headerHeight + Math.max(1, rows.length) * rowHeight + 12))
    color: "transparent"
    flags: Qt.Window | Qt.FramelessWindowHint
    transientParent: null
    title: "Plasma SmartBar — menú de bandeja"
    LayerShell.Window.anchors: LayerShell.Window.AnchorTop |
                               LayerShell.Window.AnchorLeft
    LayerShell.Window.layer: LayerShell.Window.LayerTop
    LayerShell.Window.exclusionZone: -1
    LayerShell.Window.keyboardInteractivity: LayerShell.Window.KeyboardInteractivityOnDemand
    LayerShell.Window.margins: ({
        left: Math.round(Math.max(0, Math.min(Screen.width - width, centerX - width / 2))),
        top: Math.max(0, Math.round(topOffset)), right: 0, bottom: 0
    })

    Rectangle {
        anchors.fill: parent
        radius: 8
        color: "#172331"
        border.color: "#5d7c90"
        clip: true
        focus: true
        Keys.onEscapePressed: menu.closeMenu()
        Column {
            anchors.fill: parent
            anchors.margins: 6
            spacing: 0
            Text {
                width: parent.width
                height: menu.headerHeight
                text: menu.itemTitle + " — solo lectura"
                textFormat: Text.PlainText
                color: "#f0f6fc"
                font.bold: true
                elide: Text.ElideRight
                verticalAlignment: Text.AlignVCenter
            }
            Text {
                visible: menu.loading || menu.rows.length === 0
                width: parent.width
                height: menu.rowHeight
                text: menu.loading ? "Cargando menú…" : "Sin opciones visibles"
                textFormat: Text.PlainText
                color: "#d9e8f2"
                verticalAlignment: Text.AlignVCenter
            }
            ListView {
                visible: !menu.loading && menu.rows.length > 0
                width: parent.width
                height: Math.max(0, parent.height - menu.headerHeight)
                clip: true
                model: menu.rows
                boundsBehavior: Flickable.StopAtBounds
                QQC2.ScrollBar.vertical: QQC2.ScrollBar {}
                delegate: Item {
                    required property var modelData
                    width: ListView.view.width
                    height: menu.rowHeight
                    Rectangle {
                        visible: modelData.type === "separator"
                        anchors.verticalCenter: parent.verticalCenter
                        width: parent.width
                        height: 1
                        color: "#425968"
                    }
                    Text {
                        anchors.fill: parent
                        anchors.leftMargin: 8
                        anchors.rightMargin: 12
                        visible: modelData.type !== "separator"
                        text: String(modelData.label || "") + (modelData.submenu ? "  ›" : "")
                        textFormat: Text.PlainText
                        color: modelData.enabled ? "#d9e8f2" : "#91a8b8"
                        elide: Text.ElideRight
                        verticalAlignment: Text.AlignVCenter
                        Accessible.role: Accessible.StaticText
                        Accessible.name: text
                    }
                }
            }
        }
    }
}
