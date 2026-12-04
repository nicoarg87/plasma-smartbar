// SPDX-License-Identifier: MIT
// Superficie secundaria de bandeja, sin acciones remotas ni estado de ubicación.
import QtQuick
import QtQuick.Window
import "SystemTrayPlacement.js" as Placement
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
    signal nativeClipboardRequested()
    signal nativeAppletRequested(string pluginId)
    signal menuReadRequested(string registeredId, string title, real centerX)
    property bool runtimeActive: false
    property bool opened: false
    property real topOffset: 48
    property real centerX: 0
    property real liveAnchorX: -1
    readonly property real anchorX: liveAnchorX >= 0 ? liveAnchorX : centerX
    readonly property real leftOffset: Math.max(0, Math.min(Screen.width - width, Math.max(appearanceHost.trayIslandLeft, Math.min(appearanceHost.trayIslandLeft + appearanceHost.trayIslandWidth - width, anchorX - width / 2))))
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
    width: Math.max(1, Math.min(appearanceHost.trayIslandWidth, Screen.width))
    height: Math.max(1, Math.min(appearanceHost.trayIslandHeight, Screen.height - topOffset))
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
            beforeKeyAt: function(px, py) {
                const index = Math.max(0, Math.floor((px - 6 + secondaryList.contentX + 22) / 44))
                for (let i = index; i < panel.sourceEntries.length; ++i) {
                    const key = Placement.identity(panel.sourceEntries[i])
                    if (key && key !== panel.placementController.snapshot.identity) return key
                }
                return ""
            }
        }
        ListView {
            id: secondaryList
            orientation: ListView.Horizontal
            anchors.fill: parent
            anchors.margins: 6
            clip: true
            model: panel.sourceEntries
            interactive: contentWidth > width
            boundsBehavior: Flickable.StopAtBounds
            QQC2.ScrollBar.horizontal: QQC2.ScrollBar {}
            delegate: Item {
                required property var modelData
                width: 44
                height: ListView.view.height
                IslandButton {
                    id: secondaryItem
                    anchors.centerIn: parent
                    preferredButtonWidth: 40
                    preferredButtonHeight: Math.min(34, parent.height)
                    text: modelData.iconSource ? "" : "•"
                    iconSource: String(modelData.iconSource || "")
                    iconFitMode: "fit"
                    useTileColor: true
                    tileColor: panel.appearanceHost.effectiveTrayButtonColor
                    tileOpacity: panel.appearanceHost.effectiveTrayButtonOpacity
                    enabled: modelData.provider === "native-network" || modelData.provider === "native-bluetooth" || modelData.provider === "native-clipboard" || modelData.provider === "native-applet" || panel.menuReadEnabled || (panel.placementController !== null && panel.placementController.operational)
                    focusPolicy: enabled ? Qt.StrongFocus : Qt.NoFocus
                    function requestMenu() {
                        if (!panel.visible || !panel.menuReadEnabled || (modelData.provider === "native-network" || modelData.provider === "native-bluetooth" || modelData.provider === "native-clipboard" || modelData.provider === "native-applet")) return
                        const service = String(modelData.service || "")
                        const path = String(modelData.objectPath || "")
                        if (!service.length || !path.length) return
                        const point = secondaryItem.mapToItem(null, secondaryItem.width / 2, secondaryItem.height / 2)
                        panel.menuReadRequested(service + path, String(modelData.title || modelData.iconName || "Indicador KDE"), panel.leftOffset + point.x)
                    }
                    TapHandler {
                        enabled: modelData.provider === "native-network" || modelData.provider === "native-bluetooth" || modelData.provider === "native-clipboard" || modelData.provider === "native-applet"
                        acceptedButtons: Qt.LeftButton
                        gesturePolicy: TapHandler.DragThreshold
                        onTapped: {
                            if (modelData.provider === "native-applet") panel.nativeAppletRequested(String(modelData.itemId))
                            else if (modelData.provider === "native-clipboard") panel.nativeClipboardRequested()
                else if (modelData.provider === "native-bluetooth") panel.nativeBluetoothRequested()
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
