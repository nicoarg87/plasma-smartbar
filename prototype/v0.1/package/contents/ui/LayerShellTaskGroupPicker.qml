// SPDX-License-Identifier: MIT
// Previsualización agrupada: HORIZONTAL predeterminada, vertical configurable.
// Solo para ensayo nativo. No cambia ni instala panel KDE.
import QtQuick
import QtQuick.Window
import QtQuick.Controls as QQC2
import QtCore as QtCore
import org.kde.layershell 1.0 as LayerShell
import org.kde.taskmanager 0.1 as TaskManager
import org.kde.pipewire as KPipeWire

Window {
    id: chooser
    required property var marginFactory
    property var appearanceHost: null
    property bool runtimeActive: false
    property var audioProvider: null
    property var audioState: ({available:false, keys:[], volumeKeys:[], volume:0, muted:false})
    property bool audioMuteEnabled: true
    property bool audioVolumeEnabled: true
    readonly property int audioFooterHeight: groupAudio.hasControls ? 38 : 0
    readonly property bool audioInteractionActive: groupAudio.interacting
    readonly property bool cursorInside: visible && (panelHover.hovered || audioInteractionActive)
    onCursorInsideChanged: {
        if (cursorInside) cursorEntered()
        else cursorExited()
    }
    // Preferencia vigente de Soledad: both, preview, chip.
    property string taskCloseMode: "both"
    property bool requested: false
    property var taskModel: null
    property var groupUuids: []
    property string appLabel: ""
    property real leftOffset: 0
    property real topOffset: 52
    readonly property bool isVertical: layoutMode === "vertical"
    property string layoutMode: String(layoutSettings.value("orientation", "horizontal"))
    readonly property int cardWidth: 252
    readonly property int cardHeight: 178
    signal selectWindow(string uuid)
    signal closeWindow(string uuid)
    signal cursorEntered()
    signal cursorExited()

    QtCore.Settings {
        id: layoutSettings
        category: "plasma-smartbar-v01-group-previews"
    }
    function chooseLayout(value) {
        if (value !== "horizontal" && value !== "vertical") return
        chooser.layoutMode = value
        layoutSettings.setValue("orientation", value)
        layoutSettings.sync()
    }
    function closePicker() {
        requested = false
        groupUuids = []
    }
    visible: runtimeActive && requested && groupUuids.length > 1
    width: isVertical ? 270 : Math.min(
        Math.max(270, Screen.width - 12),
        Math.max(270, 12 + groupUuids.length * cardWidth))
    height: isVertical
        ? Math.max(1, Math.min(Math.max(200, Screen.height - 70),
                              42 + groupUuids.length * 180 + audioFooterHeight))
        : 222 + audioFooterHeight
    color: "transparent"
    flags: Qt.Window | Qt.FramelessWindowHint
    transientParent: null
    title: "Plasma SmartBar — miniaturas agrupadas"

    LayerShell.Window.anchors: LayerShell.Window.AnchorTop |
                               LayerShell.Window.AnchorLeft
    LayerShell.Window.layer: LayerShell.Window.LayerTop
    LayerShell.Window.exclusionZone: -1
    LayerShell.Window.keyboardInteractivity:
        LayerShell.Window.KeyboardInteractivityOnDemand
    LayerShell.Window.margins: marginFactory.create(Math.max(0, Math.round(leftOffset)), Math.max(48, Math.round(topOffset)), 0, 0)

    readonly property string audioSummary: "coincidencias=" + audioState.keys.length + "; ajustables=" + audioState.volumeKeys.length
    onAudioSummaryChanged: if (visible) console.log("SmartBar audio: miniatura grupo; " + audioSummary)
    onVisibleChanged: if (visible) console.log("SmartBar audio: miniatura grupo; " + audioSummary)
    // Window no es un Item: Keys no puede adjuntarse a esta raíz.
    // Escape solo actúa en la ventana activa; el menú conserva su propio cierre.
    Shortcut {
        sequence: "Escape"
        context: Qt.WindowShortcut
        enabled: chooser.visible && !orientationMenu.visible
        onActivated: chooser.closePicker()
    }

    QQC2.Menu {
        id: orientationMenu
        QQC2.MenuItem {
            text: "Miniaturas horizontales (predeterminado)"
            checkable: true
            checked: !chooser.isVertical
            onTriggered: chooser.chooseLayout("horizontal")
        }
        QQC2.MenuItem {
            text: "Miniaturas verticales"
            checkable: true
            checked: chooser.isVertical
            onTriggered: chooser.chooseLayout("vertical")
        }
    }

    Item {
        anchors.fill: parent
        clip: true
        SoledadTaskPreviewSurface {
            id: theme
            anchors.fill: parent
            appearanceHost: chooser.appearanceHost
            breathingExposed: chooser.visible
        }

        Column {
            anchors.fill: parent
            anchors.margins: 6
            spacing: 0
            Item {
                width: parent.width
                height: 30
                Text {
                    anchors.fill: parent
                    color: theme.textColor
                    font.pixelSize: 13
                    font.bold: true
                    text: chooser.appLabel + " (" + chooser.groupUuids.length + ")"
                    elide: Text.ElideRight
                    verticalAlignment: Text.AlignVCenter
                }
                MouseArea {
                    anchors.fill: parent
                    acceptedButtons: Qt.RightButton
                    onClicked: orientationMenu.popup()
                }
            }
            Flickable {
                id: scrollArea
                width: parent.width
                height: Math.max(1, parent.height - 30 - chooser.audioFooterHeight)
                clip: true
                contentWidth: chooser.isVertical ? width :
                              Math.max(width, chooser.groupUuids.length * chooser.cardWidth)
                contentHeight: chooser.isVertical ?
                               Math.max(height, chooser.groupUuids.length * 180) : height
                boundsBehavior: Flickable.StopAtBounds

                Grid {
                    id: choices
                    width: scrollArea.contentWidth
                    columns: chooser.isVertical ? 1 : Math.max(1, chooser.groupUuids.length)
                    spacing: 2
                    Repeater {
                        model: chooser.visible ? chooser.taskModel : null
                        delegate: Item {
                            id: option
                            required property var model
                            readonly property var ids: model.WinIdList || []
                            readonly property string uuid:
                                ids.length === 1 ? String(ids[0]) : ""
                            readonly property bool belongs:
                                uuid.length > 0 && chooser.groupUuids.indexOf(uuid) >= 0
                            readonly property string windowTitle:
                                String(model.display || model.AppName || chooser.appLabel)
                            width: belongs ? (chooser.isVertical ? choices.width : 250) : 0
                            height: belongs ? chooser.cardHeight : 0
                            visible: belongs

                            TaskManager.ScreencastingRequest {
                                id: capture
                                uuid: chooser.visible && option.belongs ? option.uuid : ""
                            }
                            Rectangle {
                                anchors.fill: parent
                                color: hover.containsMouse ? theme.hoverFill : "transparent"
                                radius: 8
                                border.color: hover.containsMouse ? theme.glowColor : Qt.rgba(theme.outlineColor.r, theme.outlineColor.g, theme.outlineColor.b, theme.outlineOpacity * 0.5)
                                border.width: 1
                                KPipeWire.PipeWireSourceItem {
                                    anchors.top: parent.top
                                    anchors.horizontalCenter: parent.horizontalCenter
                                    anchors.topMargin: 4
                                    width: 246
                                    height: 145
                                    nodeId: option.belongs && chooser.visible ? capture.nodeId : 0
                                    visible: capture.nodeId > 0 && option.belongs
                                }
                                Text {
                                    anchors.centerIn: parent
                                    text: "Cargando miniatura…"
                                    color: theme.textColor
                                    font.pixelSize: 12
                                    visible: option.belongs && capture.nodeId <= 0
                                }
                                Text {
                                    anchors.left: parent.left
                                    anchors.right: parent.right
                                    anchors.bottom: parent.bottom
                                    anchors.margins: 7
                                    color: theme.textColor
                                    font.pixelSize: 12
                                    elide: Text.ElideRight
                                    text: option.windowTitle
                                }
                                MouseArea {
                                    id: hover
                                    anchors.fill: parent
                                    hoverEnabled: true
                                    cursorShape: Qt.PointingHandCursor
                                    onClicked: {
                                        if (option.belongs) chooser.selectWindow(option.uuid)
                                    }
                                }
                                // La X afecta SOLO a esta ventana del grupo.
                                Rectangle {
                                    anchors.top: parent.top
                                    anchors.right: parent.right
                                    anchors.margins: 6
                                    visible: chooser.taskCloseMode !== "chip"
                                    width: 28
                                    height: 28
                                    radius: 6
                                    z: 2
                                    color: closeGroupMouse.containsMouse ? theme.closeHoverFill : theme.closeFill
                                    border.color: theme.glowColor
                                    Text {
                                        anchors.centerIn: parent
                                        text: "×"
                                        color: theme.textColor
                                        font.pixelSize: 20
                                    }
                                    MouseArea {
                                        id: closeGroupMouse
                                        anchors.fill: parent
                                        hoverEnabled: true
                                        acceptedButtons: Qt.LeftButton
                                        cursorShape: Qt.PointingHandCursor
                                        onClicked: {
                                            if (option.belongs && option.uuid.length > 0)
                                                chooser.closeWindow(option.uuid)
                                        }
                                    }
                                }
                            }
                        }
                    }
                }
            }
            TaskAudioControls {
                id: groupAudio
                width: parent.width
                accentColor: theme.accentColor
                glowColor: theme.glowColor
                textColor: theme.textColor
                provider: chooser.audioProvider
                audioState: chooser.audioState
                allowMute: chooser.audioMuteEnabled
                allowVolume: chooser.audioVolumeEnabled
            }
        }
        HoverHandler {
            id: panelHover
            blocking: false
        }
    }
}
