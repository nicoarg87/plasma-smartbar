// SPDX-License-Identifier: MIT
import QtQuick
import QtQuick.Controls as QQC2

Item {
    id: actions
    required property var entry
    required property var store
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
            onClosed: {
                if (actions.activeMenu === favoriteMenu)
                    actions.activeMenu = null
                favoriteMenu.destroy()
            }
            QQC2.MenuItem {
                enabled: favoriteMenu.targetId === actions.desktopId && actions.enabled
                text: actions.store.contains(favoriteMenu.targetId) ?
                    "Quitar de favoritos" : "Añadir a favoritos"
                onTriggered: if (favoriteMenu.targetId === actions.desktopId && actions.enabled)
                    actions.store.update(favoriteMenu.targetId,
                        !actions.store.contains(favoriteMenu.targetId))
            }
        }
    }
}
