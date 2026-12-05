// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls as QQC2
import QtQuick.Layouts
import "TaskAudioPolicy.js" as AudioPolicy

Rectangle {
    id: control
    property var provider: null
    property var audioState: AudioPolicy.state([], "", 0)
    property bool allowMute: true
    property bool allowVolume: true
    property var dragKeys: []
    property real pendingVolume: 0
    readonly property bool hasControls: provider !== null && audioState.available && (allowMute || (allowVolume && audioState.volumeKeys.length > 0))
    visible: hasControls
    height: 34
    radius: 5
    color: "#263b4a"
    MouseArea { anchors.fill: parent }
    RowLayout {
        anchors.fill: parent
        anchors.margins: 3
        spacing: 4
        QQC2.ToolButton {
            visible: control.allowMute
            Layout.preferredWidth: 28
            icon.name: control.audioState.muted ? "audio-volume-muted" : "audio-volume-high"
            Accessible.name: control.audioState.muted ? "Reactivar audio de la aplicación" : "Silenciar aplicación"
            onClicked: if (control.provider && control.audioState.available)
                control.provider.setMuted(control.audioState.keys, !control.audioState.muted)
        }
        QQC2.Slider {
            id: volume
            visible: control.allowVolume && control.audioState.volumeKeys.length > 0
            Layout.fillWidth: true
            from: 0
            to: 100
            stepSize: 1
            Accessible.name: "Volumen de la aplicación (compartido entre sus ventanas)"
            Binding {
                target: volume
                property: "value"
                value: Math.min(100, control.audioState.volume)
                when: !volume.pressed
                restoreMode: Binding.RestoreNone
            }
            onPressedChanged: {
                if (pressed) {
                    control.dragKeys = control.audioState.volumeKeys.slice()
                    control.pendingVolume = value
                } else {
                    if (control.provider && control.dragKeys.length &&
                        AudioPolicy.sameKeys(control.dragKeys, control.audioState.volumeKeys))
                        control.provider.setVolume(control.dragKeys, Math.round(control.pendingVolume))
                    control.dragKeys = []
                }
            }
            onMoved: {
                if (pressed) control.pendingVolume = value
                else if (control.provider)
                    control.provider.setVolume(control.audioState.volumeKeys, Math.round(value))
            }
        }
        Text {
            visible: volume.visible
            text: Math.round(volume.pressed ? volume.value : control.audioState.volume) + "%"
            color: "white"
            font.pixelSize: 11
            Layout.preferredWidth: 35
        }
    }
}
