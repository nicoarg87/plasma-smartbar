// SPDX-License-Identifier: MIT
// Input and transient indication only. Activation stays in the native host.
import QtQuick
import "SoledadQuickTaskCycle.js" as Cycle

Item {
    id: wheel
    required property var host
    property bool pointerInside: false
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
    onPointerInsideChanged: if (!pointerInside) reset()
    Connections {
        target: wheel.host.realTaskModel
        function onCountChanged() { wheel.reset() }
    }
    function handleWheel(delta) {
        if (!operational || !Number.isFinite(delta) || delta === 0) return false
        const step = Cycle.wheelStep(remainder, delta)
        remainder = step.remainder
        if (!step.steps) return true
        console.log("SmartBar SO rueda: pasos=", step.steps)
        const result = host.quickTaskCycle(selectedUuid, step.steps)
        if (!result) {
            console.warn("SmartBar SO rueda: sin destino disponible")
            reset()
            return true
        }
        selectedUuid = result.uuid
        selectedName = result.name
        selectedIcon = result.icon
        return true
    }
    // Temporary icon, centered inside the existing logo. No new hit target,
    // no geometry changes, no write to the wallpaper or theme settings.
    Item {
        anchors.centerIn: parent
        width: Math.min(32, Math.max(1, parent.width - 8))
        height: Math.min(28, Math.max(1, parent.height - 4))
        visible: wheel.operational && wheel.selectedUuid.length > 0
        TaskAppIcon {
            anchors.fill: parent
            anchors.margins: 1
            iconSource: wheel.selectedIcon
            fallbackLabel: wheel.selectedName
        }
        Accessible.name: wheel.selectedName
    }
}
