#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Read only the production SO model/order and reuse the private publisher.

The hidden QML window is a dedicated client of the disposable compositor.
No wheel actions, activations, input capture, or synthetic snapshot rows.
"""
from pathlib import Path
import shutil
import sys

if len(sys.argv) != 3:
    sys.exit("usage: model_provider.py prototype/v0.1 private-provider-directory")
source = (Path(sys.argv[1]) / "preview_soledad_input_mask.qml").read_text()
out = Path(sys.argv[2]).resolve(strict=True)

def between(start, end):
    i = source.index(start)
    j = source.index(end, i)
    if source.count(start) != 1 or j <= i:
        raise ValueError("source model extraction drift")
    return source[i:j]

models = between("    TaskManager.TasksModel {\n        id: kdeWindows", "    function cycleQuickTask(")
observers = between("    Repeater {\n        id: kdeWindowObservers", "    function refreshExternalWindow()")
fixture = '''import QtQuick
import QtQuick.Window
import org.kde.taskmanager 0.1 as TaskManager

Window {
    id: probe
    visible: false
    property bool smartbarContinuousMode: true
    function scheduleWindowRecheck(reason) {}
    QtObject {
        id: bar
        property string positionMode: "right"
        property bool realTrackedFullscreen: false
        function demoIconForApp(name) { return "" }
    }
''' + models + observers + '''
    OrderPublisher {
        groupModel: groupedKdeWindows
        windowModel: kdeWindows
        groupItems: quickTaskGroups
        windowItems: kdeWindowObservers
        readOrder: function() { return probe.snapshotQuickTaskOrder() }
        // Private connection is initially open; the emitter reports empty or
        // invalid state until genuine TaskManager rows arrive by signals.
        channelOpen: true
        available: true
        positionMode: bar.positionMode
        onFrame: function(encoded) {
            console.log("SMARTBAR_T56_PIPE_FRAME " + encoded)
        }
    }
}
'''
if "requestActivate(" in fixture or "requestClose(" in fixture or "Timer {" in fixture:
    raise ValueError("unexpected action or timer in read-only model fixture")
(out / "model-provider.qml").write_text(fixture)
publisher = Path(__file__).resolve().parent.parent / "t56-ssd-contract" / "OrderPublisher.qml"
shutil.copyfile(publisher, out / "OrderPublisher.qml")
