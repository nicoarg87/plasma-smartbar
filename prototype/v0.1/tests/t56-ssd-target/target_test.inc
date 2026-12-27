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

// Exercise the ordered SO schema in the actual native press owner. This is an
// in-process fixture snapshot, not a connection to a running SmartBar client.
void DecorationInputTest::testSmartbarSsdOrderedSnapshot()
{
    auto [a, sa, ta, da] = showWindow();
    QVERIFY(a);
    auto [b, sb, tb, db] = showWindow();
    QVERIFY(b);
    auto [c, sc, tc, dc] = showWindow();
    QVERIFY(c);
    ta->set_app_id(QStringLiteral("org.smartbar.A"));
    tb->set_app_id(QStringLiteral("org.smartbar.B"));
    tc->set_app_id(QStringLiteral("org.smartbar.C"));
    QVERIFY(Test::waylandSync());
    QTRY_COMPARE(a->desktopFileName(), QStringLiteral("org.smartbar.A"));
    QTRY_COMPARE(b->desktopFileName(), QStringLiteral("org.smartbar.B"));
    QTRY_COMPARE(c->desktopFileName(), QStringLiteral("org.smartbar.C"));
    a->move(QPointF(100, 100));
    b->move(QPointF(100, 300));
    c->move(QPointF(100, 500));
    const auto group = [](Window *w) {
        return QJsonObject{{QStringLiteral("ids"), QJsonArray{w->internalId().toString()}}};
    };
    const auto row = [](Window *w, int r) {
        return QJsonObject{{QStringLiteral("uuid"), w->internalId().toString()},
                           {QStringLiteral("row"), r}};
    };
    const QJsonObject ordered{
        {QStringLiteral("groups"), QJsonArray{group(c), group(b), group(a)}},
        {QStringLiteral("windows"), QJsonArray{row(a, 29), row(c, 2), row(b, 17)}}
    };
    SmartbarSsdSharedSelector selector;
    QVERIFY(selector.ready());
    QCOMPARE(selector.selectOrdered(b, 1, ordered).data(), a);
    QCOMPARE(selector.selectOrdered(b, -1, ordered).data(), c);
    QCOMPARE(selector.selectOrdered(a, 1, ordered).data(), c);
    QJsonObject invalid = ordered;
    invalid[QStringLiteral("windows")] = QJsonArray{row(a, 29), row(c, 29), row(b, 17)};
    QVERIFY(!selector.selectOrdered(b, 1, invalid));
    invalid[QStringLiteral("windows")] = QJsonArray{row(a, 29), row(a, 2), row(b, 17)};
    QVERIFY(!selector.selectOrdered(b, 1, invalid));
    invalid[QStringLiteral("windows")] = QJsonArray{row(a, 29), row(c, 2)};
    QVERIFY(!selector.selectOrdered(b, 1, invalid));
    invalid = ordered;
    invalid[QStringLiteral("groups")] = QJsonArray{group(a), group(c)};
    QVERIFY(!selector.selectOrdered(b, 1, invalid));
    a->setSkipTaskbar(true);
    QVERIFY(a->skipTaskbar());
    QCOMPARE(selector.selectOrdered(b, 1, ordered).data(), c);
    QVERIFY(!selector.selectOrdered(a, 1, ordered));
    a->setSkipTaskbar(false);
    QVERIFY(!a->skipTaskbar());
    workspace()->activateWindow(b);
    QTRY_COMPARE(workspace()->activeWindow(), b);

    QJsonObject supplied = ordered;
    int requests = 0;
    setSmartbarSsdTestSelector([&](Window *current, int steps) {
        ++requests;
        return selector.selectOrdered(current, steps, supplied);
    });
    quint32 timestamp = 1;
    bool held = false;
    const auto cleanup = qScopeGuard([&] {
        if (held) { RELEASE; }
        setSmartbarSsdTestSelector({});
    });
    const auto originGeometry = b->frameGeometry();
    MOTION(QPointF(originGeometry.center().x(), b->y() + b->frameMargins().top() / 2.0));
    QVERIFY(input()->pointer()->decoration());
    QCOMPARE(input()->pointer()->decoration()->window(), b);
    QCOMPARE(b->decoration()->sectionUnderMouse(), Qt::TitleBarArea);
    PRESS;
    held = true;
    Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
    QTRY_COMPARE(workspace()->activeWindow(), a);
    QCOMPARE(requests, 2);
    Test::pointerAxisVertical(15.0, timestamp++, 120, PointerAxisSource::Wheel);
    QTRY_COMPARE(workspace()->activeWindow(), b);
    QCOMPARE(requests, 3);
    supplied = {};
    Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
    QCOMPARE(workspace()->activeWindow(), b);
    QCOMPARE(requests, 4);
    supplied = ordered; // no resumption until the original physical release
    Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
    QCOMPARE(workspace()->activeWindow(), b);
    QCOMPARE(requests, 4);
    RELEASE;
    held = false;
    QVERIFY(!workspace()->moveResizeWindow());
    QCOMPARE(b->frameGeometry(), originGeometry);
    Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
    QCOMPARE(requests, 4);
    qInfo("SMARTBAR_T56_ORDERED=pass order_not_app_id sparse_rows rejected_stale_provider");
}

