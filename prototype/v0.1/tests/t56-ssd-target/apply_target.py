#!/usr/bin/env python3
# SPDX-License-Identifier: MIT
"""Port the verified SSD experiment to exact KWin v6.8.3 source, never install it.

The v6.3.6 owner, selector, tests and transformations are reused. Only API
differences of this pinned source are adapted. Do not apply to a system tree.
"""
from pathlib import Path
import importlib.util
import sys

HERE = Path(__file__).resolve().parent
COMMON = HERE.parent / "t56-ssd-native"
spec = importlib.util.spec_from_file_location("smartbar_ssd_common", COMMON / "apply_experiment.py")
base = importlib.util.module_from_spec(spec)
spec.loader.exec_module(base)
PINNED = {
    "src/input.cpp": "327e713bc327ad2ace5e715ad17f21c13ac4f5b4",
    "src/window.h": "2924a7721d3de606adb1aa487cfaae9f6373cc4f",
    "src/window.cpp": "1eb04530728bbb65102afc2b9fd9512e8b1de89e",
    "autotests/integration/decoration_input_test.cpp": "94517bb4a4901f739e30b4c36a35f64ae569f2cd",
    "autotests/integration/CMakeLists.txt": "d15678f4d6ef40e774982fb48724df58afe8a95a",
}


def input_cpp(text):
    # 6.8.3 uses a local Window* rather than decoration->window() in this
    # unaccepted native titlebar press path. Match exactly, not broadly.
    text = base.once(text,
                     "            window->processDecorationButtonPress(p, globalPos, event->button);",
                     "            decoration->window()->processDecorationButtonPress(p, globalPos, event->button);")
    text = base.input_cpp(text)
    return base.once(text, "            QPointer<Window> origin = decoration->window();",
                     "            QPointer<Window> origin = window;")


def window_cpp(text):
    # The enum and native isInteractiveMove() now use Gravity::Center.
    return base.once(base.window_cpp(text),
                     "&& interactiveMoveResizeGravity() == Gravity::None",
                     "&& interactiveMoveResizeGravity() == Gravity::Center")


def owner_header():
    text = (COMMON / "smartbar_t56_ssd.h").read_text()
    # v6.8.3 no longer provides the complete QMouseEvent type transitively.
    # The owner constructs the paired decoration release event directly.
    text = base.once(text, "#include <QCoreApplication>\n",
                     "#include <QCoreApplication>\n#include <QMouseEvent>\n")
    # Workspace::requestFocus() is synchronous in this pinned version:
    # takeFocus(); setActiveWindow(window); return true. Use effective focus,
    # including a refusal or redirect to a modal, not the removed method.
    old = "workspace()->mostRecentlyActivatedWindow()"
    if text.count(old) != 4:
        raise ValueError("unexpected owner activation guards")
    text = text.replace(old, "workspace()->activeWindow()")
    # Autoscroll is not a physical wheel detent even if source is Wheel.
    text = base.once(text, "const bool wheel = event->source == PointerAxisSource::Wheel &&",
                     "const bool wheel = !event->autoscroll && event->source == PointerAxisSource::Wheel &&")
    # frameGeometry() now returns KWin::RectF.
    return base.once(text, "    QRectF m_geometry;", "    RectF m_geometry;")


def fixture():
    text = (COMMON / "ssd_test.inc").read_text()
    # New pointerAxisChanged signature includes autoscroll after inverted.
    old = "PointerAxisSource::Wheel, false, std::chrono::milliseconds(timestamp++), other.get()"
    if text.count(old) != 2:
        raise ValueError("unexpected secondary pointer axis calls")
    text = text.replace(old, "PointerAxisSource::Wheel, false, false, std::chrono::milliseconds(timestamp++), other.get()")
    # Virtual desktops can now be per-output. Assert the excluded window's
    # desktop against its own output rather than against the active output.
    text = base.once(text, "VirtualDesktopManager::self()->currentDesktop() ? desktops.at(1) : desktops.at(0)",
                     "VirtualDesktopManager::self()->currentDesktop(d->output()) ? desktops.at(1) : desktops.at(0)")
    return text + "\n" + (HERE / "target_test.inc").read_text()


def test_cpp(text):
    text = base.once(base.test_cpp(text), '#include "smartbar_t56_ssd_selector.h"\n',
                     '#include "smartbar_t56_ssd_selector.h"\n#include "smartbar_t56_order_pipe.h"\n#include <QFileInfo>\n#include <QProcessEnvironment>\n#include <algorithm>\n')
    return base.once(text, "    void testSmartbarSsdSharedSelector();",
                     "    void testSmartbarSsdSharedSelector();\n    void testSmartbarSsdTargetAutoscroll();\n    void testSmartbarSsdOrderedSnapshot();\n    void testSmartbarSsdPipeOwner();\n    void testSmartbarSsdRealModelOwner();")


def apply(root):
    root = root.resolve(strict=True)
    outputs = {}
    transforms = [input_cpp, base.window_h, window_cpp, test_cpp, base.test_cmake]
    for (name, expected), transform in zip(PINNED.items(), transforms, strict=True):
        path = root / name
        if path.is_symlink() or not path.is_file():
            raise ValueError(f"not a regular upstream file: {name}")
        data = path.read_bytes()
        if base.git_blob(data) != expected:
            raise ValueError(f"upstream v6.8.3 blob mismatch: {name}")
        outputs[path] = transform(data.decode()).encode()
    for name, data in (
        ("src/smartbar_t56_ssd.h", owner_header().encode()),
        ("autotests/integration/smartbar_t56_ssd_test.inc", fixture().encode()),
        ("autotests/integration/smartbar_t56_ssd_selector.h", (COMMON / "ssd_selector.h").read_bytes()),
        ("autotests/integration/smartbar_t56_so_policy.h", base.embedded_policy()),
        ("autotests/integration/smartbar_t56_order_pipe.h", (HERE.parent / "t56-ssd-contract" / "order_pipe.h").read_bytes()),
    ):
        path = root / name
        if path.exists() or path.is_symlink():
            raise ValueError(f"unexpected existing file: {name}")
        outputs[path] = data
    # Preflight all exact upstream and shared source checks before any write.
    for path, data in outputs.items():
        path.write_bytes(data)
    print("SMARTBAR_T56_TARGET_PATCH=10 files upstream v6.8.3 5 pinned blobs; shared policy exact")


if __name__ == "__main__":
    if len(sys.argv) != 2:
        sys.exit("usage: apply_target.py path-to-disposable-kwin-v6.8.3-source")
    apply(Path(sys.argv[1]))
