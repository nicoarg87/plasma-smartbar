// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls as QQC2

Item {
    id: actions
    required property var entry
    required property var store
    property color surfaceColor: "#253442"
    readonly property string desktopId: entry && typeof entry === "object" ?
        String(entry.desktopId || "") : ""
    enabled: store.writable && desktopId.length > 0

    // The delegate owns no Menu/MenuItem until an eligible right click.
    property var activeMenu: null
    TapHandler {
        acceptedButtons: Qt.RightButton
        gesturePolicy: TapHandler.DragThreshold
        onTapped: {
            if (!actions.enabled || actions.activeMenu)
                return
            const menu = menuComponent.createObject(actions, {targetId: actions.desktopId})
            if (!menu)
                return
            actions.activeMenu = menu
            menu.popup()
        }
    }
    Component {
        id: menuComponent
        QQC2.Menu {
            id: favoriteMenu
            required property string targetId
            parent: actions
            popupType: QQC2.Popup.Item
            // Keep a hint of the selected theme, but use an opaque dark
            // surface so the command is readable even over a bright theme.
            readonly property color panelColor: Qt.rgba(
                0.10 + 0.16 * actions.surfaceColor.r,
                0.10 + 0.16 * actions.surfaceColor.g,
                0.10 + 0.16 * actions.surfaceColor.b, 1)
            padding: 4
            implicitWidth: Math.max(180, favoriteCommand.implicitWidth + leftPadding + rightPadding)
            background: Rectangle {
                radius: 6
                color: favoriteMenu.panelColor
                border.color: "#b9c1ce"
                border.width: 1
            }
            onClosed: {
                if (actions.activeMenu === favoriteMenu)
                    actions.activeMenu = null
                favoriteMenu.destroy()
            }
            QQC2.MenuItem {
                id: favoriteCommand
                enabled: favoriteMenu.targetId === actions.desktopId && actions.enabled
                text: actions.store.contains(favoriteMenu.targetId) ?
                    "Quitar de favoritos" : "Añadir a favoritos"
                font.pixelSize: 14
                leftPadding: 12
                rightPadding: 12
                topPadding: 8
                bottomPadding: 8
                implicitWidth: Math.max(164, implicitContentWidth + leftPadding + rightPadding)
                implicitHeight: Math.max(34, implicitContentHeight + topPadding + bottomPadding)
                contentItem: Text {
                    text: favoriteCommand.text
                    font: favoriteCommand.font
                    color: favoriteCommand.enabled ? "#ffffff" : "#d1d5db"
                    verticalAlignment: Text.AlignVCenter
                }
                background: Rectangle {
                    radius: 3
                    color: favoriteCommand.highlighted || favoriteCommand.down
                        ? Qt.lighter(favoriteMenu.panelColor, 1.45) : "transparent"
                }
                onTriggered: if (favoriteMenu.targetId === actions.desktopId && actions.enabled)
                    actions.store.update(favoriteMenu.targetId,
                        !actions.store.contains(favoriteMenu.targetId))
            }
        }
    }
}
