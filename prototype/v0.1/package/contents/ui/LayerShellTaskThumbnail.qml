// SPDX-License-Identifier: MIT
// Miniatura real, temporal, de UNA ventana KDE bajo la isla Soledad.
// El UUID se obtiene de TasksModel actual; no se persiste ni se reutiliza.
import QtQuick
import QtQuick.Window
import org.kde.layershell 1.0 as LayerShell
import org.kde.taskmanager 0.1 as TaskManager
import org.kde.pipewire as KPipeWire

Window {
    id: preview
    required property var marginFactory
    property var appearanceHost: null
    property bool runtimeActive: false
    property var audioProvider: null
    property var audioState: ({available:false, keys:[], volumeKeys:[], volume:0, muted:false})
    property bool audioMuteEnabled: true
    property bool audioVolumeEnabled: true
    // Preferencia vigente de Soledad: both, preview, chip.
    property string taskCloseMode: "both"
    property bool requested: false
    property string windowUuid: ""
    property string appLabel: ""
    property real leftOffset: 0
    property real topOffset: 52
    // Entrar en la miniatura no activa ni enfoca otra ventana.
    signal cursorEntered()
    signal cursorExited()
    signal selectWindow(string uuid)
    signal closeWindow(string uuid)
    // Estado del puntero sobre TODA la superficie LayerShell, no solo
    // sobre el contenido capturado por PipeWire.
    readonly property bool audioInteractionActive: audioControls.interacting
    readonly property bool cursorInside: visible && (panelHover.hovered || audioInteractionActive)
    onCursorInsideChanged: {
        if (cursorInside) cursorEntered()
        else cursorExited()
    }

    visible: runtimeActive && requested && windowUuid.length > 0
    // Reducción visual del 25 % aprobada: 328×222 → 246×166.
    width: 246
    height: 166 + (audioControls.hasControls ? 38 : 0)
    color: "transparent"
    flags: Qt.Window | Qt.FramelessWindowHint | Qt.WindowDoesNotAcceptFocus
    transientParent: null
    title: "Plasma SmartBar — vista previa de ventana"

    LayerShell.Window.anchors: LayerShell.Window.AnchorTop |
                               LayerShell.Window.AnchorLeft
    LayerShell.Window.layer: LayerShell.Window.LayerTop
    LayerShell.Window.exclusionZone: -1
    LayerShell.Window.keyboardInteractivity:
        LayerShell.Window.KeyboardInteractivityNone
    LayerShell.Window.margins: marginFactory.create(Math.max(0, Math.round(leftOffset)), Math.max(48, Math.round(topOffset)), 0, 0)

    TaskManager.ScreencastingRequest {
        id: request
        uuid: preview.visible ? preview.windowUuid : ""
    }

    Item {
        anchors.fill: parent
        clip: true
        SoledadTaskPreviewSurface {
            id: theme
            anchors.fill: parent
            appearanceHost: preview.appearanceHost
            breathingExposed: preview.visible
        }

        KPipeWire.PipeWireSourceItem {
            anchors.fill: parent
            anchors.margins: 5
            anchors.bottomMargin: audioControls.hasControls ? 43 : 5
            nodeId: preview.visible ? request.nodeId : 0
            visible: preview.visible && request.nodeId > 0
        }
        Text {
            anchors.centerIn: parent
            width: parent.width - 30
            text: "Cargando miniatura…"
            color: theme.textColor
            font.pixelSize: 12
            horizontalAlignment: Text.AlignHCenter
            visible: preview.visible && request.nodeId <= 0
        }
        Text {
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.bottom: parent.bottom
            anchors.margins: 8
            anchors.bottomMargin: audioControls.hasControls ? 46 : 8
            elide: Text.ElideRight
            text: preview.appLabel
            font.pixelSize: 12
            color: theme.textColor
            style: Text.Outline
            styleColor: theme.textOutlineColor
        }
        // Clic izquierdo sobre la captura: activar esta ventana por UUID.
        // Los futuros controles deben ser hijos interactivos por encima de
        // esta área, para que no se confunda volumen con selección.
        MouseArea {
            id: previewPointer
            anchors.fill: parent
            hoverEnabled: true
            acceptedButtons: Qt.LeftButton
            cursorShape: Qt.PointingHandCursor
            onClicked: {
                if (preview.visible && preview.windowUuid.length > 0)
                    preview.selectWindow(preview.windowUuid)
            }
        }
        TaskAudioControls {
            id: audioControls
            anchors.left: parent.left
            anchors.right: parent.right
            anchors.bottom: parent.bottom
            anchors.margins: 4
            accentColor: theme.accentColor
            glowColor: theme.glowColor
            textColor: theme.textColor
            provider: preview.audioProvider
            audioState: preview.audioState
            allowMute: preview.audioMuteEnabled
            allowVolume: preview.audioVolumeEnabled
            z: 3
        }
        // Observe the entire panel, including children with exclusive grabs.
        HoverHandler {
            id: panelHover
            blocking: false
        }
        // Control independiente: no propaga el clic al selector de ventana.
        Rectangle {
            id: closeThumbnailButton
            visible: preview.taskCloseMode !== "chip"
            anchors.top: parent.top
            anchors.right: parent.right
            anchors.margins: 7
            width: 28
            height: 28
            radius: 6
            color: closeThumbnailMouse.containsMouse ? theme.closeHoverFill : theme.closeFill
            border.color: theme.glowColor
            border.width: 1
            z: 2
            Text {
                anchors.centerIn: parent
                text: "×"
                color: theme.textColor
                font.pixelSize: 20
            }
            MouseArea {
                id: closeThumbnailMouse
                anchors.fill: parent
                hoverEnabled: true
                acceptedButtons: Qt.LeftButton
                cursorShape: Qt.PointingHandCursor
                onClicked: {
                    if (preview.visible && preview.windowUuid.length > 0)
                        preview.closeWindow(preview.windowUuid)
                }
            }
        }
    }
    readonly property string audioSummary: "coincidencias=" + audioState.keys.length + "; ajustables=" + audioState.volumeKeys.length
    onAudioSummaryChanged: if (visible) console.log("SmartBar audio: miniatura individual; " + audioSummary)
    onVisibleChanged: {
        if (visible) {
            console.log("SmartBar SO miniatura: solicitud para", appLabel)
            console.log("SmartBar audio: miniatura individual; " + audioSummary)
        }
    }
}
