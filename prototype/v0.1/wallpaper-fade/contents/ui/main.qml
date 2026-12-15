// SPDX-License-Identifier: MIT
import QtQuick
import org.kde.plasma.plasmoid

WallpaperItem {
    id: wallpaper
    FadeSurface {
        anchors.fill: parent
        request: String(wallpaper.configuration.TransitionRequest || "")
        imageFillMode: Number(wallpaper.configuration.FillMode)
        assetRoot: Qt.resolvedUrl("../images/")
    }
}
