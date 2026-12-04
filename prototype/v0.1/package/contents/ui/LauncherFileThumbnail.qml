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
        visible: miniature.status !== Image.Ready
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
    HoverHandler { id: pointer }
    QQC2.Popup {
        id: zoom
        parent: thumb.previewParent
        popupType: QQC2.Popup.Item
        visible: thumb.enabledPreview && pointer.hovered && miniature.status === Image.Ready
        modal: false
        focus: false
        closePolicy: QQC2.Popup.CloseOnPressOutside
        padding: 4
        width: Math.min(264, parent ? parent.width : 264)
        height: Math.min(200, parent ? parent.height : 200)
        x: parent ? Math.max(0, Math.min(parent.width-width, thumb.mapToItem(parent,0,0).x-width-8)) : 0
        y: parent ? Math.max(0, Math.min(parent.height-height, thumb.mapToItem(parent,0,0).y)) : 0
        background: Rectangle { color: "#202a35"; radius: 8; border.color: "#9bbccc" }
        contentItem: Loader {
            active: zoom.visible
            sourceComponent: thumb.gif ? animated : still
        }
        Component {
            id: still
            Image {
                source: thumb.fileUrl
                asynchronous: true
                cache: false
                sourceSize: Qt.size(256,192)
                fillMode: Image.PreserveAspectFit
            }
        }
        Component {
            id: animated
            AnimatedImage {
                source: thumb.fileUrl
                playing: zoom.visible
                cache: false
                sourceSize: Qt.size(256,192)
                fillMode: Image.PreserveAspectFit
            }
        }
        enter: Transition { NumberAnimation { property: "scale"; from: 0.92; to: 1; duration: 100 } }
    }
}
