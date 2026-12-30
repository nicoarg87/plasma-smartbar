// SPDX-License-Identifier: MIT
// Menú SNI separado de Soledad. Las selecciones se revalidan fuera de Qt.
// Sin llamadas D-Bus directas ni cambios de preferencias.
import QtQuick
import QtQuick.Window
import org.kde.kirigami as Kirigami
import "SniMenuIcons.js" as SniMenuIcons
import "TrayIconLabel.js" as TrayIconLabel
import QtQuick.Controls as QQC2
import org.kde.layershell 1.0 as LayerShell

Window {
    id: menu
    required property var marginFactory
    property var reader: null
    property var appearanceHost: null
    readonly property bool solidBackground: !appearanceHost || appearanceHost.trayMenuColorOverride
    property var sourceEntries: []
    property bool runtimeActive: false
    property real topOffset: 48
    property real centerX: 0
    property string requestedId: ""
    property string itemTitle: ""
    property bool waiting: false
    property bool loading: false
    property bool readFailed: false
    property bool selecting: false
    signal selectionAcknowledged()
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

    function closeMenu(reason) {
        if (requested) console.log("SmartBar SNI: cierre de menú; motivo=" + (reason || "solicitud"))
        // Invalidar primero para impedir que una respuesta tardía reabra el menú.
        requestedId = ""
        waiting = false
        loading = false
        readFailed = false
        rows = []
        wasActive = false
        if (reader) reader.cancel()
    }

    function startWaiting() {
        if (!requested || !waiting || !runtimeActive || !reader ||
            !reader.available || reader.busy) return
        if (!stillRegistered(requestedId)) {
            closeMenu("proveedor-ausente")
            return
        }
        waiting = false
        if (!reader.readMenu(requestedId)) markReadFailure(requestedId)
        else console.log("SmartBar SNI: consulta de menú de solo lectura iniciada")
    }

    function menuArtworkAvailable(id) {
        for (const item of sourceEntries || []) {
            if (String(item.service || "") + String(item.objectPath || "") === id)
                return TrayIconLabel.menuAllowed(item)
        }
        return false
    }

    function openFor(id, title, x) {
        if (selecting || !runtimeActive || !reader || !reader.available || !stillRegistered(id))
            return
        if (!menuArtworkAvailable(id)) {
            console.warn("SmartBar SNI: menú bloqueado temporalmente; icono no disponible")
            return
        }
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

    function markReadFailure(registeredId) {
        if (!runtimeActive || !requested || waiting || requestedId !== registeredId ||
            !stillRegistered(registeredId)) return
        rows = []
        loading = false
        readFailed = true
        console.warn("SmartBar SNI: lectura del menú no disponible; superficie conservada")
    }

    function acceptResult(registeredId, data) {
        if (!runtimeActive || !requested ||
            requestedId !== registeredId || waiting ||
            !stillRegistered(registeredId)) return
        // QVariantList atraviesa el puente Qt como secuencia indexable;
        // no exigir que sea un Array nativo de JavaScript.
        const entries = data && data.entries
        if (!entries || typeof entries !== "object" ||
            !Number.isInteger(entries.length) || entries.length < 0 || entries.length > 60) {
            markReadFailure(registeredId)
            return
        }
        const visibleRows = []
        for (let i = 0; i < entries.length; ++i) {
            const row = entries[i]
            if (!row || typeof row !== "object" || typeof row.visible !== "boolean") {
                markReadFailure(registeredId)
                return
            }
            if (row.visible === true) visibleRows.push(row)
        }
        rows = visibleRows
        readFailed = false
        loading = false
        console.log("SmartBar SNI: menú leído; opciones visibles=" + visibleRows.length)
    }

    function displayLabel(label) {
        // DBusMenu usa "_" para mnemónicos y "__" para un guion bajo literal.
        return String(label || "").replace(/__|_(?=.)/g, function(token) {
            return token === "__" ? "_" : ""
        })
    }

    function eligibleRow(row) {
        return !!row && row.visible === true && row.enabled === true &&
            row.submenu === false && (row.type === "" || row.type === "standard")
    }

    function selectRow(row) {
        if (!runtimeActive || !requested || loading || selecting ||
            !reader || !reader.actionAvailable || reader.busy ||
            !stillRegistered(requestedId) || !eligibleRow(row)) return
        selecting = true
        if (!reader.selectEntry(requestedId, row.id)) {
            selecting = false
            closeMenu()
        }
    }

    onRuntimeActiveChanged: if (!runtimeActive) closeMenu()
    onSourceEntriesChanged: if (requested && (!stillRegistered(requestedId) || !menuArtworkAvailable(requestedId))) closeMenu()
    onActiveChanged: {
        if (active && requested) wasActive = true
        else if (!active && wasActive) closeMenu("foco")
    }
    onClosing: closeMenu("ventana")

    Connections {
        target: menu.reader
        function onBusyChanged() {
            if (!menu.reader.busy) menu.startWaiting()
        }
        function onMenuReady(registeredId, data) {
            menu.acceptResult(registeredId, data)
        }
        function onSelectionFinished(registeredId, acknowledged) {
            if (!menu.selecting) return
            menu.selecting = false
            const current = menu.requestedId === registeredId &&
                menu.runtimeActive && menu.stillRegistered(registeredId)
            if (current) menu.closeMenu()
            if (acknowledged) {
                console.log("SmartBar SNI: selección confirmada por D-Bus")
                if (current) menu.selectionAcknowledged()
            } else {
                console.warn("SmartBar SNI: selección no confirmada; sin reintento")
            }
        }
        function onMenuFailed(registeredId) {
            if (menu.requestedId !== registeredId || menu.waiting) return
            menu.markReadFailure(registeredId)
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
    LayerShell.Window.margins: marginFactory.create(Math.round(Math.max(0, Math.min(Screen.width - width, centerX - width / 2))), Math.max(0, Math.round(topOffset)), 0, 0)

    Item {
        anchors.fill: parent
        clip: true
        focus: true
        IslandPopupSurface {
            anchors.fill: parent
            cornerRadius: 8
            baseColor: menu.solidBackground
                ? (menu.appearanceHost ? menu.appearanceHost.trayMenuColor : "#172331")
                : menu.appearanceHost.displaySoledadColor
            endColor: menu.appearanceHost ? menu.appearanceHost.displaySoledadGradientEnd : baseColor
            thirdColor: menu.appearanceHost ? menu.appearanceHost.displaySoledadGradientThird : baseColor
            gradientColorCount: menu.appearanceHost ? menu.appearanceHost.soledadGradientColorCount : 2
            gradientEnabled: !menu.solidBackground && menu.appearanceHost.soledadGradientEnabled
            gradientDirection: menu.appearanceHost ? menu.appearanceHost.soledadGradientDirection : "topBottom"
            baseOpacity: menu.solidBackground ? 1 : menu.appearanceHost.soledadOpacity
            breathingFactor: menu.visible && gradientEnabled ? menu.appearanceHost.gradientBreathingFactor : 1
            outlineColor: menu.appearanceHost ? menu.appearanceHost.displayOutlineSoColor : "#5d7c90"
            outlineOpacity: menu.appearanceHost ? menu.appearanceHost.outlineConfig.soledad.opacity : 1
            outlineWidth: menu.appearanceHost ? menu.appearanceHost.outlineConfig.soledad.width : 1
            outlineStyle: menu.appearanceHost ? menu.appearanceHost.outlineConfig.soledad.style : "solid"
        }
        Keys.onEscapePressed: menu.closeMenu()
        Column {
            anchors.fill: parent
            anchors.margins: 6
            spacing: 0
            Text {
                width: parent.width
                height: menu.headerHeight
                text: menu.itemTitle + (menu.reader && menu.reader.actionAvailable ? "" : " — solo lectura")
                textFormat: Text.PlainText
                color: "#f0f6fc"
                font.bold: true
                elide: Text.ElideRight
                verticalAlignment: Text.AlignVCenter
            }
            Text {
                visible: menu.loading || menu.selecting || menu.rows.length === 0
                width: parent.width
                height: menu.rowHeight
                text: menu.selecting ? "Procesando selección…" : (menu.loading ? "Cargando menú…" : (menu.readFailed ? "Menú no disponible" : "Sin opciones visibles"))
                textFormat: Text.PlainText
                color: "#d9e8f2"
                verticalAlignment: Text.AlignVCenter
            }
            ListView {
                visible: !menu.loading && !menu.selecting && menu.rows.length > 0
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
                    QQC2.ItemDelegate {
                        id: option
                        anchors.fill: parent
                        visible: modelData.type !== "separator"
                        enabled: menu.reader && menu.reader.actionAvailable &&
                            !menu.reader.busy && !menu.selecting && menu.eligibleRow(modelData)
                        text: menu.displayLabel(modelData.label) + (modelData.submenu ? "  ›" : "")
                        Accessible.name: text
                        onClicked: menu.selectRow(modelData)
                        contentItem: Item {
                            Kirigami.Icon {
                                id: rowIcon
                                anchors.left: parent.left
                                anchors.verticalCenter: parent.verticalCenter
                                width: 20
                                height: 20
                                source: SniMenuIcons.iconName(modelData)
                                fallback: SniMenuIcons.fallbackIconName(modelData)
                                isMask: false
                                visible: source !== "" && valid
                                opacity: option.enabled ? 1 : 0.5
                            }
                            Text {
                                anchors.left: rowIcon.right
                                anchors.leftMargin: 8
                                anchors.right: parent.right
                                anchors.top: parent.top
                                anchors.bottom: parent.bottom
                                text: option.text
                                textFormat: Text.PlainText
                                color: option.enabled ? "#d9e8f2" : "#91a8b8"
                                elide: Text.ElideRight
                                verticalAlignment: Text.AlignVCenter
                            }
                        }
                        background: Rectangle {
                            color: option.enabled && (option.hovered || option.activeFocus)
                                ? "#30485a" : "transparent"
                        }
                    }
                }
            }
        }
    }
}
