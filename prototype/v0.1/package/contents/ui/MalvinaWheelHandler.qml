// SPDX-License-Identifier: MIT
// Entrada local del menú: el mismo receptor posee rueda y botón central.
// No acepta clic izquierdo/derecho ni mueve el target.
import QtQuick
import "MalvinaWheel.js" as Wheel

MouseArea {
    id: localWheel
    acceptedButtons: Qt.MiddleButton
    scrollGestureEnabled: true
    property real remainder: 0
    property string deltaKind: ""
    signal stepped(int steps)
    signal confirmed()
    // Mantener el control del botón central incluso si el puntero se mueve
    // sobre una ficha o el gesto dura más que un clic sintético instantáneo.
    // Los botones izquierdo/derecho siguen fuera de este receptor.
    preventStealing: true
    property bool centralPressed: false
    onPressed: function(mouse) {
        centralPressed = mouse.button === Qt.MiddleButton
        console.log("SmartBar MALVINA rueda central presión:", centralPressed)
    }
    onReleased: function(mouse) {
        const inside = mouse.x >= 0 && mouse.x < width && mouse.y >= 0 && mouse.y < height
        const confirm = centralPressed && mouse.button === Qt.MiddleButton && inside
        centralPressed = false
        console.log("SmartBar MALVINA rueda central liberación:", confirm)
        if (confirm) confirmed()
    }
    // Dos clics rápidos siguen siendo dos pulsaciones independientes.
    onDoubleClicked: function(mouse) { mouse.accepted = false }
    onCanceled: {
        centralPressed = false
        console.log("SmartBar MALVINA rueda central cancelada")
    }
    onEnabledChanged: if (!enabled) {
        remainder = 0; deltaKind = ""; centralPressed = false
    }
    onWheel: function(event) {
        if (event.modifiers !== Qt.NoModifier) {
            event.accepted = false
            return
        }
        const delta = Wheel.verticalDelta(event.angleDelta.y, event.pixelDelta.y)
        if (!delta) {
            event.accepted = false
            return
        }
        if (delta.kind !== deltaKind) {
            remainder = 0
            deltaKind = delta.kind
        }
        // Aceptar también muescas de alta resolución incompletas.
        // Un único receptor evita doble avance o pérdida por propagación.
        event.accepted = true
        const result = Wheel.step(remainder, delta.units)
        remainder = result.remainder
        console.log("SmartBar MALVINA rueda entrada:", delta.kind, delta.units, "pasos:", result.steps)
        if (result.steps) stepped(result.steps)
    }
}
