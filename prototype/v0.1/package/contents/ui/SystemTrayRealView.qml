// Indicadores SNI reales de KDE: presentación experimental de SOLO LECTURA.
// Comparte IslandButton, colores y fila de bandeja; las acciones no están
// habilitadas hasta validar menús remotos, clics y foco bajo Wayland.
import "TrayIconLabel.js" as TrayIconLabel
import "SystemTrayPlacement.js" as Placement
import QtQuick
import QtQuick.Controls as QQC2

Repeater {
    id: realTray
    property var sourceEntries: []
    property var pinnedEntries: []
    property bool expanded: false
    property bool magnificationEnabled: true
    property bool menuReadEnabled: false
    property var placementController: null
    signal recoveryRequested(string provider)
    signal nativeNetworkRequested()
    signal nativeBluetoothRequested()
    signal nativeClipboardRequested()
    signal nativeAppletRequested(string pluginId)
    signal nativeVolumeRequested()
    signal menuReadRequested(string registeredId, string title, real centerX)
    property color trayColor: "#010111"
    property real trayOpacity: 0.9
    property string trayOutlineStyle: "solid"
    property real trayOutlineWidth: 1
    property color trayOutlineColor: "#45647a"
    property real trayOutlineOpacity: 1

    property TrayIconWave trayWave: TrayIconWave {
        parent: realTray.parent
        magnificationEnabled: realTray.magnificationEnabled
        itemCount: realTray.count
        firstX: realTray.count > 0 && realTray.itemAt(0) ? realTray.itemAt(0).x : 0
        pitch: cellWidth + (realTray.parent ? realTray.parent.spacing : 0)
    }

    // Repeater crea los delegates directamente en la Row del componente padre.
    model: expanded ? sourceEntries : pinnedEntries
    delegate: IslandButton {
        id: trayItem
        required property int index
        required property var modelData
        readonly property string itemTitle: String(modelData.title || modelData.iconName || "Indicador KDE")
        readonly property string itemIcon: String(modelData.iconSource || "")
        text: modelData.recoveryOnly ? modelData.recoveryLabel : (itemIcon.length ? "" : TrayIconLabel.fallback(modelData))
        iconSource: itemIcon
        iconFitMode: "fit"
        iconVisualScale: realTray.trayWave.scaleFor(index)
        Behavior on iconVisualScale {
            enabled: realTray.magnificationEnabled
            SmoothedAnimation { duration: 450; velocity: -1; reversingMode: SmoothedAnimation.Eased }
        }
        preferredButtonWidth: 40
        preferredButtonHeight: 34
        useTileColor: true
        tileColor: realTray.trayColor
        tileOpacity: realTray.trayOpacity
        outlineStyle: realTray.trayOutlineStyle
        outlineWidth: realTray.trayOutlineWidth
        outlineColor: realTray.trayOutlineColor
        outlineOpacity: realTray.trayOutlineOpacity
        // Solo el gesto contextual permite leer el menú, nunca ejecutar acciones.
        enabled: trayItem.modelData.provider === "native-network" || trayItem.modelData.provider === "native-bluetooth" || trayItem.modelData.provider === "native-clipboard" || trayItem.modelData.provider === "native-applet" || Placement.isVolumeNotifier(modelData) || realTray.menuReadEnabled || (realTray.placementController !== null && realTray.placementController.operational) || modelData.recoveryOnly === true
        focusPolicy: enabled ? Qt.StrongFocus : Qt.NoFocus
        function requestReadOnlyMenu() {
            if (modelData.recoveryOnly) return
            if (!TrayIconLabel.menuAllowed(modelData)) {
                console.warn("SmartBar SNI: menú bloqueado temporalmente; icono no disponible")
                return
            }
            if (!realTray.menuReadEnabled || (modelData.provider === "native-network" || modelData.provider === "native-bluetooth" || modelData.provider === "native-clipboard" || modelData.provider === "native-applet")) return
            const service = String(modelData.service || "")
            const path = String(modelData.objectPath || "")
            if (!service.length || !path.length) return
            const point = trayItem.mapToItem(null, trayItem.width / 2, trayItem.height / 2)
            realTray.menuReadRequested(service + path, itemTitle, point.x)
        }
        onClicked: if (modelData.recoveryOnly) realTray.recoveryRequested(modelData.provider)
        SystemTrayDrag {
            anchors.fill: parent
            controller: trayItem.modelData.recoveryOnly ? null : realTray.placementController
            entry: trayItem.modelData
            zone: "primary"
            imageSource: trayItem.itemIcon
        }
        TapHandler {
            enabled: !trayItem.modelData.recoveryOnly && (trayItem.modelData.provider === "native-network" || trayItem.modelData.provider === "native-bluetooth" || trayItem.modelData.provider === "native-clipboard" || trayItem.modelData.provider === "native-applet" || Placement.isVolumeNotifier(trayItem.modelData))
            acceptedButtons: Qt.LeftButton
            gesturePolicy: TapHandler.DragThreshold
            onTapped: {
                if (Placement.isVolumeNotifier(trayItem.modelData)) realTray.nativeVolumeRequested()
                else if (trayItem.modelData.provider === "native-applet") realTray.nativeAppletRequested(String(trayItem.modelData.itemId))
                else if (trayItem.modelData.provider === "native-clipboard") realTray.nativeClipboardRequested()
                else if (trayItem.modelData.provider === "native-bluetooth") realTray.nativeBluetoothRequested()
                else realTray.nativeNetworkRequested()
            }
        }
        TapHandler {
            acceptedButtons: Qt.RightButton
            onTapped: trayItem.requestReadOnlyMenu()
        }
        Keys.onPressed: function(event) {
            if (event.key === Qt.Key_Menu ||
                (event.key === Qt.Key_F10 && (event.modifiers & Qt.ShiftModifier))) {
                trayItem.requestReadOnlyMenu()
                event.accepted = true
            }
        }
        Accessible.name: modelData.recoveryOnly ? itemTitle : itemTitle + " (indicador KDE, solo lectura)"
        QQC2.ToolTip.visible: false
    }
}
