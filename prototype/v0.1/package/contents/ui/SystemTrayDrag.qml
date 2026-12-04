// SPDX-License-Identifier: MIT
import QtQuick
// A native drag crosses the separate LayerShell surfaces. Only an opaque
// per-drag token is exported, never an SNI identifier or an action request.
Item {
    id: gesture
    property var controller: null
    property var entry: null
    property string zone: ""
    property url imageSource: ""
    property string dragToken: ""
    enabled: controller !== null && controller.operational && entry !== null
    Drag.dragType: Drag.None
    Drag.supportedActions: Qt.MoveAction
    Drag.proposedAction: Qt.MoveAction
    Drag.mimeData: ({"application/x-plasma-smartbar-tray": dragToken})
    Drag.imageSource: gesture.imageSource
    Drag.hotSpot: Qt.point(width / 2, height / 2)
    Drag.onDragStarted: console.log("SmartBar bandeja: arrastre nativo iniciado; origen=" + zone)
    Drag.onDragFinished: function(action) {
        console.log("SmartBar bandeja: arrastre nativo finalizado; aceptado=" + (action === Qt.MoveAction))
        const ctl = controller
        const value = dragToken
        dragToken = ""
        if (ctl && value)
            Qt.callLater(function() { ctl.finish(value, action === Qt.MoveAction) })
    }
    DragHandler {
        target: null
        acceptedButtons: Qt.LeftButton
        onActiveChanged: {
            if (!active || !gesture.enabled || gesture.dragToken) return
            gesture.dragToken = gesture.controller.begin(gesture.entry, gesture.zone)
            if (!gesture.dragToken) {
                console.warn("SmartBar bandeja: arrastre rechazado por identidad o estado")
                return
            }
            // Drag.None evita inicio automático, pero startDrag exige active=true.
            gesture.Drag.active = true
            gesture.Drag.startDrag(Qt.MoveAction)
            // Si Qt rechazó el inicio y no emitió dragFinished, liberar la sesión.
            if (gesture.dragToken) {
                gesture.Drag.active = false
                gesture.controller.cancel()
                gesture.dragToken = ""
                console.warn("SmartBar bandeja: arrastre sin confirmación de Qt")
            }
        }
    }
    Component.onDestruction: {
        if (controller && dragToken && controller.token === dragToken)
            controller.cancel()
    }
}
