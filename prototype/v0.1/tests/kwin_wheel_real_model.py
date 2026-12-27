#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Build an isolated Qt fixture from the installed production model/host code.
The executable and TasksModel are real; no global pointer injection or test
permissions. A direct wheel-controller call tests model activation, not hit testing.
"""
import pathlib
import sys

release = pathlib.Path(sys.argv[1]).resolve(strict=True)
work = pathlib.Path(sys.argv[2]).resolve(strict=True)
source = (release / "preview_soledad_input_mask.qml").read_text()

def between(start, end):
    i = source.index(start)
    j = source.index(end, i)
    return source[i:j]

models = between("    TaskManager.TasksModel {\n        id: kdeWindows",
                 "    // Current scope is read from KDE")
observers = between("    Repeater {\n        id: kdeWindowObservers",
                    "    function refreshExternalWindow()")
# Use the installed UI/imports unchanged; the test never edits the release.
(work / "package").symlink_to(release / "package", target_is_directory=True)
fixture = '''import QtQuick
import QtQuick.Window
import org.kde.layershell 1.0 as LayerShell
import org.kde.taskmanager 0.1 as TaskManager
import "package/contents/ui" as SmartBar
import "package/contents/ui/SoledadQuickTaskCycle.js" as QuickCycle

Window {
    id: probe
    width: 100
    height: 44
    visible: false
    title: "SmartBar test SO real model"
    LayerShell.Window.anchors: LayerShell.Window.AnchorTop | LayerShell.Window.AnchorLeft
    LayerShell.Window.layer: LayerShell.Window.LayerTop
    LayerShell.Window.exclusionZone: -1
    LayerShell.Window.keyboardInteractivity: LayerShell.Window.KeyboardInteractivityNone
    // Shadow the context value only for the extracted host policy.
    // The native executable stays in non-continuous diagnostic mode.
    property bool smartbarContinuousMode: true
    function refreshInputRegion() { soledadInputMask.setIslandRect(0, 0, width, height) }
    function scheduleWindowRecheck(reason) {}
    QtObject {
        id: bar
        property string positionMode: "right"
        property bool realTaskActivationEnabled: true
        property bool usingRealTasks: true
        property bool realTrackedFullscreen: false
        property int soWindowCount: kdeWindows.count
        property var realTaskModel: groupedKdeWindows
        property var quickTaskCycle: function(uuid, steps) { return probe.cycleQuickTask(uuid, steps) }
        function selectRealTaskApp(id, name) {}
        function demoIconForApp(name) { return "" }
    }
''' + models + observers + '''
    SmartBar.SoledadQuickTaskWheel {
        id: wheel
        anchors.fill: parent
        host: bar
        pointerInside: true
    }
    property var expected: []
    property var deltas: [120,120,-120,-120]
    property int stage: -1
    property int ticks: 0
    function active(uuid) {
        for (let i=0; i<kdeWindowObservers.count; ++i) {
            const w=kdeWindowObservers.itemAt(i)
            if (w && w.windowUuids.length === 1 &&
                    String(w.windowUuids[0]) === uuid && w.taskActive) return true
        }
        return false
    }
    function failTest(reason) {
        console.error("KWIN_SO_WHEEL_FAIL:", reason)
        Qt.exit(23)
    }
    function nextStep() {
        ticks=0
        const accepted=wheel.handleWheel(deltas[stage])
        if (!accepted || wheel.selectedUuid !== expected[stage])
            failTest("handler did not select expected distinct UUID at step "+stage)
    }
    Timer {
        interval: 100
        running: true
        repeat: true
        onTriggered: {
            probe.ticks++
            if (probe.stage < 0) {
                if (quickTaskGroups.count === 1 && kdeWindowObservers.count === 2 && wheel.operational) {
                    const item=quickTaskGroups.itemAt(0)
                    const g=item ? item.snapshot() : null
                    if (g && g.ids.length===2 && g.ids[0]!==g.ids[1]) {
                        const ids=g.ids.slice().sort()
                        const order=probe.snapshotQuickTaskOrder()
                        if (!order || order.groups.length!==1 || order.windows.length!==2
                                || Object.keys(order.groups[0]).join(",")!=="ids"
                                || order.groups[0].ids.slice().sort().join(",")!==ids.join(",")
                                || order.windows.some(w => Object.keys(w).sort().join(",")!=="row,uuid"
                                    || !ids.includes(w.uuid) || !kdeWindowObservers.itemAt(w.row)
                                    || String(kdeWindowObservers.itemAt(w.row).windowUuids[0])!==w.uuid)
                                || order.windows[0].row===order.windows[1].row
                                || order.windows[0].uuid===order.windows[1].uuid) {
                            probe.failTest("ordered data-only snapshot does not match real individual rows")
                            return
                        }
                        console.log("KWIN_SO_ORDER_SNAPSHOT=2/2 data_only real_task_model")
                        probe.expected=[ids[0],ids[1],ids[0],ids[1]]
                        console.log("KWIN_SO_WHEEL_GROUP=1 individual=2")
                        probe.stage=0
                        probe.nextStep()
                        return
                    }
                }
                if (probe.ticks>100)
                    probe.failTest("group/individual model not ready: groups="+quickTaskGroups.count+" rows="+kdeWindowObservers.count)
                return
            }
            if (probe.active(probe.expected[probe.stage])) {
                console.log("KWIN_SO_WHEEL_ACTIVE step="+(probe.stage+1)+" direction="+probe.deltas[probe.stage])
                probe.stage++
                if (probe.stage===probe.deltas.length) {
                    console.log("KWIN_SO_WHEEL_VERIFIED=4/4 distinct=2 forward_reverse_wrap")
                    stop()
                    Qt.exit(0)
                } else probe.nextStep()
            } else if (probe.ticks>50) probe.failTest("KWin did not activate target at step "+probe.stage)
        }
    }
}
'''
if len(sys.argv) == 4 and sys.argv[3] == "--pipe":
    # Only the disposable fixture emits frames. The relay strips payloads
    # from diagnostic logs and sends them over its inherited stdout pipe.
    first = '                        console.log("KWIN_SO_ORDER_SNAPSHOT=2/2 data_only real_task_model")'
    next_stage = '                probe.stage++'
    assert fixture.count(first) == 1 and fixture.count(next_stage) == 1
    fixture = fixture.replace(first, first + '''
                        console.log("SMARTBAR_T56_PIPE_FRAME " +
                            JSON.stringify({version: 1, revision: 1, snapshot: order}))''')
    fixture = fixture.replace(next_stage, next_stage + '''
                if (probe.stage === 2) {
                    const order = probe.snapshotQuickTaskOrder()
                    if (!order) {
                        probe.failTest("second real order unavailable")
                        return
                    }
                    console.log("SMARTBAR_T56_PIPE_FRAME " +
                        JSON.stringify({version: 1, revision: 2, snapshot: order}))
                }''')
elif len(sys.argv) != 3:
    raise SystemExit("usage: kwin_wheel_real_model.py release work [--pipe]")

(work / "wheel-fixture.qml").write_text(fixture)
