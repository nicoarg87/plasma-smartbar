// SPDX-License-Identifier: MIT
// Shared visual surface for task previews. No input handling or task logic.
import QtQuick

IslandPopupSurface {
    id: surface
    required property var appearanceHost
    cornerRadius: appearanceHost ? Math.min(12, appearanceHost.soledadRadius) : 10
    baseColor: appearanceHost ? appearanceHost.displaySoledadColor : "#172331"
    endColor: appearanceHost ? appearanceHost.displaySoledadGradientEnd : baseColor
    thirdColor: appearanceHost ? appearanceHost.displaySoledadGradientThird : endColor
    gradientColorCount: appearanceHost ? appearanceHost.soledadGradientColorCount : 2
    gradientEnabled: appearanceHost ? appearanceHost.soledadGradientEnabled : false
    gradientDirection: appearanceHost ? appearanceHost.soledadGradientDirection : "topBottom"
    baseOpacity: appearanceHost ? appearanceHost.soledadOpacity : 1
    // Window visibility is explicit: a hidden Window need not hide its Item tree.
    property bool breathingExposed: true
    breathingFactor: breathingExposed && gradientEnabled ? appearanceHost.gradientBreathingFactor : 1
    outlineColor: appearanceHost ? appearanceHost.displayOutlineSoColor : "#5d7c90"
    outlineOpacity: appearanceHost ? appearanceHost.outlineConfig.soledad.opacity : 1
    outlineWidth: appearanceHost ? appearanceHost.outlineConfig.soledad.width : 1
    outlineStyle: appearanceHost ? appearanceHost.outlineConfig.soledad.style : "solid"

    readonly property color accentColor: appearanceHost ? appearanceHost.displaySoActivityColor : outlineColor
    readonly property color glowColor: appearanceHost ? appearanceHost.displaySoActivityGlowColor : accentColor
    readonly property color textColor: appearanceHost ? appearanceHost.displaySoTextColor : "white"
    readonly property color textOutlineColor: (textColor.r * 0.299 + textColor.g * 0.587 + textColor.b * 0.114) > 0.5
        ? "black" : "white"
    readonly property color hoverFill: Qt.rgba(glowColor.r, glowColor.g, glowColor.b, 0.16)
    readonly property color closeFill: Qt.rgba(baseColor.r, baseColor.g, baseColor.b, 0.94)
    readonly property color closeHoverFill: Qt.tint(closeFill, Qt.rgba(glowColor.r, glowColor.g, glowColor.b, 0.32))
}
