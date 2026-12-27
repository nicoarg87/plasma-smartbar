// SPDX-License-Identifier: MIT
// Private source-side adapter for the cooperative pipe fixture. No transport
// or input ownership is created here. A new channelOpen denotes a new private
// process session. The source emits only complete, changed data snapshots.
import QtQuick

QtObject {
    id: root
    property var groupModel: null
    property var windowModel: null
    property var groupItems: null
    property var windowItems: null
    property var readOrder: null
    property bool channelOpen: false
    property bool available: false
    property string positionMode: ""
    property int revision: 0
    property string lastPayload: ""
    property bool queued: false
    signal frame(string encoded)

    // Collapse synchronous model/repeater notifications into one event-loop
    // callback. Never run a timer or subscribe with a closed channel.
    function schedule() {
        if (!channelOpen || queued) return
        queued = true
        Qt.callLater(root.flush)
    }

    function complete(order) {
        if (!order || !Array.isArray(order.groups) || !Array.isArray(order.windows) ||
                order.groups.length > 512 || order.windows.length > 512) return false
        const seenRows = new Set()
        const seenIds = new Set()
        for (const w of order.windows) {
            if (!w || Object.keys(w).length !== 2 || typeof w.uuid !== "string" ||
                    !w.uuid.length || w.uuid.length > 80 || !Number.isInteger(w.row) ||
                    w.row < 0 || w.row >= 512 || seenRows.has(w.row) || seenIds.has(w.uuid))
                return false
            seenRows.add(w.row)
            seenIds.add(w.uuid)
        }
        const groupedIds = new Set()
        for (const g of order.groups) {
            if (!g || Object.keys(g).length !== 1 || !Array.isArray(g.ids)) return false
            for (const id of g.ids) {
                if (!seenIds.has(id) || groupedIds.has(id)) return false
                groupedIds.add(id)
            }
        }
        return groupedIds.size === seenIds.size
    }

    function flush() {
        queued = false
        if (!channelOpen) return
        let order = null
        try {
            if (available && typeof readOrder === "function") {
                const candidate = readOrder()
                if (complete(candidate)) order = candidate
            }
        } catch (_) { order = null }
        const encoded = JSON.stringify(order)
        if (encoded === lastPayload) return
        lastPayload = encoded
        revision++
        frame(JSON.stringify({version: 1, revision: revision, snapshot: order}))
    }

    onChannelOpenChanged: {
        if (channelOpen) {
            revision = 0
            lastPayload = ""
            schedule()
        } else {
            queued = false
            lastPayload = ""
        }
    }
    onAvailableChanged: schedule()
    onPositionModeChanged: schedule()
    onReadOrderChanged: schedule()

    property Connections groupedChanges: Connections {
        target: root.channelOpen ? root.groupModel : null
        function onModelReset() { root.schedule() }
        function onRowsInserted() { root.schedule() }
        function onRowsRemoved() { root.schedule() }
        function onRowsMoved() { root.schedule() }
        function onLayoutChanged() { root.schedule() }
        function onDataChanged() { root.schedule() }
    }
    property Connections individualChanges: Connections {
        target: root.channelOpen ? root.windowModel : null
        function onModelReset() { root.schedule() }
        function onRowsInserted() { root.schedule() }
        function onRowsRemoved() { root.schedule() }
        function onRowsMoved() { root.schedule() }
        function onLayoutChanged() { root.schedule() }
        function onDataChanged() { root.schedule() }
    }
    property Connections groupedDelegates: Connections {
        target: root.channelOpen ? root.groupItems : null
        function onItemAdded() { root.schedule() }
        function onItemRemoved() { root.schedule() }
        function onCountChanged() { root.schedule() }
    }
    property Connections windowDelegates: Connections {
        target: root.channelOpen ? root.windowItems : null
        function onItemAdded() { root.schedule() }
        function onItemRemoved() { root.schedule() }
        function onCountChanged() { root.schedule() }
    }
}
