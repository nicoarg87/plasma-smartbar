// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls as QQC2
import "LauncherQuickCarousel.js" as Carousel

Item {
    id: strip
    property var entries: []
    property bool magnificationEnabled: true
    property bool accepting: false
    property bool reorderEnabled: false
    property bool dropHighlighted: false
    property color surfaceColor: "#253442"
    property color surfaceEndColor: surfaceColor
    property color surfaceThirdColor: surfaceEndColor
    property bool surfaceGradientEnabled: false
    property int surfaceGradientCount: 2
    property string surfaceGradientDirection: "topBottom"
    property real surfaceOpacity: 1
    property color borderColor: "#7895a6"
    readonly property int preferredCellSize: 30
    readonly property int minimumCellSize: 26
    readonly property int contentSpan: Math.max(0, entries.length * (preferredCellSize + 2) - 2)
    readonly property int naturalWidth: Math.max(30, contentSpan + 4)
    readonly property bool overflow: contentSpan > Math.max(0, width - 4)
    readonly property int arrowWidth: overflow ? (width >= 66 ? 12 : width >= 46 ? 10 : 8) : 0
    readonly property int visibleCapacity: Math.max(1, Math.floor((view.width + 2) / (minimumCellSize + 2)))
    readonly property int visibleCount: Math.min(entries.length, visibleCapacity)
    // Spread the remainder over actual slots; no unused full slot at the right.
    readonly property real cellSize: visibleCount > 0 ?
        Math.max(0, (view.width - (visibleCount - 1) * 2) / visibleCount) : preferredCellSize
    readonly property real pitch: cellSize + 2
    property int firstIndex: 0
    readonly property var displayRows: Carousel.windowRows(entries, firstIndex, visibleCapacity)
    property string selectedId: ""
    property bool keyboardEmphasis: false
    readonly property int selectedIndex: entries.findIndex(entry => entry.desktopId === selectedId)
    // The most recent navigation input wins. Only physically adjacent
    // visible slots are neighbours; the keyboard remains visible even if
    // a stationary pointer happens to rest on another shortcut.
    readonly property int keyboardSlot: activeFocus ?
        displayRows.findIndex(entry => entry.desktopId === selectedId) : -1
    // The visual wave tracks the fractional pointer position, including gaps.
    // Click and drag hit testing stays on the original discrete slots.
    readonly property real emphasisCenter: pointer.dragging || contextMenuGesture ? -1 :
        keyboardEmphasis && keyboardSlot >= 0 ? keyboardSlot :
        pointer.hoverCenter >= 0 ? pointer.hoverCenter : keyboardSlot
    readonly property int emphasisSlot: emphasisCenter < 0 ? -1 : Math.round(emphasisCenter)
    property var activeMenu: null
    property bool contextMenuGesture: false
    signal returnFocusRequested()
    signal modeToggleRequested()
    signal pinRequested(string desktopId)
    signal removeRequested(string desktopId)
    signal moveRequested(string desktopId, string targetId, bool before)
    signal launchRequested(var entry)

    function tintColor(color) {
        // A little of the theme's contour color distinguishes this inset from
        // the parent surface without replacing its palette with a black panel.
        const mix = 0.28
        return Qt.rgba(color.r * (1 - mix) + borderColor.r * mix,
                       color.g * (1 - mix) + borderColor.g * mix,
                       color.b * (1 - mix) + borderColor.b * mix, 1)
    }
    function selectIndex(index, direction) {
        const chosen = Carousel.wrap(index, entries.length)
        if (chosen < 0) {
            selectedId = ""
            return
        }
        selectedId = entries[chosen].desktopId
        firstIndex = Carousel.reveal(chosen, firstIndex, entries.length, visibleCapacity, direction || 0)
    }
    function focusQuickAccess() {
        if (!visible || !entries.length) return false
        forceActiveFocus()
        keyboardEmphasis = true
        selectIndex(selectedIndex < 0 ? firstIndex : selectedIndex, 0)
        return true
    }
    // These notifications can arrive during evaluation of the entries or
    // geometry bindings. Read dependent bindings only after Qt has settled
    // them; coalesce repeated catalogue/geometry updates in the same turn.
    function reconcileEntries() {
        if (!entries.length) {
            selectedId = ""
            if (activeFocus) returnFocusRequested()
        } else if (activeFocus) {
            selectIndex(selectedIndex < 0 ? 0 : selectedIndex, 0)
        } else if (selectedIndex < 0) {
            selectedId = ""
        }
    }
    function reconcileCapacity() {
        if (activeFocus && selectedIndex >= 0)
            firstIndex = Carousel.reveal(selectedIndex, firstIndex, entries.length, visibleCapacity, 0)
    }
    onEntriesChanged: {
        // Reset the scalar synchronously so a drag/scroll in the same event
        // observes the updated order. Only dependent selection reads wait.
        firstIndex = 0
        Qt.callLater(reconcileEntries)
    }
    onVisibleChanged: if (!visible) {
        firstIndex = 0
        selectedId = ""
    }
    onVisibleCapacityChanged: Qt.callLater(reconcileCapacity)
    Keys.priority: Keys.BeforeItem
    Keys.onPressed: function(event) {
        if (event.key === Qt.Key_Tab || event.key === Qt.Key_Backtab) {
            event.accepted = true
            if (!event.isAutoRepeat) modeToggleRequested()
            return
        }
        if (event.modifiers !== Qt.NoModifier) return
        if (event.key === Qt.Key_F6) {
            event.accepted = true
            if (!event.isAutoRepeat) returnFocusRequested()
        } else if (event.key === Qt.Key_Left || event.key === Qt.Key_Right) {
            event.accepted = true
            keyboardEmphasis = true
            const delta = event.key === Qt.Key_Left ? -1 : 1
            selectIndex(selectedIndex < 0 ? firstIndex : selectedIndex + delta, delta)
        } else if (event.key === Qt.Key_Return || event.key === Qt.Key_Enter) {
            event.accepted = true
            if (!event.isAutoRepeat && !contextMenuGesture && selectedIndex >= 0)
                launchRequested(entries[selectedIndex])
        }
    }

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
        if (entries.length < 2 || !steps) return
        firstIndex = Carousel.wrap(firstIndex + steps, entries.length)
        if (activeFocus && (selectedIndex < 0 ||
                Carousel.visibleOffset(selectedIndex, firstIndex, entries.length) >= visibleCapacity))
            selectedId = entries[firstIndex].desktopId
    }
    function slotAt(x, y) {
        if (x < 0 || x >= view.width || y < 0 || y >= view.height) return -1
        const slot = Math.floor(x / pitch)
        return slot < displayRows.length && x - slot * pitch < cellSize ? slot : -1
    }
    function entryAt(x, y) {
        const slot = slotAt(x, y)
        return slot >= 0 ? displayRows[slot] : null
    }
    function requestRemoval(desktopId) {
        if (activeMenu || !desktopId) return
        contextMenuGesture = true
        const menu = removeMenuComponent.createObject(strip, {targetId: desktopId})
        if (!menu) {
            contextMenuGesture = false
            return
        }
        activeMenu = menu
        menu.popup()
    }

    IslandPopupSurface {
        objectName: "quickAccessSurface"
        anchors.fill: parent
        cornerRadius: 8
        baseColor: strip.tintColor(strip.surfaceColor)
        endColor: strip.tintColor(strip.surfaceEndColor)
        thirdColor: strip.tintColor(strip.surfaceThirdColor)
        gradientEnabled: strip.surfaceGradientEnabled
        gradientColorCount: strip.surfaceGradientCount
        gradientDirection: strip.surfaceGradientDirection
        baseOpacity: Math.min(1, strip.surfaceOpacity + 0.08)
        outlineWidth: strip.dropHighlighted ? 2 : 1
        outlineColor: strip.dropHighlighted ? "#ffcf66" : strip.borderColor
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
    QQC2.ToolTip.text: "Arrastrá una aplicación aquí"
    ListView {
        id: view
        objectName: "quickAccessViewport"
        x: strip.arrowWidth + 2
        y: 0
        width: Math.max(0, strip.width - 4 - 2 * strip.arrowWidth)
        height: strip.height
        orientation: ListView.Horizontal
        // Only the bounded circular window is instantiated. Allow the selected
        // icon to extend a couple of pixels beyond the strip without resizing it.
        clip: false
        spacing: 2
        interactive: false
        model: strip.displayRows
        pixelAligned: false
        delegate: QQC2.Button {
            id: shortcut
            required property var modelData
            required property int index
            readonly property bool emphasized: strip.emphasisSlot === index
            readonly property bool neighborEmphasized: strip.emphasisSlot >= 0 &&
                Math.abs(strip.emphasisSlot - index) === 1
            width: strip.cellSize
            height: view.height
            padding: 0
            z: emphasized ? 2 : neighborEmphasized ? 1 : 0
            text: modelData.name
            contentItem: Item {
                Item {
                    id: iconVisual
                    objectName: "quickAccessIcon"
                    anchors.centerIn: parent
                    // Preserve the approved 19-to-34 px wave at dense cell widths.
                    // The bounded visual may extend over the adjacent slot, never resize it.
                    width: Math.min(34, view.width + 4)
                    height: width
                    // Keep a single high-resolution icon and scale its actual
                    // rendered content, independently of the Controls style.
                    property real animatedScale: strip.magnificationEnabled ? Carousel.waveScale(shortcut.index, strip.emphasisCenter) : 0.55
                    scale: Math.max(0.55, Math.min(1, animatedScale))
                    Behavior on animatedScale {
                        enabled: strip.magnificationEnabled && strip.visible
                        // Retarget smoothly as the pointer travels, rather than
                        // restarting an ease-out on every mouse move.
                        SmoothedAnimation {
                            duration: 450
                            velocity: -1
                            reversingMode: SmoothedAnimation.Eased
                        }
                    }
                    Image {
                        id: sourceImage
                        objectName: "quickAccessSourceImage"
                        anchors.fill: parent
                        source: shortcut.modelData.iconSource || ""
                        fillMode: Image.PreserveAspectFit
                        sourceSize.width: Math.ceil(iconVisual.width)
                        sourceSize.height: Math.ceil(iconVisual.height)
                        visible: status === Image.Ready
                    }
                    QQC2.Button {
                        anchors.fill: parent
                        visible: sourceImage.status !== Image.Ready
                        padding: 0
                        display: QQC2.AbstractButton.IconOnly
                        icon.name: shortcut.modelData.icon || "application-x-executable"
                        icon.width: Math.floor(iconVisual.width)
                        icon.height: Math.floor(iconVisual.height)
                        icon.color: "transparent"
                        focusPolicy: Qt.NoFocus
                        hoverEnabled: false
                        Accessible.ignored: true
                        background: Item {}
                    }
                }
            }
            Accessible.name: modelData.name
            focusPolicy: Qt.NoFocus
            hoverEnabled: false
            opacity: pointer.dragging && pointer.pressedId === modelData.desktopId ? 0.55 : 1
            background: Rectangle {
                radius: 5
                color: shortcut.emphasized ? Qt.rgba(1, 1, 1, 0.18) : "transparent"
            }
            QQC2.ToolTip.visible: pointer.hoverSlot === index && !pointer.dragging && !strip.contextMenuGesture
            QQC2.ToolTip.text: shortcut.text
            onClicked: if (!strip.contextMenuGesture && !pointer.dragging)
                strip.launchRequested(modelData)
        }
    }
    // A stable viewport-level mouse grab survives rotations/model changes
    // during a drag. Do not launch on drop, cancel or right click.
    MouseArea {
        id: pointer
        objectName: "quickAccessPointer"
        anchors.fill: view
        hoverEnabled: true
        acceptedButtons: Qt.LeftButton | Qt.RightButton
        preventStealing: true
        property string pressedId: ""
        property point pressPoint: Qt.point(0, 0)
        property bool dragging: false
        readonly property int hoverSlot: containsMouse ? strip.slotAt(mouseX, mouseY) : -1
        readonly property real hoverCenter: containsMouse && mouseX >= 0 && mouseX < width &&
            mouseY >= 0 && mouseY < height ?
            Carousel.waveCenter(mouseX, strip.cellSize, strip.pitch, strip.displayRows.length) : -1
        readonly property int dropSlot: dragging ? strip.slotAt(mouseX, mouseY) : -1
        readonly property bool dropBefore: dropSlot >= 0 &&
            mouseX <= dropSlot * strip.pitch + strip.cellSize / 2
        readonly property int dragScrollDirection: !dragging || mouseY < 0 || mouseY >= height ? 0 :
            (mouseX < 0 && mouseX >= -strip.arrowWidth - 2 ? -1 :
             mouseX >= width && mouseX < width + strip.arrowWidth + 2 ? 1 : 0)
        cursorShape: Qt.ArrowCursor
        function reset() {
            dragging = false
            pressedId = ""
        }
        onPressed: function(mouse) {
            reset()
            const entry = strip.entryAt(mouse.x, mouse.y)
            if (!entry || strip.contextMenuGesture) {
                mouse.accepted = false
                return
            }
            pressedId = entry.desktopId
            pressPoint = Qt.point(mouse.x, mouse.y)
            if (mouse.button === Qt.RightButton) strip.contextMenuGesture = true
        }
        onEntered: strip.keyboardEmphasis = false
        onPositionChanged: function(mouse) {
            strip.keyboardEmphasis = false
            if (!pressedId || !(pressedButtons & Qt.LeftButton) || !strip.reorderEnabled) return
            if (!dragging && Math.max(Math.abs(mouse.x - pressPoint.x),
                    Math.abs(mouse.y - pressPoint.y)) >= Qt.styleHints.startDragDistance)
                dragging = true
        }
        onReleased: function(mouse) {
            const target = strip.entryAt(mouse.x, mouse.y)
            const id = pressedId
            const moved = dragging
            const slot = strip.slotAt(mouse.x, mouse.y)
            const before = slot >= 0 && mouse.x <= slot * strip.pitch + strip.cellSize / 2
            reset()
            if (mouse.button === Qt.RightButton) {
                if (target && target.desktopId === id) strip.requestRemoval(id)
                if (!strip.activeMenu) strip.contextMenuGesture = false
                return
            }
            if (mouse.button !== Qt.LeftButton || strip.contextMenuGesture || !id || !target) return
            if (moved) {
                if (strip.reorderEnabled && target.desktopId !== id)
                    strip.moveRequested(id, target.desktopId, before)
            } else if (target.desktopId === id) {
                strip.launchRequested(target)
            }
        }
        onCanceled: {
            reset()
            if (!strip.activeMenu) strip.contextMenuGesture = false
        }
        Timer {
            interval: 350
            repeat: true
            running: pointer.dragging && strip.overflow && pointer.dragScrollDirection !== 0
            onTriggered: strip.scrollSteps(pointer.dragScrollDirection)
        }
    }
    Rectangle {
        visible: pointer.dragging && pointer.dropSlot >= 0 && pointer.dropSlot < strip.displayRows.length &&
            strip.displayRows[pointer.dropSlot].desktopId !== pointer.pressedId
        x: view.x + pointer.dropSlot * strip.pitch +
            (pointer.dropBefore ? 0 : strip.cellSize - 2)
        y: 2
        width: 2
        height: Math.max(0, strip.height - 4)
        color: "#ffcf66"
        radius: 1
    }
    WheelHandler {
        target: null
        acceptedDevices: PointerDevice.Mouse | PointerDevice.TouchPad
        enabled: strip.entries.length > 1
        onWheel: function(event) {
            const delta = event.angleDelta.x || event.angleDelta.y ||
                event.pixelDelta.x || event.pixelDelta.y
            if (delta !== 0) {
                strip.keyboardEmphasis = false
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
        enabled: strip.entries.length > 1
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
        onClicked: strip.scrollSteps(direction)
    }
    ScrollArrow {
        objectName: "quickAccessPrevious"
        anchors.left: parent.left
        direction: -1
        Accessible.name: "Accesos rápidos anteriores"
    }
    ScrollArrow {
        objectName: "quickAccessNext"
        anchors.right: parent.right
        Accessible.name: "Accesos rápidos siguientes"
    }
    Component {
        id: removeMenuComponent
        QQC2.Menu {
            id: removalMenu
            objectName: "quickAccessRemoveMenu"
            required property string targetId
            parent: strip
            popupType: QQC2.Popup.Item
            modal: true
            padding: 4
            implicitWidth: Math.max(180, removeCommand.implicitWidth + leftPadding + rightPadding)
            background: Rectangle {
                radius: 6
                color: "#253442"
                border.color: "#b9c1ce"
                border.width: 1
            }
            onClosed: {
                if (strip.activeMenu === removalMenu) strip.activeMenu = null
                // A dismiss/activation can share a physical pointer dispatch.
                // Do not re-enable launch until that dispatch has completed.
                Qt.callLater(function() {
                    if (!strip.activeMenu) strip.contextMenuGesture = false
                })
                removalMenu.destroy()
            }
            QQC2.MenuItem {
                id: removeCommand
                text: "Quitar acceso"
                font.pixelSize: 14
                leftPadding: 12
                rightPadding: 12
                topPadding: 8
                bottomPadding: 8
                implicitWidth: Math.max(164, implicitContentWidth + leftPadding + rightPadding)
                implicitHeight: Math.max(34, implicitContentHeight + topPadding + bottomPadding)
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
                onTriggered: strip.removeRequested(removalMenu.targetId)
            }
        }
    }
}
