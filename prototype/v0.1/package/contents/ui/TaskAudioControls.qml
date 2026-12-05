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
    property var pendingKeys: []
    property real pendingVolume: 0
    property bool awaitingVolume: false
    property bool unsentVolume: false
    readonly property bool interacting: volume.pressed || muteButton.pressed
    readonly property bool hasControls: provider !== null && audioState.available && (allowMute || (allowVolume && audioState.volumeKeys.length > 0))
    visible: hasControls
    height: 34
    radius: 5
    color: "#263b4a"

    function clearPending() {
        sendTimer.stop()
        reconcileTimer.stop()
        awaitingVolume = false
        unsentVolume = false
        pendingKeys = []
    }
    function sendPending() {
        if (!unsentVolume) return
        if (!visible || !provider ||
                !AudioPolicy.sameKeys(pendingKeys, audioState.volumeKeys)) {
            clearPending()
            return
        }
        unsentVolume = false
        provider.setVolume(pendingKeys, Math.round(pendingVolume))
        reconcileTimer.restart()
    }
    function queueVolume(nextValue, keys) {
        if (!provider || !keys.length ||
                !AudioPolicy.sameKeys(keys, audioState.volumeKeys)) return
        pendingKeys = keys.slice()
        pendingVolume = Math.round(nextValue)
        awaitingVolume = true
        unsentVolume = true
        // Update while dragging; coalesce rapid pointer events.
        if (!sendTimer.running) sendTimer.start()
    }
    onAudioStateChanged: {
        if (!awaitingVolume) return
        if (!AudioPolicy.sameKeys(pendingKeys, audioState.volumeKeys)) clearPending()
        else if (!volume.pressed && !unsentVolume &&
                 Math.round(audioState.volume) === pendingVolume) clearPending()
    }
    onVisibleChanged: if (!visible) clearPending()
    Timer {
        id: sendTimer
        interval: 100
        repeat: false
        onTriggered: control.sendPending()
    }
    Timer {
        id: reconcileTimer
        interval: 1500
        repeat: false
        onTriggered: {
            if (volume.pressed || control.unsentVolume) restart()
            else control.clearPending()
        }
    }
    MouseArea { anchors.fill: parent }
    RowLayout {
        anchors.fill: parent
        anchors.margins: 3
        spacing: 4
        QQC2.ToolButton {
            id: muteButton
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
            live: true
            // Qt emits moved() for wheel input too; reuse the validated volume path.
            wheelEnabled: true
            Accessible.name: "Volumen de la aplicación (compartido entre sus ventanas)"
            Binding {
                target: volume
                property: "value"
                value: control.awaitingVolume ? control.pendingVolume : Math.min(100, control.audioState.volume)
                when: !volume.pressed
                restoreMode: Binding.RestoreNone
            }
            onPressedChanged: {
                if (pressed) {
                    control.dragKeys = control.audioState.volumeKeys.slice()
                } else {
                    // Send the final position, not a stale value from the server.
                    sendTimer.stop()
                    control.sendPending()
                    control.dragKeys = []
                }
            }
            onMoved: control.queueVolume(value, pressed ? control.dragKeys : control.audioState.volumeKeys)
        }
        Text {
            visible: volume.visible
            text: Math.round(volume.pressed ? volume.value : control.awaitingVolume ? control.pendingVolume : control.audioState.volume) + "%"
            color: "white"
            font.pixelSize: 11
            Layout.preferredWidth: 35
        }
    }
}
