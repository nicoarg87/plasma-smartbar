// SPDX-License-Identifier: MIT
import QtQuick

// Local pointer gesture only. Never start a native drag or expose desktop IDs to
// another application. The original button continues to handle keyboard/right click.
MouseArea {
    id: gesture
    required property string desktopId
    required property Item dropTarget
    signal activate()
    property point startPoint: Qt.point(0, 0)
    property bool dragging: false
    acceptedButtons: Qt.LeftButton
    preventStealing: true
    cursorShape: dragging ? Qt.ClosedHandCursor : Qt.OpenHandCursor

    function targetPoint(mouse) {
        return dropTarget.mapFromItem(gesture, mouse.x, mouse.y)
    }
    function resetDrag() {
        dragging = false
        if (dropTarget) dropTarget.dropHighlighted = false
    }
    onPressed: function(mouse) {
        startPoint = Qt.point(mouse.x, mouse.y)
        resetDrag()
    }
    onPositionChanged: function(mouse) {
        if (!pressed) return
        if (!dragging && Math.max(Math.abs(mouse.x - startPoint.x),
                Math.abs(mouse.y - startPoint.y)) >= Qt.styleHints.startDragDistance)
            dragging = true
        if (dragging)
            dropTarget.dropHighlighted = dropTarget.acceptsPoint(targetPoint(mouse))
    }
    onReleased: function(mouse) {
        if (dragging)
            dropTarget.acceptDrop(targetPoint(mouse), desktopId)
        else if (mouse.x >= 0 && mouse.y >= 0 && mouse.x < width && mouse.y < height)
            activate()
        resetDrag()
    }
    onCanceled: resetDrag()
    onEnabledChanged: if (!enabled) resetDrag()
}
