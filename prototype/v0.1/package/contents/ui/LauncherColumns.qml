// SPDX-License-Identifier: MIT
// One popup surface; fixed, clipped lanes. Nested layouts cannot resize a lane.
import QtQuick

Item {
    id: columns
    property bool expanded: false
    property bool categoryOnRight: true
    readonly property real laneGap: expanded ? Math.min(9, width) : 0
    readonly property real primaryWidth: expanded ? Math.max(0, (width - laneGap) / 2) : width
    readonly property real categoryWidth: expanded ? Math.max(0, width - primaryWidth - laneGap) : 0
    property alias primaryContent: primaryPane.data
    property alias categoryContent: categoryPane.data
    property alias primaryLane: primaryPane
    property alias categoryLane: categoryPane

    Item {
        id: primaryPane
        x: columns.expanded && !columns.categoryOnRight ? columns.categoryWidth + columns.laneGap : 0
        width: columns.primaryWidth
        height: columns.height
        clip: true
    }
    Item {
        id: categoryPane
        visible: columns.expanded
        x: columns.categoryOnRight ? columns.primaryWidth + columns.laneGap : 0
        width: columns.categoryWidth
        height: columns.height
        clip: true
    }
}