// The actual private compositor owner consumes data over the exact pipe
// receiver used in the real SO virtual fixture. This child supplies the
// test's real Window UUIDs, not an independent TasksModel in this compositor.
void DecorationInputTest::testSmartbarSsdPipeOwner()
{
    auto [a, sa, ta, da] = showWindow();
    QVERIFY(a);
    auto [b, sb, tb, db] = showWindow();
    QVERIFY(b);
    auto [c, sc, tc, dc] = showWindow();
    QVERIFY(c);
    a->move(QPointF(100, 100));
    b->move(QPointF(100, 300));
    c->move(QPointF(100, 500));
    SmartbarSsdSharedSelector selector;
    QVERIFY(selector.ready());
    QProcess child;
    SmartbarT56::OrderPipe mailbox(child);
    const auto fixture = qEnvironmentVariable("SMARTBAR_T56_PIPE_FIXTURE");
    QVERIFY(!fixture.isEmpty());
    const QStringList args{QStringLiteral("-u"), fixture, a->internalId().toString(),
                           b->internalId().toString(), c->internalId().toString()};
    quint32 timestamp = 1;
    bool held = false;
    const auto cleanup = qScopeGuard([&] {
        if (held) { RELEASE; }
        setSmartbarSsdTestSelector({});
        if (child.state() != QProcess::NotRunning) {
            child.kill();
            child.waitForFinished(3000); // test-only teardown, never input callback
        }
    });
    const auto send = [&](const QByteArray &command) {
        const auto line = command + '\n';
        return child.write(line) == line.size();
    };
    int requests = 0;
    setSmartbarSsdTestSelector([&](Window *current, int steps) -> QPointer<Window> {
        ++requests;
        const auto order = mailbox.current();
        return order ? selector.selectOrdered(current, steps, *order) : QPointer<Window>{};
    });
    child.start(QStringLiteral("python3"), args);
    QTRY_COMPARE(child.state(), QProcess::Running);
    QVERIFY(send("first"));
    QTRY_VERIFY(mailbox.revision() == 1 && mailbox.current());
    workspace()->activateWindow(b);
    QTRY_COMPARE(workspace()->activeWindow(), b);
    const auto title = [](Window *w) {
        return QPointF(w->frameGeometry().center().x(), w->y() + w->frameMargins().top() / 2.0);
    };
    const auto origin = b->frameGeometry();
    MOTION(title(b));
    QVERIFY(input()->pointer()->decoration());
    QCOMPARE(input()->pointer()->decoration()->window(), b);
    QCOMPARE(b->decoration()->sectionUnderMouse(), Qt::TitleBarArea);
    PRESS;
    held = true;
    Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
    QTRY_COMPARE(workspace()->activeWindow(), a);
    QCOMPARE(requests, 2);
    Test::pointerAxisVertical(15.0, timestamp++, 120, PointerAxisSource::Wheel);
    QTRY_COMPARE(workspace()->activeWindow(), b);
    QCOMPARE(requests, 3);

    // A fragmented update is unavailable until complete; the complete next
    // revision reverses the order over real native windows.
    QVERIFY(send("split"));
    QTRY_VERIFY(mailbox.revision() == 1 && !mailbox.current());
    QVERIFY(send("tail"));
    QTRY_VERIFY(mailbox.revision() == 2 && mailbox.current());
    Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
    QTRY_COMPARE(workspace()->activeWindow(), c);
    QCOMPARE(requests, 4);

    // Process loss while held must neither send activation nor release the
    // press to the newly focused window. Restarting the provider must not
    // resume this already stopped gesture.
    child.kill();
    QTRY_COMPARE(child.state(), QProcess::NotRunning);
    QVERIFY(!mailbox.current());
    Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
    QCOMPARE(workspace()->activeWindow(), c);
    QCOMPARE(requests, 5);
    child.start(QStringLiteral("python3"), args);
    QTRY_COMPARE(child.state(), QProcess::Running);
    QVERIFY(send("first"));
    QTRY_VERIFY(mailbox.revision() == 1 && mailbox.current());
    Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
    QCOMPARE(workspace()->activeWindow(), c);
    QCOMPARE(requests, 5);
    RELEASE;
    held = false;
    QVERIFY(!workspace()->moveResizeWindow());
    QCOMPARE(b->frameGeometry(), origin);
    QTest::qWait(QGuiApplication::styleHints()->mouseDoubleClickInterval() + 20);
    workspace()->activateWindow(b);
    QTRY_COMPARE(workspace()->activeWindow(), b);
    MOTION(title(b));
    PRESS;
    held = true;
    Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
    QTRY_COMPARE(workspace()->activeWindow(), a);
    QCOMPARE(requests, 7);
    RELEASE;
    held = false;
    QCOMPARE(b->frameGeometry(), origin);
    QVERIFY(!workspace()->moveResizeWindow());
    QVERIFY(send("exit"));
    QTRY_COMPARE(child.state(), QProcess::NotRunning);
    QVERIFY(!mailbox.current());
    qInfo("SMARTBAR_T56_PIPE_OWNER=pass live_native_frames reversed_update killed_provider original_release restart_next_press");
}
