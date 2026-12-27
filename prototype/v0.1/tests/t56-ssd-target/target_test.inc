// SPDX-License-Identifier: MIT
// v6.8.3 added an autoscroll bit to the native axis event.
void DecorationInputTest::testSmartbarSsdTargetAutoscroll()
{
    auto [a, sa, ta, da] = showWindow();
    QVERIFY(a);
    auto [b, sb, tb, db] = showWindow();
    QVERIFY(b);
    a->move(QPointF(100, 100));
    b->move(QPointF(100, 400));
    int requests = 0;
    const QPointer<Window> target(a);
    setSmartbarSsdTestSelector([&](Window *, int) -> QPointer<Window> {
        ++requests;
        return target;
    });
    auto device = std::make_unique<Test::VirtualInputDevice>();
    device->setName(QStringLiteral("smartbar-target-axis-test"));
    device->setPointer(true);
    input()->addInputDevice(device.get());
    quint32 timestamp = 1;
    bool held = false;
    const auto button = [&](bool press) {
        Q_EMIT device->pointerButtonChanged(BTN_LEFT,
            press ? PointerButtonState::Pressed : PointerButtonState::Released,
            std::chrono::milliseconds(timestamp++), device.get());
        Q_EMIT device->pointerFrame(device.get());
        held = press;
    };
    const auto wheel = [&](bool autoscroll) {
        Q_EMIT device->pointerAxisChanged(PointerAxis::Vertical, -15.0, -120,
            PointerAxisSource::Wheel, false, autoscroll, std::chrono::milliseconds(timestamp++), device.get());
        Q_EMIT device->pointerFrame(device.get());
    };
    const auto cleanup = qScopeGuard([&] {
        if (held) button(false);
        setSmartbarSsdTestSelector({});
        input()->removeInputDevice(device.get());
    });
    const auto geometry = b->frameGeometry();
    MOTION(QPointF(geometry.center().x(), b->y() + b->frameMargins().top() / 2.0));
    QVERIFY(input()->pointer()->decoration());
    QCOMPARE(input()->pointer()->decoration()->window(), b);
    QCOMPARE(b->decoration()->sectionUnderMouse(), Qt::TitleBarArea);
    button(true);
    wheel(true);
    QCOMPARE(requests, 0);
    QCOMPARE(workspace()->activeWindow(), b);
    // Actual physical wheel still claims this same press.
    wheel(false);
    QTRY_COMPARE(workspace()->activeWindow(), a);
    QCOMPARE(requests, 2);
    // Autoscroll after claim cannot advance the cycle either.
    wheel(true);
    QCOMPARE(requests, 2);
    button(false);
    QVERIFY(!workspace()->moveResizeWindow());
    QCOMPARE(b->frameGeometry(), geometry);
    qInfo("SMARTBAR_T56_TARGET_AUTOSCROLL=pass");
}
