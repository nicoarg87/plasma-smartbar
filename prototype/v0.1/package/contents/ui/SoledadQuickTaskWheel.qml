// SPDX-License-Identifier: MIT
// Input and transient indication only. Activation stays in the native host.
import QtQuick
import "SoledadQuickTaskCycle.js" as Cycle

Item {
    id: wheel
    required property var host
    required property var targetButton
    property string selectedUuid: ""
    property string selectedName: ""
    property var selectedIcon: ""
    property real remainder: 0
    readonly property bool operational: host.realTaskActivationEnabled &&
        host.usingRealTasks && !host.realTrackedFullscreen &&
        host.quickTaskCycle !== null && host.soWindowCount > 0
    function reset() {
        selectedUuid = ""
        selectedName = ""
        selectedIcon = ""
        remainder = 0
    }
    onOperationalChanged: if (!operational) reset()
    Connections {
        target: wheel.targetButton
        function onHoveredChanged() { if (!wheel.targetButton.hovered) wheel.reset() }
    }
    Connections {
        target: wheel.host.realTaskModel
        function onCountChanged() { wheel.reset() }
    }
    WheelHandler {
        target: null
        enabled: wheel.operational
        acceptedDevices: PointerDevice.Mouse
        onWheel: function(event) {
            if (wheel.targetButton.down || !wheel.targetButton.hovered ||
                    wheel.host.installedLauncherPopupVisible || event.angleDelta.y === 0) {
                event.accepted = false
                return
            }
            const step = Cycle.wheelStep(wheel.remainder, event.angleDelta.y)
            wheel.remainder = step.remainder
            event.accepted = true
            if (!step.steps) return
            const result = wheel.host.quickTaskCycle(wheel.selectedUuid, step.steps)
            if (!result) { wheel.reset(); return }
            wheel.selectedUuid = result.uuid
            wheel.selectedName = result.name
            wheel.selectedIcon = result.icon
        }
    }
    // Temporary icon, centered inside the existing logo. No new hit target,
    // no geometry changes, no write to the wallpaper or theme settings.
    Rectangle {
        anchors.centerIn: parent
        width: Math.min(32, Math.max(1, parent.width - 8))
        height: Math.min(28, Math.max(1, parent.height - 4))
        radius: Math.min(6, height / 2)
        visible: wheel.operational && wheel.targetButton.hovered && wheel.selectedUuid.length > 0
        color: Qt.rgba(wheel.host.displaySoledadColor.r, wheel.host.displaySoledadColor.g,
                       wheel.host.displaySoledadColor.b, 0.94)
        border.color: wheel.host.displaySoActivityGlowColor
        border.width: 1
        TaskAppIcon {
            anchors.fill: parent
            anchors.margins: 1
            iconSource: wheel.selectedIcon
            fallbackLabel: wheel.selectedName
        }
        Accessible.name: wheel.selectedName
    }
}
