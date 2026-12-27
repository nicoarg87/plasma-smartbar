// SPDX-License-Identifier: MIT
// Included only in the private upstream DecorationInputTest.
void DecorationInputTest::testSmartbarSsd_data()
{
    QTest::addColumn<bool>("waitForNativeMove");
    QTest::newRow("beforeTimer") << false;
    QTest::newRow("afterStationaryTimer") << true;
}

void DecorationInputTest::testSmartbarSsd()
{
    QFETCH(bool, waitForNativeMove);
    auto [a, sa, ta, da] = showWindow();
    QVERIFY(a);
    auto [b, sb, tb, db] = showWindow();
    QVERIFY(b);
    auto [c, sc, tc, dc] = showWindow();
    QVERIFY(c);
    a->move(QPointF(100, 100));
    b->move(QPointF(100, 250));
    c->move(QPointF(100, 400));
    const auto initial = c->frameGeometry();
    const auto title = [](Window *w) {
        return QPointF(w->frameGeometry().center().x(), w->y() + w->frameMargins().top() / 2.0);
    };
    const QList<QPointer<Window>> order{a, b, c};
    int requests = 0;
    setSmartbarSsdTestSelector([&](Window *current, int steps) -> QPointer<Window> {
        ++requests;
        const auto index = order.indexOf(QPointer<Window>(current));
        if (index < 0) return nullptr;
        return order.at(((index + steps) % order.size() + order.size()) % order.size());
    });
    const auto cleanup = qScopeGuard([] { setSmartbarSsdTestSelector({}); });
    quint32 timestamp = 1;
    const auto wheel = [&](int amount) {
        Test::pointerAxisVertical(amount / 8.0, timestamp++, amount, PointerAxisSource::Wheel);
    };
    MOTION(title(c));
    QVERIFY(input()->pointer()->decoration());
    QCOMPARE(input()->pointer()->decoration()->window(), c);
    QCOMPARE(c->decoration()->sectionUnderMouse(), Qt::TitleBarArea);
    PRESS;
    if (waitForNativeMove) {
        QTRY_VERIFY(c->isInteractiveMove());
    } else {
        QVERIFY(!c->isInteractiveMove());
    }
    wheel(-120);
    QTRY_COMPARE(workspace()->activeWindow(), a);
    QVERIFY(!workspace()->moveResizeWindow());
    QCOMPARE(c->frameGeometry(), initial);
    // Same original press still owns this wheel after the focus has changed.
    wheel(-120);
    QTRY_COMPARE(workspace()->activeWindow(), b);
    wheel(120);
    QTRY_COMPARE(workspace()->activeWindow(), a);
    RELEASE;
    QVERIFY(!workspace()->moveResizeWindow());
    const int requestsAfterRelease = requests;
    MOTION(title(a));
    wheel(-120);
    QCOMPARE(requests, requestsAfterRelease);
    QCOMPARE(workspace()->activeWindow(), a);
    // With provider enabled, ordinary titlebar drag still uses the original KWin route.
    // Avoid double-click timing and point the cursor at an unobstructed title.
    QTest::qWait(QGuiApplication::styleHints()->mouseDoubleClickInterval() + 20);
    MOTION(title(a));
    PRESS;
    MOTION(title(a) + QPointF(60, 0));
    QTRY_VERIFY(a->isInteractiveMove());
    MOTION(title(a) + QPointF(90, 0));
    wheel(-120);
    QCOMPARE(requests, requestsAfterRelease);
    RELEASE;
    QTRY_VERIFY(!a->isInteractiveMove());
    QCOMPARE(workspace()->activeWindow(), a);
    qInfo("SMARTBAR_T56_SSD_NATIVE=%s", waitForNativeMove ? "stationary_timer" : "before_timer");
}

void DecorationInputTest::testSmartbarSsdFailures_data()
{
    QTest::addColumn<QString>("interruption");
    for (const char *name : {"provider", "origin", "target", "focus", "foreignMotion",
                             "foreignWheel", "foreignPending", "ownerGone", "noAlternative"}) {
        QTest::newRow(name) << QString::fromLatin1(name);
    }
}

