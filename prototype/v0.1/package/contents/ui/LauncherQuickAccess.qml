// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls as QQC2

Item {
    id: strip
    property var entries: []
    property bool accepting: false
    property bool dropHighlighted: false
    property color surfaceColor: "#253442"
    property color borderColor: "#7895a6"
    readonly property int cellSize: 26
    readonly property int pitch: cellSize + 2
    readonly property int contentSpan: Math.max(0, entries.length * pitch - 2)
    readonly property int naturalWidth: Math.max(30, contentSpan + 4)
    readonly property bool overflow: contentSpan > Math.max(0, width - 4)
    readonly property int arrowWidth: overflow ? (width >= 62 ? 16 : width >= 44 ? 10 : 8) : 0
    property string removalId: ""
    signal pinRequested(string desktopId)
    signal removeRequested(string desktopId)
    signal launchRequested(var entry)

    function acceptsPoint(point) {
        return visible && accepting && point.x >= 0 && point.x < width &&
            point.y >= 0 && point.y < height
    }
    function acceptDrop(point, desktopId) {
        if (!acceptsPoint(point) || !desktopId) return false
        pinRequested(desktopId)
        return true
    }
    function scrollSteps(steps) {
        if (!overflow || entries.length === 0) return
        view.cancelFlick()
        const start = view.originX
        const end = start + Math.max(0, view.contentWidth - view.width)
        view.contentX = Math.max(start, Math.min(end, view.contentX + steps * pitch))
    }
    function requestRemoval(desktopId) {
        if (removeMenuLoader.active && removeMenuLoader.item && removeMenuLoader.item.opened)
            return
        removalId = desktopId
        if (!removeMenuLoader.active) removeMenuLoader.active = true
        if (removeMenuLoader.item) removeMenuLoader.item.popup()
    }

    Rectangle {
        anchors.fill: parent
        radius: 8
        color: strip.dropHighlighted ? Qt.lighter(strip.surfaceColor, 1.8) :
            Qt.rgba(0.10 + 0.16 * strip.surfaceColor.r,
                    0.10 + 0.16 * strip.surfaceColor.g,
                    0.10 + 0.16 * strip.surfaceColor.b, 0.92)
        border.width: strip.dropHighlighted ? 2 : 1
        border.color: strip.dropHighlighted ? "#ffcf66" : strip.borderColor
    }
    Text {
        anchors.centerIn: parent
        visible: strip.entries.length === 0
        text: "+"
        color: "#ffffff"
        font.pixelSize: 18
        font.bold: true
    }
    HoverHandler { id: emptyHover; enabled: strip.entries.length === 0 }
    QQC2.ToolTip.visible: emptyHover.hovered && strip.accepting
    QQC2.ToolTip.text: "Arrastrá un favorito aquí"
    ListView {
        id: view
        objectName: "quickAccessViewport"
        x: strip.arrowWidth + 2
        y: 2
        width: Math.max(0, strip.width - 4 - 2 * strip.arrowWidth)
        height: Math.max(0, strip.height - 4)
        orientation: ListView.Horizontal
        clip: true
        spacing: 2
        boundsBehavior: Flickable.StopAtBounds
        model: strip.entries
        pixelAligned: true
        delegate: QQC2.Button {
            id: shortcut
            required property var modelData
            width: strip.cellSize
            height: view.height
            padding: 2
            display: QQC2.AbstractButton.IconOnly
            icon.name: modelData.icon || "application-x-executable"
            icon.source: modelData.iconSource || ""
            icon.width: 22
            icon.height: 22
            text: modelData.name
            Accessible.name: modelData.name
            focusPolicy: Qt.ClickFocus
            hoverEnabled: true
            background: Rectangle {
                radius: 5
                color: shortcut.down || shortcut.hovered || shortcut.activeFocus ?
                    Qt.rgba(1, 1, 1, 0.18) : "transparent"
            }
            QQC2.ToolTip.visible: shortcut.hovered
            QQC2.ToolTip.text: shortcut.text
            onClicked: strip.launchRequested(modelData)
            TapHandler {
                acceptedButtons: Qt.RightButton
                onTapped: strip.requestRemoval(shortcut.modelData.desktopId)
            }
        }
    }
    WheelHandler {
        target: null
        acceptedDevices: PointerDevice.Mouse | PointerDevice.TouchPad
        enabled: strip.overflow
        onWheel: function(event) {
            const delta = event.angleDelta.x || event.angleDelta.y ||
                event.pixelDelta.x || event.pixelDelta.y
            if (delta !== 0) {
                strip.scrollSteps(delta > 0 ? -1 : 1)
                event.accepted = true
            }
        }
    }
    component ScrollArrow: QQC2.Button {
        id: arrow
        property int direction: 1
        width: strip.arrowWidth
        height: strip.height
        padding: 0
        visible: strip.overflow
        focusPolicy: Qt.NoFocus
        contentItem: Text {
            text: arrow.direction < 0 ? "‹" : "›"
            color: arrow.enabled ? "#ffffff" : "#85919b"
            font.pixelSize: 19
            horizontalAlignment: Text.AlignHCenter
            verticalAlignment: Text.AlignVCenter
        }
        background: Rectangle {
            color: arrow.hovered && arrow.enabled ? Qt.rgba(1, 1, 1, 0.15) : "transparent"
            radius: 5
        }
        onClicked: strip.scrollSteps(direction * Math.max(1, Math.floor(view.width / strip.pitch)))
    }
    ScrollArrow {
        objectName: "quickAccessPrevious"
        anchors.left: parent.left
        direction: -1
        enabled: !view.atXBeginning
        Accessible.name: "Accesos rápidos anteriores"
    }
    ScrollArrow {
        objectName: "quickAccessNext"
        anchors.right: parent.right
        enabled: !view.atXEnd
        Accessible.name: "Accesos rápidos siguientes"
    }
    Loader {
        id: removeMenuLoader
        active: false
        sourceComponent: QQC2.Menu {
            objectName: "quickAccessRemoveMenu"
            popupType: QQC2.Popup.Item
            parent: strip
            padding: 4
            background: Rectangle {
                radius: 6
                color: "#253442"
                border.color: "#b9c1ce"
            }
            // Qt may close a menu before delivering MenuItem.triggered.
            // Keep the selected desktop ID alive through that dispatch.
            onClosed: Qt.callLater(function() {
                if (removeMenuLoader.item && !removeMenuLoader.item.opened) {
                    removeMenuLoader.active = false
                    strip.removalId = ""
                }
            })
            QQC2.MenuItem {
                id: removeCommand
                text: "Quitar acceso rápido"
                font.pixelSize: 14
                contentItem: Text {
                    text: removeCommand.text
                    font: removeCommand.font
                    color: "white"
                    verticalAlignment: Text.AlignVCenter
                }
                background: Rectangle {
                    radius: 3
                    color: removeCommand.highlighted ? "#455b6d" : "transparent"
                }
                onTriggered: {
                    const id = strip.removalId
                    if (id) strip.removeRequested(id)
                }
            }
        }
    }
}
