// SPDX-License-Identifier: MIT
import QtQuick

// A bounded focus request following an explicit global shortcut; an
// exclusive keyboard role is relinquished on focus, hide or timeout.
QtObject {
    id: root
    required property var targetWindow
    property bool pending: false
    signal acquired()
    function cancel() {
        deadline.stop()
        pending = false
    }
    function request() {
        if (!targetWindow.visible) return
        if (targetWindow.active) {
            cancel()
            acquired()
            return
        }
        pending = true
        deadline.restart()
        targetWindow.requestActivate()
    }
    property Timer deadline: Timer {
        interval: 1200
        repeat: false
        onTriggered: {
            root.cancel()
            console.warn("SmartBar atajo: compositor no concedió foco")
        }
    }
    property Connections watchWindow: Connections {
        target: root.targetWindow
        function onActiveChanged() {
            if (root.pending && root.targetWindow.active) {
                root.cancel()
                root.acquired()
            }
        }
        function onVisibleChanged() {
            if (!root.targetWindow.visible) root.cancel()
        }
    }
}
