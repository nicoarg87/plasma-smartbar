// SPDX-License-Identifier: MIT
import QtQuick
import QtCore
import "LauncherFavorites.js" as Favorites

QtObject {
    id: store
    property bool writable: false
    property url settingsLocation: ""
    property var ids: []
    property var quickIds: []
    property var catalog: []
    property Settings settings: Settings {
        category: "plasma-smartbar-v01-launcher-favorites"
        location: store.settingsLocation
    }
    Component.onCompleted: {
        ids = Favorites.parse(settings.value("desktopIds", "[]"))
        quickIds = Favorites.parse(settings.value("quickDesktopIds", "[]"))
    }
    function quickRows(catalog) { return Favorites.rows(quickIds, catalog) }
    function canPin(id) {
        return writable && Favorites.valid(id) &&
            catalog.some(entry => entry && entry.desktopId === id)
    }
    function updateQuick(id, add) {
        if (!writable || !Favorites.valid(id) || (add && !canPin(id))) return false
        return saveQuick(Favorites.change(quickIds, id, add))
    }
    function moveQuick(id, targetId, before) {
        if (!writable) return false
        return saveQuick(Favorites.move(quickIds, id, targetId, before))
    }
    function saveQuick(next) {
        if (JSON.stringify(next) === JSON.stringify(quickIds)) return false
        settings.setValue("quickDesktopIds", JSON.stringify(next))
        settings.sync()
        quickIds = next
        return true
    }
    function contains(id) { return ids.indexOf(id) >= 0 }
    function rows(catalog) { return Favorites.rows(ids, catalog) }
    function update(id, add) {
        if (!writable || !Favorites.valid(id)) return false
        const next = Favorites.change(ids, id, add)
        if (JSON.stringify(next) === JSON.stringify(ids)) return false
        settings.setValue("desktopIds", JSON.stringify(next))
        settings.sync()
        ids = next
        return true
    }
}
