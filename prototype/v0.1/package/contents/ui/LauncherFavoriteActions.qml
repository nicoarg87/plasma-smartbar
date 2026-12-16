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
    TapHandler {
        acceptedButtons: Qt.RightButton
        gesturePolicy: TapHandler.DragThreshold
        onTapped: {
            favoriteMenu.targetId = actions.desktopId
            favoriteMenu.popup()
        }
    }
    QQC2.Menu {
        id: favoriteMenu
        property string targetId: ""
        popupType: QQC2.Popup.Item
        QQC2.MenuItem {
            enabled: favoriteMenu.targetId === actions.desktopId && actions.enabled
            text: actions.store.contains(favoriteMenu.targetId) ?
                "Quitar de favoritos" : "Añadir a favoritos"
            onTriggered: if (favoriteMenu.targetId === actions.desktopId)
                actions.store.update(favoriteMenu.targetId,
                    !actions.store.contains(favoriteMenu.targetId))
        }
    }
}
