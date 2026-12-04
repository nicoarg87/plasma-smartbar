// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls as QQC2
Item {
    id: thumb
    required property string fileName
    required property url fileUrl
    required property bool directory
    required property Item previewParent
    property bool enabledPreview: true
    readonly property bool raster: !directory && String(fileUrl).startsWith("file:///") &&
        /\.(gif|png|jpe?g|webp|bmp)$/i.test(fileName)
    readonly property bool gif: /\.gif$/i.test(fileName)
    width: 64
    height: 48
    Text {
        anchors.centerIn: parent
        text: thumb.directory ? "📁" : "▤"
        color: "white"
        font.pixelSize: 24
        visible: !thumb.enabledPreview || miniature.status !== Image.Ready
    }
    Image {
        id: miniature
        anchors.fill: parent
        source: thumb.raster && thumb.enabledPreview ? thumb.fileUrl : ""
        sourceSize: Qt.size(64, 48)
        fillMode: Image.PreserveAspectFit
        asynchronous: true
        cache: false
    }
    // Capture live coordinates after layout, not during delegate construction.
    property real scrollOffset: 0
    property real rowOffset: 0
    property point previewAnchor: Qt.point(0, 0)
    function updatePreviewAnchor() {
        if (previewParent)
            previewAnchor = mapToItem(previewParent, 0, height / 2)
    }
    function previewPosition(anchorX, anchorY, parentWidth, parentHeight, popupWidth, popupHeight) {
        return {
            x: Math.max(0, Math.min(parentWidth - popupWidth, anchorX - popupWidth - 8)),
            y: Math.max(0, Math.min(parentHeight - popupHeight, anchorY - popupHeight / 2))
        }
    }
    onScrollOffsetChanged: if (pointer.hovered) updatePreviewAnchor()
    onRowOffsetChanged: if (pointer.hovered) updatePreviewAnchor()
    onXChanged: if (pointer.hovered) updatePreviewAnchor()
    onYChanged: if (pointer.hovered) updatePreviewAnchor()
    HoverHandler {
        id: pointer
        onHoveredChanged: if (hovered) thumb.updatePreviewAnchor()
    }
    QQC2.Popup {
        id: zoom
        parent: thumb.previewParent
        popupType: QQC2.Popup.Item
        visible: thumb.enabledPreview && pointer.hovered && miniature.status === Image.Ready
        modal: false
        focus: false
        closePolicy: QQC2.Popup.CloseOnPressOutside
        padding: 3
        width: Math.min(198, parent ? parent.width : 198)
        height: Math.min(150, parent ? parent.height : 150)
        onAboutToShow: thumb.updatePreviewAnchor()
        readonly property var previewPlacement: thumb.previewPosition(thumb.previewAnchor.x,
            thumb.previewAnchor.y, parent ? parent.width : width,
            parent ? parent.height : height, width, height)
        x: previewPlacement.x
        y: previewPlacement.y
        background: Rectangle { color: "#202a35"; radius: 8; border.color: "#9bbccc" }
        contentItem: Loader {
            active: zoom.visible && thumb.enabledPreview
            sourceComponent: thumb.gif ? animated : still
        }
        Component {
            id: still
            Image {
                source: thumb.enabledPreview ? thumb.fileUrl : ""
                asynchronous: true
                cache: false
                sourceSize: Qt.size(192,144)
                fillMode: Image.PreserveAspectFit
            }
        }
        Component {
            id: animated
            AnimatedImage {
                source: thumb.enabledPreview ? thumb.fileUrl : ""
                playing: zoom.visible
                cache: false
                sourceSize: Qt.size(192,144)
                fillMode: Image.PreserveAspectFit
            }
        }
        enter: Transition { NumberAnimation { property: "scale"; from: 0.92; to: 1; duration: 100 } }
    }
}
