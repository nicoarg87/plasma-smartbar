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
    // Measure the same Controls style in both weights, not an approximation
    // based on only a subset of its font attributes. Reserve the larger value.
    readonly property real unscaledWidth: Math.ceil(Math.max(normalMeasure.implicitWidth, boldMeasure.implicitWidth)) + 2
    implicitWidth: Math.ceil(unscaledWidth * peakScale)
    implicitHeight: Math.ceil(Math.max(normalMeasure.implicitHeight, boldMeasure.implicitHeight) * peakScale)
    Accessible.role: Accessible.Button
    Accessible.name: text
    Accessible.onPressAction: activated()
    QQC2.Label { id: normalMeasure; visible: false; text: label.text; padding: 0; font.bold: false }
    QQC2.Label { id: boldMeasure; visible: false; text: label.text; padding: 0; font.bold: true }
    QQC2.Label {
        id: label
        objectName: "launcherModeGlyph"
        padding: 0
        width: control.unscaledWidth
        x: control.alignLeft ? 0 : control.width - width
        anchors.verticalCenter: parent.verticalCenter
        horizontalAlignment: control.alignLeft ? Text.AlignLeft : Text.AlignRight
        transformOrigin: control.alignLeft ? Item.Left : Item.Right
        elide: Text.ElideNone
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
