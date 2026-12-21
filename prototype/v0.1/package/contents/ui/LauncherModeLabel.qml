// SPDX-License-Identifier: MIT
// Reserve the enlarged text width in BOTH modes; only the glyphs animate.
import QtQuick
import QtQuick.Controls as QQC2

Item {
    id: control
    property alias text: label.text
    property bool selected: false
    property bool magnificationEnabled: true
    property bool alignLeft: true
    readonly property real peakScale: 1.18
    readonly property real visualScale: label.scale
    signal activated()
    implicitWidth: Math.ceil(metrics.advanceWidth(text) * peakScale)
    implicitHeight: Math.ceil(label.implicitHeight * peakScale)
    Accessible.role: Accessible.Button
    Accessible.name: text
    Accessible.onPressAction: activated()
    FontMetrics {
        id: metrics
        font.family: label.font.family
        font.pixelSize: label.font.pixelSize
        font.bold: true
    }
    QQC2.Label {
        id: label
        width: control.width / control.peakScale
        x: control.alignLeft ? 0 : control.width - width
        anchors.verticalCenter: parent.verticalCenter
        horizontalAlignment: control.alignLeft ? Text.AlignLeft : Text.AlignRight
        transformOrigin: control.alignLeft ? Item.Left : Item.Right
        elide: Text.ElideRight
        color: control.selected ? "#ffffff" : "#aab8c3"
        font.bold: control.selected
        scale: control.magnificationEnabled && control.selected ? control.peakScale : 1
        Behavior on scale {
            enabled: control.magnificationEnabled
            SmoothedAnimation { duration: 450; velocity: -1; reversingMode: SmoothedAnimation.Eased }
        }
    }
    TapHandler { onTapped: control.activated() }
    HoverHandler { cursorShape: Qt.PointingHandCursor }
}
