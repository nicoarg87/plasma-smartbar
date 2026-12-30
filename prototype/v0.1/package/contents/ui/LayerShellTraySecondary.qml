// SPDX-License-Identifier: MIT
// Superficie secundaria de bandeja, sin acciones remotas ni estado de ubicación.
import "TrayIconLabel.js" as TrayIconLabel
import QtQuick
import QtQuick.Window
import "SystemTrayPlacement.js" as Placement
import "TrayScroll.js" as TrayScroll
import QtQuick.Controls as QQC2
import org.kde.layershell 1.0 as LayerShell

Window {
    id: panel
    required property var marginFactory
    required property var appearanceHost
    property var sourceEntries: []
    property var placementController: null
    property bool menuReadEnabled: false
    signal recoveryRequested(string provider)
    signal nativeNetworkRequested()
    signal nativeBluetoothRequested()
    signal nativeClipboardRequested()
    signal nativeAppletRequested(string pluginId)
    signal nativeVolumeRequested()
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
    LayerShell.Window.margins: marginFactory.create(Math.round(leftOffset), Math.max(0, Math.round(topOffset)), 0, 0)
    Item {
        id: surface
        anchors.fill: parent
        clip: true
        readonly property real cellSize: 44
        readonly property bool overflow: panel.sourceEntries.length * cellSize > Math.max(0, width - 12)
        readonly property real arrowWidth: overflow ? Math.min(28, Math.max(0, (width - 12 - cellSize) / 2)) : 0
        readonly property real maxOffset: TrayScroll.limit(panel.sourceEntries.length, cellSize, secondaryList.width)
        property real scrollTarget: 0
        property string edgeToken: ""
        property real edgeX: 0
        readonly property real edgeSpeed: TrayScroll.edgeVelocity(edgeX, secondaryList.width, 28)
        function clampOffset() {
            scrollAnimation.stop()
            secondaryList.contentX = TrayScroll.clamp(secondaryList.contentX, maxOffset)
            scrollTarget = secondaryList.contentX
        }
        function scrollDistance(distance) {
            if (!distance || edgeToken.length) return
            const base = scrollAnimation.running ? scrollTarget : secondaryList.contentX
            scrollAnimation.stop()
            scrollTarget = TrayScroll.clamp(base + distance, maxOffset)
            scrollAnimation.from = secondaryList.contentX
            scrollAnimation.to = scrollTarget
            if (Math.abs(scrollTarget - secondaryList.contentX) > 0.001) scrollAnimation.start()
        }
        function scrollBy(direction) { scrollDistance(direction * cellSize) }
        function trackDrag(px, token) {
            if (edgeToken !== token) {
                scrollAnimation.stop()
                scrollTarget = secondaryList.contentX
            }
            edgeToken = token
            edgeX = px - secondaryList.x
        }
        function stopTracking() { edgeToken = "" }
        onMaxOffsetChanged: Qt.callLater(clampOffset)
        Component.onCompleted: Qt.callLater(clampOffset)
        NumberAnimation {
            id: scrollAnimation
            target: secondaryList
            property: "contentX"
            duration: 180
            easing.type: Easing.OutCubic
        }
        Timer {
            interval: 16
            repeat: true
            running: panel.visible && surface.edgeToken.length > 0 &&
                panel.placementController !== null && panel.placementController.token === surface.edgeToken &&
                surface.edgeSpeed !== 0 && TrayScroll.canScroll(secondaryList.contentX, surface.edgeSpeed, surface.maxOffset)
            onTriggered: {
                if (!panel.placementController.eligible(surface.edgeToken, "secondary")) {
                    surface.stopTracking()
                    return
                }
                secondaryList.contentX = TrayScroll.clamp(secondaryList.contentX + surface.edgeSpeed, surface.maxOffset)
                surface.scrollTarget = secondaryList.contentX
            }
        }
        Connections {
            target: panel.placementController
            function onTokenChanged() {
                if (!panel.placementController || panel.placementController.token !== surface.edgeToken)
                    surface.stopTracking()
            }
        }
        Connections {
            target: panel
            function onVisibleChanged() {
                if (!panel.visible) {
                    surface.stopTracking()
                    scrollAnimation.stop()
                }
            }
        }
        WheelHandler {
            target: null
            acceptedDevices: PointerDevice.Mouse | PointerDevice.TouchPad
            onWheel: function(event) {
                surface.scrollDistance(TrayScroll.wheelDistance(event.pixelDelta.x, event.pixelDelta.y,
                    event.angleDelta.x, event.angleDelta.y, surface.cellSize))
                event.accepted = true
            }
        }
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
            breathingFactor: panel.visible && gradientEnabled ? panel.appearanceHost.gradientBreathingFactor : 1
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
            onDragPosition: function(px, py, token) { surface.trackDrag(px, token) }
            onDragEnded: surface.stopTracking()
            beforeKeyAt: function(px, py) {
                const index = TrayScroll.insertionIndex(Math.max(0, Math.min(secondaryList.width, px - secondaryList.x)), secondaryList.contentX, surface.cellSize, panel.sourceEntries.length)
                for (let i = index; i < panel.sourceEntries.length; ++i) {
                    const key = panel.sourceEntries[i].recoveryOnly ? "" : Placement.identity(panel.sourceEntries[i])
                    if (key && key !== panel.placementController.snapshot.identity) return key
                }
                return ""
            }
        }
        Flickable {
            id: secondaryList
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.top: parent.top
            anchors.bottom: parent.bottom
            anchors.leftMargin: 6 + surface.arrowWidth
            anchors.rightMargin: 6 + surface.arrowWidth
            anchors.topMargin: 6
            anchors.bottomMargin: 6
            clip: true
            contentWidth: indicatorRow.width
            contentHeight: height
            interactive: false // El arrastre pertenece al indicador, no al Flickable.
            boundsBehavior: Flickable.StopAtBounds
            TrayIconWave {
                id: secondaryWave
                parent: secondaryList
                magnificationEnabled: panel.appearanceHost.trayIconMotion !== false
                firstX: -secondaryList.contentX
                itemCount: panel.sourceEntries.length
                cellWidth: surface.cellSize
                pitch: surface.cellSize
            }
            Row {
                id: indicatorRow
                height: secondaryList.height
                layoutDirection: Qt.LeftToRight
                Repeater {
                    model: panel.sourceEntries
                    delegate: Item {
                        required property int index
                        required property var modelData
                        width: surface.cellSize
                        height: secondaryList.height
                        IslandButton {
                            id: secondaryItem
                            anchors.centerIn: parent
                            preferredButtonWidth: 40
                            preferredButtonHeight: Math.min(34, parent.height)
                            text: modelData.recoveryOnly ? modelData.recoveryLabel : (modelData.iconSource ? "" : TrayIconLabel.fallback(modelData))
                            iconSource: String(modelData.iconSource || "")
                            iconFitMode: "fit"
                            iconVisualScale: secondaryWave.scaleFor(index)
                            Behavior on iconVisualScale {
                                enabled: secondaryWave.magnificationEnabled
                                SmoothedAnimation { duration: 450; velocity: -1; reversingMode: SmoothedAnimation.Eased }
                            }
                            useTileColor: true
                            tileColor: panel.appearanceHost.effectiveTrayButtonColor
                            tileOpacity: panel.appearanceHost.effectiveTrayButtonOpacity
                            enabled: modelData.provider === "native-network" || modelData.provider === "native-bluetooth" || modelData.provider === "native-clipboard" || modelData.provider === "native-applet" || Placement.isVolumeNotifier(modelData) || panel.menuReadEnabled || (panel.placementController !== null && panel.placementController.operational) || modelData.recoveryOnly === true
                            focusPolicy: enabled ? Qt.StrongFocus : Qt.NoFocus
                            function requestMenu() {
                                if (modelData.recoveryOnly) return
                                if (!TrayIconLabel.menuAllowed(modelData)) {
                                    console.warn("SmartBar SNI: menú bloqueado temporalmente; icono no disponible")
                                    return
                                }
                                if (!panel.visible || !panel.menuReadEnabled || (modelData.provider === "native-network" || modelData.provider === "native-bluetooth" || modelData.provider === "native-clipboard" || modelData.provider === "native-applet")) return
                                const service = String(modelData.service || "")
                                const path = String(modelData.objectPath || "")
                                if (!service.length || !path.length) return
                                const point = secondaryItem.mapToItem(null, secondaryItem.width / 2, secondaryItem.height / 2)
                                panel.menuReadRequested(service + path, String(modelData.title || modelData.iconName || "Indicador KDE"), panel.leftOffset + point.x)
                            }
                            onClicked: if (modelData.recoveryOnly) panel.recoveryRequested(modelData.provider)
                            TapHandler {
                                enabled: !modelData.recoveryOnly && (modelData.provider === "native-network" || modelData.provider === "native-bluetooth" || modelData.provider === "native-clipboard" || modelData.provider === "native-applet" || Placement.isVolumeNotifier(modelData))
                                acceptedButtons: Qt.LeftButton
                                gesturePolicy: TapHandler.DragThreshold
                                onTapped: {
                                    if (Placement.isVolumeNotifier(modelData)) panel.nativeVolumeRequested()
                                    else if (modelData.provider === "native-applet") panel.nativeAppletRequested(String(modelData.itemId))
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
                                controller: modelData.recoveryOnly ? null : panel.placementController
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
        Repeater {
            model: [-1, 1]
            delegate: QQC2.ToolButton {
                required property int modelData
                readonly property bool leftward: modelData < 0
                x: leftward ? 6 : surface.width - 6 - width
                y: 0
                width: surface.arrowWidth
                height: surface.height
                readonly property bool canScroll: TrayScroll.canScroll(secondaryList.contentX, modelData, surface.maxOffset)
                visible: surface.overflow && width > 0 && canScroll
                enabled: visible
                text: leftward ? "‹" : "›"
                Accessible.name: leftward ? "Desplazar indicadores a la izquierda" : "Desplazar indicadores a la derecha"
                font.pixelSize: 22
                contentItem: Text {
                    text: parent.text
                    font: parent.font
                    color: "#f0f6fc"
                    opacity: parent.enabled ? 1 : 0.35
                    horizontalAlignment: Text.AlignHCenter
                    verticalAlignment: Text.AlignVCenter
                }
                background: Rectangle {
                    radius: Math.min(width, height) / 2
                    color: parent.down ? "#40ffffff" : parent.hovered ? "#20ffffff" : "transparent"
                }
                onClicked: surface.scrollBy(modelData)
            }
        }
    }
}
