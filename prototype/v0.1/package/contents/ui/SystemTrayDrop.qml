// SPDX-License-Identifier: MIT
import QtQuick
DropArea {
    id: area
    property var controller: null
    property string zone: ""
    property var beforeKeyAt: null
    signal dragPosition(real x, real y, string token)
    signal dragEnded()
    enabled: controller !== null && controller.operational
    function tokenOf(event) {
        if (!controller || event.formats.indexOf(controller.mimeType) < 0) return ""
        return event.getDataAsString(controller.mimeType)
    }
    onEntered: function(event) {
        event.accepted = controller !== null && controller.eligible(tokenOf(event), zone)
        if (event.accepted) {
            dragPosition(event.x, event.y, tokenOf(event))
            console.log("SmartBar bandeja: destino reconocido; zona=" + zone)
        }
    }
    onPositionChanged: function(event) {
        if (controller && controller.eligible(tokenOf(event), zone)) dragPosition(event.x, event.y, tokenOf(event))
        else dragEnded()
    }
    onExited: dragEnded()
    onEnabledChanged: if (!enabled) dragEnded()
    function endTracking() { dragEnded() }
    onDropped: function(event) {
        if (controller && controller.stage(tokenOf(event), zone, beforeKeyAt ? beforeKeyAt(event.x, event.y) : undefined)) {
            event.accept(Qt.MoveAction)
            console.log("SmartBar bandeja: entrega aceptada; zona=" + zone)
        } else event.accepted = false
        endTracking()
    }
}
