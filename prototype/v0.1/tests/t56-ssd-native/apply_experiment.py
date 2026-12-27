#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Apply only to exact upstream KWin v6.3.6 source, in a disposable checkout.

Upstream KWin files retain their GPL-2.0-or-later notices. The new helper and
test are MIT (GPL-compatible). This script never installs or launches KWin.
"""
from pathlib import Path
import hashlib
import sys

HERE = Path(__file__).resolve().parent
PINNED = {
    "src/input.cpp": "c0faee3af5f78b2f70c35326cb5f2d9d16e2b951",
    "src/window.h": "6d56304ed8c2ac241a7951f16087fa94f4172916",
    "src/window.cpp": "9ae4354ee395af3dd2512cbc1729fc3a60947b85",
    "autotests/integration/decoration_input_test.cpp": "7390b34aabfc6b1a5b5d34d9cc988c672b70468b",
    "autotests/integration/CMakeLists.txt": "08a99f93d96ebeca45ccb03a8b06296a22c9ac98",
}

def git_blob(data):
    return hashlib.sha1(f"blob {len(data)}\0".encode() + data).hexdigest()

def once(text, old, new):
    if text.count(old) != 1:
        raise ValueError(f"expected one exact anchor: {old[:100]!r}")
    return text.replace(old, new, 1)

def section(text, start, end, transform):
    first = text.index(start)
    last = text.index(end, first + len(start))
    return text[:first] + transform(text[first:last]) + text[last:]

def move_filter(text):
    text = once(text, """        Window *window = workspace()->moveResizeWindow();
        if (!window) {
            return false;
        }
        window->updateInteractiveMoveResize(event->position, event->modifiers);""",
        """        Window *window = workspace()->moveResizeWindow();
        if (smartbarSsdTestOwner().motion(event, window)) {
            return true;
        }
        if (!window) {
            return false;
        }
        window->updateInteractiveMoveResize(event->position, event->modifiers);""")
    text = once(text, """    bool pointerButton(PointerButtonEvent *event) override
    {
        Window *window = workspace()->moveResizeWindow();""",
        """    bool pointerButton(PointerButtonEvent *event) override
    {
        if (smartbarSsdTestOwner().button(event)) {
            return true;
        }
        Window *window = workspace()->moveResizeWindow();""")
    return once(text, """        // filter out while moving a window
        return workspace()->moveResizeWindow() != nullptr;""",
        """        if (smartbarSsdTestOwner().axis(event, workspace()->moveResizeWindow())) {
            return true;
        }
        // filter out while moving a window
        return workspace()->moveResizeWindow() != nullptr;""")

def deco_filter(text):
    return once(text, """            decoration->window()->processDecorationButtonPress(p, globalPos, event->button);""",
        """            QPointer<Window> origin = decoration->window();
            origin->processDecorationButtonPress(p, globalPos, event->button);
            if (origin) {
                smartbarSsdTestOwner().arm(origin, event);
            }""")

def input_cpp(text):
    text = once(text, '#include "workspace.h"\n', '#include "workspace.h"\n#include "smartbar_t56_ssd.h"\n')
    text = once(text, "class MoveResizeFilter : public InputEventFilter", """// Only the private integration test can install a selector.
static SmartbarSsdTestOwner &smartbarSsdTestOwner()
{
    static SmartbarSsdTestOwner owner;
    return owner;
}

void setSmartbarSsdTestSelector(SmartbarSsdTestSelector selector)
{
    smartbarSsdTestOwner().setSelector(std::move(selector));
}

class MoveResizeFilter : public InputEventFilter""")
    text = section(text, "class MoveResizeFilter :", "class WindowSelectorFilter :", move_filter)
    return section(text, "class DecorationEventFilter :", "    bool touchDown(", deco_filter)

def window_h(text):
    return once(text, "    void cancelInteractiveMoveResize();", """    void cancelInteractiveMoveResize();

    // Private SmartBar SSD experiment, not a public KWin API.
    bool smartbarSsdTestCanClaim() const;
    bool smartbarSsdTestClaim();""")

def window_cpp(text):
    return once(text, "void Window::cancelInteractiveMoveResize()\n{", """bool Window::smartbarSsdTestCanClaim() const
{
    return !isDeleted() && isDecorated() && !isFullScreen() && !isInteractiveResize()
        && isInteractiveMoveResizePointerButtonDown()
        && interactiveMoveResizeGravity() == Gravity::None
        && (m_interactiveMoveResize.delayedTimer || isInteractiveMove());
}

bool Window::smartbarSsdTestClaim()
{
    if (!smartbarSsdTestCanClaim()) {
        return false;
    }
    invalidateDecorationDoubleClickTimer();
    // Cancels either the pending stationary timer or a started, still stationary move.
    cancelInteractiveMoveResize();
    return !isInteractiveMoveResizePointerButtonDown() && !isInteractiveMoveResize();
}

void Window::cancelInteractiveMoveResize()
{""")

def test_cpp(text):
    text = once(text, '#include "workspace.h"\n', '#include "workspace.h"\n#include "smartbar_t56_ssd.h"\n#include <QScopeGuard>\n#include <QStyleHints>\n#include <KDecoration3/DecorationButton>\n#include "smartbar_t56_ssd_selector.h"\n#include "virtualdesktops.h"\n')
    text = once(text, "    void testAxis_data();", "    void testSmartbarSsd_data();\n    void testSmartbarSsd();\n    void testSmartbarSsdFailures_data();\n    void testSmartbarSsdFailures();\n    void testSmartbarSsdExcludedInput_data();\n    void testSmartbarSsdExcludedInput();\n    void testSmartbarSsdFullscreen_data();\n    void testSmartbarSsdFullscreen();\n    void testSmartbarSsdSharedSelector_data();\n    void testSmartbarSsdSharedSelector();\n    void testAxis_data();")
    return once(text, "void DecorationInputTest::testAxis_data()", '#include "smartbar_t56_ssd_test.inc"\n\nvoid DecorationInputTest::testAxis_data()')

def test_cmake(text):
    return once(text, "integrationTest(NAME testDecorationInput SRCS decoration_input_test.cpp LIBS KDecoration3::KDecoration KDecoration3::KDecoration3Private)",
                "integrationTest(NAME testDecorationInput SRCS decoration_input_test.cpp LIBS KDecoration3::KDecoration KDecoration3::KDecoration3Private Qt::Qml)")

def embedded_policy():
    # Consume SO's actual pure JS source, not a port or a copied algorithm.
    path = HERE.parent.parent / "package/contents/ui/SoledadQuickTaskCycle.js"
    data = path.read_bytes()
    if git_blob(data) != "bd4f4a1aa9efc02aa86c88fc235170098923d8a7":
        raise ValueError("SO policy changed: review before using in the native experiment")
    text = data.decode()
    if not text.startswith(".pragma library\n") or ')SMARTBAR"' in text:
        raise ValueError("unexpected SO policy format")
    return ('// SPDX-License-Identifier: MIT\n#pragma once\n'
            'inline constexpr char smartbarT56SoPolicy[] = R"SMARTBAR('
            + text.removeprefix(".pragma library\n") + ')SMARTBAR";\n').encode()

def apply(root):
    root = root.resolve(strict=True)
    transforms = [input_cpp, window_h, window_cpp, test_cpp, test_cmake]
    outputs = {}
    for (name, expected), transform in zip(PINNED.items(), transforms, strict=True):
        path = root / name
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"not a regular upstream file: {name}")
        data = path.read_bytes()
        if git_blob(data) != expected:
            raise ValueError(f"upstream blob mismatch: {name}")
        outputs[path] = transform(data.decode()).encode()
    for target, source in [("src/smartbar_t56_ssd.h", "smartbar_t56_ssd.h"),
                           ("autotests/integration/smartbar_t56_ssd_test.inc", "ssd_test.inc"),
                           ("autotests/integration/smartbar_t56_ssd_selector.h", "ssd_selector.h")]:
        path = root / target
        if path.exists() or path.is_symlink():
            raise ValueError(f"unexpected existing file: {target}")
        outputs[path] = (HERE / source).read_bytes()
    policy_target = root / "autotests/integration/smartbar_t56_so_policy.h"
    if policy_target.exists() or policy_target.is_symlink():
        raise ValueError("unexpected existing policy header")
    outputs[policy_target] = embedded_policy()
    # All validation and transformations precede the first write.
    for path, data in outputs.items():
        path.write_bytes(data)
    print("SMARTBAR_T56_SSD_PATCH=9 files, upstream v6.3.6 5 pinned blobs, SO policy exact")

if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: apply_experiment.py path-to-disposable-kwin-source")
    apply(Path(sys.argv[1]))
