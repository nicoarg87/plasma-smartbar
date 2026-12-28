// SPDX-License-Identifier: MIT
// Captura sólo la rueda local; no captura clics ni modifica el target.
import QtQuick
import "MalvinaWheel.js" as Wheel

WheelHandler {
    id: localWheel
    target: null
    acceptedDevices: PointerDevice.Mouse
    acceptedModifiers: Qt.NoModifier
    orientation: Qt.Vertical
    blocking: true
    property real remainder: 0
    signal stepped(int steps)
    onActiveChanged: if (!active) remainder = 0
    onEnabledChanged: if (!enabled) remainder = 0
    onWheel: function(event) {
        const result = Wheel.step(remainder, event.angleDelta.y)
        remainder = result.remainder
        if (result.steps) stepped(result.steps)
    }
}
