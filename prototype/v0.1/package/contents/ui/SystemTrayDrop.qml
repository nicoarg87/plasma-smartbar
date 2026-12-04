// SPDX-License-Identifier: MIT
import QtQuick
DropArea {
    id: area
    property var controller: null
    property string zone: ""
    property var beforeKeyAt: null
    enabled: controller !== null && controller.operational
    function tokenOf(event) {
        if (!controller || event.formats.indexOf(controller.mimeType) < 0) return ""
        return event.getDataAsString(controller.mimeType)
    }
    onEntered: function(event) {
        event.accepted = controller !== null && controller.eligible(tokenOf(event), zone)
        if (event.accepted) console.log("SmartBar bandeja: destino reconocido; zona=" + zone)
    }
    onDropped: function(event) {
        if (controller && controller.stage(tokenOf(event), zone, beforeKeyAt ? beforeKeyAt(event.x, event.y) : undefined)) {
            event.accept(Qt.MoveAction)
            console.log("SmartBar bandeja: entrega aceptada; zona=" + zone)
        } else event.accepted = false
    }
}
