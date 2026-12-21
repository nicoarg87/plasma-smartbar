// SPDX-License-Identifier: MIT
// Passive visual wave. Coordinates belong to the fixed row/viewport, not icons.
import QtQuick
import "TrayIconWave.js" as Wave

HoverHandler {
    id: wave
    property int itemCount: 0
    property real firstX: 0
    property real cellWidth: 40
    property real pitch: 44
    readonly property real center: hovered
        ? Wave.centerAt(point.position.x, firstX, cellWidth, pitch, itemCount)
        : -1
    function scaleFor(index) { return Wave.scaleAt(index, center) }
}