void DecorationInputTest::testSmartbarSsdFailures()
{
    QFETCH(QString, interruption);
    auto [a, sa, ta, da] = showWindow();
    QVERIFY(a);
    auto [b, sb, tb, db] = showWindow();
    QVERIFY(b);
    auto [c, sc, tc, dc] = showWindow();
    QVERIFY(c);
    a->move(QPointF(100, 100));
    b->move(QPointF(100, 250));
    c->move(QPointF(100, 400));
    const auto title = [](Window *w) {
        return QPointF(w->frameGeometry().center().x(), w->y() + w->frameMargins().top() / 2.0);
    };
    const QList<QPointer<Window>> order{a, b, c};
    const bool noAlternative = interruption == QStringLiteral("noAlternative");
    const bool foreignPending = interruption == QStringLiteral("foreignPending");
    const bool ownerGone = interruption == QStringLiteral("ownerGone");
    int requests = 0;
    setSmartbarSsdTestSelector([&](Window *current, int steps) -> QPointer<Window> {
        ++requests;
        const auto index = order.indexOf(QPointer<Window>(current));
        if (noAlternative || index < 0) return nullptr;
        return order.at(((index + steps) % order.size() + order.size()) % order.size());
    });
    auto other = std::make_unique<Test::VirtualInputDevice>();
    other->setName(QStringLiteral("smartbar-secondary-test-pointer"));
    other->setPointer(true);
    input()->addInputDevice(other.get());
    bool otherRegistered = true;
    bool otherOwns = ownerGone;
    bool held = false;
    quint32 timestamp = 1;
    const auto button = [&](bool press) {
        if (otherOwns && otherRegistered) {
            Q_EMIT other->pointerButtonChanged(BTN_LEFT,
                press ? PointerButtonState::Pressed : PointerButtonState::Released,
                std::chrono::milliseconds(timestamp++), other.get());
            Q_EMIT other->pointerFrame(other.get());
        } else if (press) {
            PRESS;
        } else {
            RELEASE;
        }
        held = press;
    };
    const auto cleanup = qScopeGuard([&] {
        if (held) button(false);
        setSmartbarSsdTestSelector({});
        if (otherRegistered) input()->removeInputDevice(other.get());
    });
    const auto wheel = [&] {
        if (otherOwns && otherRegistered) {
            Q_EMIT other->pointerAxisChanged(PointerAxis::Vertical, -15.0, -120,
                PointerAxisSource::Wheel, false, std::chrono::milliseconds(timestamp++), other.get());
            Q_EMIT other->pointerFrame(other.get());
        } else {
            Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
        }
    };
    MOTION(title(c));
    QVERIFY(input()->pointer()->decoration());
    QCOMPARE(input()->pointer()->decoration()->window(), c);
    QCOMPARE(c->decoration()->sectionUnderMouse(), Qt::TitleBarArea);
    button(true);
    if (!foreignPending) {
        wheel();
        if (noAlternative) {
            QCOMPARE(requests, 1);
            QCOMPARE(workspace()->activeWindow(), c);
        } else {
            QTRY_COMPARE(workspace()->activeWindow(), a);
            QVERIFY(!workspace()->moveResizeWindow());
            QCOMPARE(requests, 2);
        }
    }
    const int requestsBefore = requests;
    if (interruption == QStringLiteral("provider")) {
        setSmartbarSsdTestSelector({});
    } else if (interruption == QStringLiteral("origin") || interruption == QStringLiteral("target")) {
        const bool closeOrigin = interruption == QStringLiteral("origin");
        Window *closing = closeOrigin ? c : a;
        const QPointer<Window> closingGuard(closing);
        QSignalSpy closedSpy(closing, &Window::closed);
        QVERIFY(closedSpy.isValid());
        if (closeOrigin) {
            dc.reset(); tc.reset(); sc.reset();
        } else {
            da.reset(); ta.reset(); sa.reset();
        }
        // Wayland destructor requests can remain buffered in the client.
        // Flush explicitly and still require the server-side closed signal.
        Test::flushWaylandConnection();
        QTRY_VERIFY(closedSpy.count() > 0);
        QVERIFY(!closingGuard || closingGuard->isDeleted());
    } else if (interruption == QStringLiteral("focus")) {
        workspace()->activateWindow(b);
        QTRY_COMPARE(workspace()->activeWindow(), b);
    } else if (interruption == QStringLiteral("foreignMotion") || foreignPending) {
        Q_EMIT other->pointerMotionAbsolute(title(c) + QPointF(65, 0),
            std::chrono::milliseconds(timestamp++), other.get());
        Q_EMIT other->pointerFrame(other.get());
    } else if (interruption == QStringLiteral("foreignWheel")) {
        Q_EMIT other->pointerAxisChanged(PointerAxis::Vertical, -15.0, -120,
            PointerAxisSource::Wheel, false, std::chrono::milliseconds(timestamp++), other.get());
        Q_EMIT other->pointerFrame(other.get());
    } else if (ownerGone) {
        input()->removeInputDevice(other.get());
        otherRegistered = false;
        other.reset();
        // KWin's virtual pointer aggregates button state by native button code.
        // Restore that fixture state with a release via the remaining pointer.
    }
    wheel();
    QCOMPARE(requests, requestsBefore);
    if (interruption == QStringLiteral("focus")) {
        QCOMPARE(workspace()->activeWindow(), b);
    }
    button(false);
    QVERIFY(!workspace()->moveResizeWindow());
    // A fresh click+wheel must recover without restarting the owner, including
    // after a closed origin/target or loss of the input device.
    QTest::qWait(QGuiApplication::styleHints()->mouseDoubleClickInterval() + 20);
    otherOwns = false;
    workspace()->activateWindow(b);
    QTRY_COMPARE(workspace()->activeWindow(), b);
    const QPointer<Window> recoveryTarget = interruption == QStringLiteral("target") ? QPointer<Window>(c) : QPointer<Window>(a);
    QVERIFY(recoveryTarget && !recoveryTarget->isDeleted());
    setSmartbarSsdTestSelector([&requests, recoveryTarget](Window *, int) -> QPointer<Window> {
        ++requests;
        return recoveryTarget;
    });
    MOTION(title(b));
    QVERIFY(input()->pointer()->decoration());
    QCOMPARE(input()->pointer()->decoration()->window(), b);
    button(true);
    wheel();
    QTRY_COMPARE(workspace()->activeWindow(), recoveryTarget.data());
    button(false);
    QVERIFY(!workspace()->moveResizeWindow());
    QCOMPARE(requests, requestsBefore + 2);
    qInfo("SMARTBAR_T56_SSD_FAILURE=%s", qPrintable(interruption));
}
