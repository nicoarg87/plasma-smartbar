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
    Drag.onDragFinished: function(action) {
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
            if (gesture.dragToken) gesture.Drag.startDrag(Qt.MoveAction)
        }
    }
    Component.onDestruction: {
        if (controller && dragToken && controller.token === dragToken)
            controller.cancel()
    }
}
