// SPDX-License-Identifier: MIT
import QtQuick
QtObject {
    property string soledadShape: "capsule"
    property color soledadColor: "#31577a"
    property color displaySoledadColor: "#31577a"
    property color soledadGradientEnd: "#a24530"
    property color displaySoledadGradientEnd: "#a24530"
    property color soledadGradientThird: "#36a65c"
    property color displaySoledadGradientThird: "#36a65c"
    property bool soledadGradientEnabled: true
    property int soledadGradientColorCount: 3
    property string soledadGradientDirection: "leftRight"
    property real gradientBreathingFactor: 1
    property real soledadOpacity: 0.6
    property real soledadRadius: 20
    property bool trayExpanded: false
    property bool soExpanded: false
    property bool trayButtonColorOverride: true
    property bool gripButtonColorOverride: true
    property string trayButtonShape: "rounded"
    property string gripShape: "square"
    readonly property real topLeftRadius: soledadShape === "square" || soledadShape === "leftSquareRightRound" ? 0 : 20
    readonly property real bottomLeftRadius: topLeftRadius
    readonly property real topRightRadius: soledadShape === "square" || soledadShape === "leftRoundRightSquare" ? 0 : 20
    readonly property real bottomRightRadius: topRightRadius
}
