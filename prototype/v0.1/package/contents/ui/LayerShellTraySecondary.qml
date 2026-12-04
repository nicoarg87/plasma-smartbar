// SPDX-License-Identifier: MIT
// Superficie secundaria de bandeja, sin acciones remotas ni estado de ubicación.
import QtQuick
import QtQuick.Window
import QtQuick.Controls as QQC2
import org.kde.layershell 1.0 as LayerShell

Window {
    id: panel
    required property var appearanceHost
    property var sourceEntries: []
    property var placementController: null
    property bool menuReadEnabled: false
    signal nativeNetworkRequested()
    signal nativeBluetoothRequested()
    signal menuReadRequested(string registeredId, string title, real centerX)
    property bool runtimeActive: false
    property bool opened: false
    property real topOffset: 48
    property real centerX: 0
    property real liveAnchorX: -1
    readonly property real anchorX: liveAnchorX >= 0 ? liveAnchorX : centerX
    readonly property real leftOffset: Math.max(0, Math.min(Screen.width - width, anchorX - width / 2))
    function toggleAt(x) {
        if (!runtimeActive) return
        if (opened) { opened = false; return }
        centerX = x
        opened = true
    }
    onRuntimeActiveChanged: if (!runtimeActive) opened = false
    onClosing: opened = false
    visible: runtimeActive && opened
    color: "transparent"
    flags: Qt.Window | Qt.FramelessWindowHint
    transientParent: null
    title: "Plasma SmartBar — bandeja secundaria"
    readonly property int columns: Math.max(1, Math.min(5, Math.floor((width - 12) / 44)))
    width: Math.max(1, Math.min(240, Screen.width - 12))
    height: Math.max(1, Math.min(Math.max(1, Screen.height - topOffset - 8),
        12 + Math.max(1, Math.ceil(sourceEntries.length / columns)) * 44))
    LayerShell.Window.anchors: LayerShell.Window.AnchorTop | LayerShell.Window.AnchorLeft
    LayerShell.Window.layer: LayerShell.Window.LayerTop
    LayerShell.Window.exclusionZone: -1
    LayerShell.Window.keyboardInteractivity: LayerShell.Window.KeyboardInteractivityOnDemand
    LayerShell.Window.margins: ({
        left: Math.round(leftOffset),
        top: Math.max(0, Math.round(topOffset)), right: 0, bottom: 0
    })
    Item {
        anchors.fill: parent
        clip: true
        focus: true
        Keys.onEscapePressed: panel.opened = false
        IslandPopupSurface {
            anchors.fill: parent
            cornerRadius: panel.appearanceHost.soledadRadius
            baseColor: panel.appearanceHost.displaySoledadColor
            endColor: panel.appearanceHost.displaySoledadGradientEnd
            thirdColor: panel.appearanceHost.displaySoledadGradientThird
            gradientColorCount: panel.appearanceHost.soledadGradientColorCount
            gradientEnabled: panel.appearanceHost.soledadGradientEnabled
            gradientDirection: panel.appearanceHost.soledadGradientDirection
            baseOpacity: panel.appearanceHost.soledadOpacity
            breathingFactor: gradientEnabled ? panel.appearanceHost.gradientBreathingFactor : 1
            outlineColor: panel.appearanceHost.displayOutlineSoColor
            outlineOpacity: panel.appearanceHost.outlineConfig.soledad.opacity
            outlineWidth: panel.appearanceHost.outlineConfig.soledad.width
            outlineStyle: panel.appearanceHost.outlineConfig.soledad.style
        }
        Text {
            anchors.centerIn: parent
            width: parent.width - 12
            horizontalAlignment: Text.AlignHCenter
            color: "#f0f6fc"
            text: "Sin indicadores secundarios"
            textFormat: Text.PlainText
            elide: Text.ElideRight
            visible: panel.sourceEntries.length === 0
        }
        SystemTrayDrop {
            anchors.fill: parent
            z: 2
            controller: panel.placementController
            zone: "secondary"
        }
        GridView {
            anchors.fill: parent
            anchors.margins: 6
            clip: true
            cellWidth: width / panel.columns
            cellHeight: 44
            model: panel.sourceEntries
            interactive: contentHeight > height
            boundsBehavior: Flickable.StopAtBounds
            QQC2.ScrollBar.vertical: QQC2.ScrollBar {}
            delegate: Item {
                required property var modelData
                width: GridView.view.cellWidth
                height: GridView.view.cellHeight
                IslandButton {
                    id: secondaryItem
                    anchors.centerIn: parent
                    preferredButtonWidth: 40
                    preferredButtonHeight: 34
                    text: modelData.iconSource ? "" : "•"
                    iconSource: String(modelData.iconSource || "")
                    iconFitMode: "fit"
                    useTileColor: true
                    tileColor: panel.appearanceHost.effectiveTrayButtonColor
                    tileOpacity: panel.appearanceHost.effectiveTrayButtonOpacity
                    enabled: modelData.provider === "native-network" || modelData.provider === "native-bluetooth" || panel.menuReadEnabled || (panel.placementController !== null && panel.placementController.operational)
                    focusPolicy: enabled ? Qt.StrongFocus : Qt.NoFocus
                    function requestMenu() {
                        if (!panel.visible || !panel.menuReadEnabled || (modelData.provider === "native-network" || modelData.provider === "native-bluetooth")) return
                        const service = String(modelData.service || "")
                        const path = String(modelData.objectPath || "")
                        if (!service.length || !path.length) return
                        const point = secondaryItem.mapToItem(null, secondaryItem.width / 2, secondaryItem.height / 2)
                        panel.menuReadRequested(service + path, String(modelData.title || modelData.iconName || "Indicador KDE"), panel.leftOffset + point.x)
                    }
                    TapHandler {
                        enabled: modelData.provider === "native-network" || modelData.provider === "native-bluetooth"
                        acceptedButtons: Qt.LeftButton
                        gesturePolicy: TapHandler.DragThreshold
                        onTapped: {
                            if (modelData.provider === "native-bluetooth") panel.nativeBluetoothRequested()
                            else panel.nativeNetworkRequested()
                        }
                    }
                    TapHandler {
                        acceptedButtons: Qt.RightButton
                        onTapped: secondaryItem.requestMenu()
                    }
                    Keys.onPressed: function(event) {
                        if (event.key === Qt.Key_Menu ||
                            (event.key === Qt.Key_F10 && (event.modifiers & Qt.ShiftModifier))) {
                            secondaryItem.requestMenu()
                            event.accepted = true
                        }
                    }
                    SystemTrayDrag {
                        anchors.fill: parent
                        controller: panel.placementController
                        entry: modelData
                        zone: "secondary"
                        imageSource: String(modelData.iconSource || "")
                    }
                    Accessible.name: String(modelData.title || modelData.iconName || "Indicador KDE")
                }
            }
        }
    }
}
