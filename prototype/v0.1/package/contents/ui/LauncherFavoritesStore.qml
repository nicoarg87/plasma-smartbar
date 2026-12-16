// SPDX-License-Identifier: MIT
import QtQuick
import QtCore
import "LauncherFavorites.js" as Favorites

QtObject {
    id: store
    property bool writable: false
    property url settingsLocation: ""
    property var ids: []
    property Settings settings: Settings {
        category: "plasma-smartbar-v01-launcher-favorites"
        location: store.settingsLocation
    }
    Component.onCompleted: ids = Favorites.parse(settings.value("desktopIds", "[]"))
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
