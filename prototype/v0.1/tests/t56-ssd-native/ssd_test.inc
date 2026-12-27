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

void DecorationInputTest::testSmartbarSsdExcludedInput_data()
{
    QTest::addColumn<QString>("area");
    for (const char *name : {"minimize", "maximize", "close", "resizeBorder", "clientContent"}) {
        QTest::newRow(name) << QString::fromLatin1(name);
    }
}

void DecorationInputTest::testSmartbarSsdExcludedInput()
{
    QFETCH(QString, area);
    auto [a, sa, ta, da] = showWindow();
    QVERIFY(a);
    auto [c, sc, tc, dc] = showWindow();
    QVERIFY(c);
    a->move(QPointF(100, 100));
    c->move(QPointF(100, 400));
    const QPointer<Window> alternative(a);
    int requests = 0;
    setSmartbarSsdTestSelector([&requests, alternative](Window *, int) -> QPointer<Window> {
        ++requests;
        return alternative;
    });
    quint32 timestamp = 1;
    bool held = false;
    const auto cleanup = qScopeGuard([&] {
        if (held) { RELEASE; }
        setSmartbarSsdTestSelector({});
    });
    const auto press = [&] { PRESS; held = true; };
    const auto release = [&] { RELEASE; held = false; };
    const auto wheel = [&] { Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel); };

    if (area == QStringLiteral("clientContent")) {
        std::unique_ptr<KWayland::Client::Pointer> pointer(Test::waylandSeat()->createPointer(Test::waylandSeat()));
        QVERIFY(pointer && pointer->isValid());
        QVERIFY(Test::waylandSync()); // register wl_pointer before sending native motion
        QSignalSpy buttonSpy(pointer.get(), &KWayland::Client::Pointer::buttonStateChanged);
        QSignalSpy axisSpy(pointer.get(), &KWayland::Client::Pointer::axisChanged);
        MOTION(c->clientGeometry().center());
        QVERIFY(Test::waylandSync());
        QTRY_COMPARE(pointer->enteredSurface(), sc.get());
        QVERIFY(!input()->pointer()->decoration());
        press();
        wheel();
        release();
        QVERIFY(Test::waylandSync());
        QTRY_COMPARE(buttonSpy.count(), 2);
        QTRY_VERIFY(axisSpy.count() > 0);
        QCOMPARE(buttonSpy.at(0).at(2).toUInt(), unsigned(BTN_LEFT));
        QCOMPARE(buttonSpy.at(1).at(2).toUInt(), unsigned(BTN_LEFT));
        QCOMPARE(buttonSpy.at(0).at(3).value<KWayland::Client::Pointer::ButtonState>(), KWayland::Client::Pointer::ButtonState::Pressed);
        QCOMPARE(buttonSpy.at(1).at(3).value<KWayland::Client::Pointer::ButtonState>(), KWayland::Client::Pointer::ButtonState::Released);
        QCOMPARE(workspace()->activeWindow(), c);
    } else if (area == QStringLiteral("resizeBorder")) {
        // Use the actual server-side frame margin, or its resize-only outer edge.
        const qreal x = c->frameGeometry().left() + (c->frameMargins().left() > 0 ? 0 : -1);
        MOTION(QPointF(x, c->frameGeometry().center().y()));
        QVERIFY(input()->pointer()->decoration());
        QCOMPARE(input()->pointer()->decoration()->window(), c);
        QVERIFY(c->decoration()->sectionUnderMouse() != Qt::TitleBarArea);
        press();
        QTRY_VERIFY(c->isInteractiveResize());
        wheel();
        QCOMPARE(requests, 0);
        release();
        QTRY_VERIFY(!c->isInteractiveResize());
    } else {
        // Discover the real decoration button from its semantic type and
        // decoration-local geometry, not an assumed screen coordinate.
        using ButtonType = KDecoration3::DecorationButtonType;
        const ButtonType type = area == QStringLiteral("minimize") ? ButtonType::Minimize
            : area == QStringLiteral("maximize") ? ButtonType::Maximize : ButtonType::Close;
        KDecoration3::DecorationButton *button = nullptr;
        for (auto *candidate : c->decoration()->findChildren<KDecoration3::DecorationButton *>()) {
            if (candidate->type() == type && candidate->isEnabled() && candidate->isVisible()) {
                button = candidate;
                break;
            }
        }
        QVERIFY(button);
        QVERIFY(button->geometry().isValid());
        QSignalSpy clickedSpy(button, &KDecoration3::DecorationButton::clicked);
        QSignalSpy closeSpy(tc.get(), &Test::XdgToplevel::closeRequested);
        QVERIFY(clickedSpy.isValid() && closeSpy.isValid());
        QVERIFY(Test::waylandSync());
        MOTION(c->pos() + button->geometry().center());
        QVERIFY(input()->pointer()->decoration());
        QCOMPARE(input()->pointer()->decoration()->window(), c);
        QVERIFY(button->isHovered());
        press();
        QVERIFY(button->isPressed());
        wheel();
        QCOMPARE(requests, 0);
        release();
        QTRY_COMPARE(clickedSpy.count(), 1);
        if (type == ButtonType::Minimize) {
            QTRY_VERIFY(c->isMinimized());
        } else if (type == ButtonType::Maximize) {
            // The client must subsequently acknowledge the normal XDG configure.
            QTRY_COMPARE(c->requestedMaximizeMode(), MaximizeFull);
        } else {
            QVERIFY(Test::waylandSync());
            QTRY_COMPARE(closeSpy.count(), 1);
        }
    }
    QCOMPARE(requests, 0);
    QVERIFY(!workspace()->moveResizeWindow());
    qInfo("SMARTBAR_T56_SSD_EXCLUDED=%s", qPrintable(area));
}

void DecorationInputTest::testSmartbarSsdFullscreen_data()
{
    QTest::addColumn<QString>("scenario");
    for (const char *name : {"sourceFullscreen", "candidateFullscreen", "originTransition", "targetTransition"}) {
        QTest::newRow(name) << QString::fromLatin1(name);
    }
}

void DecorationInputTest::testSmartbarSsdFullscreen()
{
    QFETCH(QString, scenario);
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
    int requests = 0;
    setSmartbarSsdTestSelector([&](Window *current, int steps) -> QPointer<Window> {
        ++requests;
        const auto index = order.indexOf(QPointer<Window>(current));
        if (index < 0) return nullptr;
        return order.at(((index + steps) % order.size() + order.size()) % order.size());
    });
    quint32 timestamp = 1;
    bool held = false;
    const auto cleanup = qScopeGuard([&] {
        if (held) { RELEASE; }
        setSmartbarSsdTestSelector({});
    });
    const auto press = [&] { PRESS; held = true; };
    const auto release = [&] { RELEASE; held = false; };
    const auto wheel = [&] { Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel); };
    const auto changeFullscreen = [&](Window *w, Test::XdgToplevel *shell, KWayland::Client::Surface *surface,
                                      bool enable, bool testPending) -> bool {
        // Require the real Wayland configure/ack/commit. Test the requested
        // state before the client commits, while a gesture is still held.
        if (!Test::waylandSync()) { qWarning("SSD fullscreen: initial Wayland sync failed"); return false; }
        QSignalSpy topSpy(shell, &Test::XdgToplevel::configureRequested);
        QSignalSpy surfaceSpy(shell->xdgSurface(), &Test::XdgSurface::configureRequested);
        if (!topSpy.isValid() || !surfaceSpy.isValid()) { qWarning("SSD fullscreen: invalid spy"); return false; }
        w->setFullScreen(enable);
        if (w->isRequestedFullScreen() != enable) { qWarning("SSD fullscreen: request not recorded"); return false; }
        if (testPending) {
            const int before = requests;
            if (w->isFullScreen() || !held) { qWarning("SSD fullscreen: missing uncommitted state or hold"); return false; }
            wheel();
            if (requests != before) { qWarning("SSD fullscreen: selector called during pending state"); return false; }
        }
        // Force the client/server round trip only AFTER checking the pending state.
        if (!Test::waylandSync()) { qWarning("SSD fullscreen: configure Wayland sync failed"); return false; }
        if (!QTest::qWaitFor([&] {
                return !topSpy.isEmpty() && surfaceSpy.count() >= topSpy.count()
                    && topSpy.last().at(1).value<Test::XdgToplevel::States>().testFlag(Test::XdgToplevel::State::Fullscreen) == enable;
            }, 5000)) {
            qWarning("SSD fullscreen: configure missing/mismatched (top=%lld, surface=%lld, requested=%d)",
                     static_cast<long long>(topSpy.count()), static_cast<long long>(surfaceSpy.count()), int(enable));
            return false;
        }
        QSize size = topSpy.last().at(0).value<QSize>();
        if (size.isEmpty() && !enable) size = QSize(500, 50);
        if (size.isEmpty()) { qWarning("SSD fullscreen: empty configure size"); return false; }
        shell->xdgSurface()->ack_configure(surfaceSpy.last().at(0).value<quint32>());
        Test::render(surface, size, Qt::red);
        if (!Test::waylandSync()) { qWarning("SSD fullscreen: commit Wayland sync failed"); return false; }
        const bool applied = QTest::qWaitFor([&] {
            return w->isFullScreen() == enable && w->isDecorated() != enable;
        }, 5000);
        if (!applied) {
            qWarning("SSD fullscreen: commit not applied (effective=%d, decorated=%d, requested=%d)",
                     int(w->isFullScreen()), int(w->isDecorated()), int(enable));
        }
        return applied;
    };
    Window *fullWindow = nullptr;
    Test::XdgToplevel *fullShell = nullptr;
    KWayland::Client::Surface *fullSurface = nullptr;
    if (scenario == QStringLiteral("candidateFullscreen") || scenario == QStringLiteral("targetTransition")) {
        fullWindow = a; fullShell = ta.get(); fullSurface = sa.get();
    } else {
        fullWindow = c; fullShell = tc.get(); fullSurface = sc.get();
    }

    if (scenario == QStringLiteral("sourceFullscreen")) {
        QVERIFY(changeFullscreen(fullWindow, fullShell, fullSurface, true, false));
        QVERIFY(!c->isDecorated());
        std::unique_ptr<KWayland::Client::Pointer> pointer(Test::waylandSeat()->createPointer(Test::waylandSeat()));
        QVERIFY(pointer && pointer->isValid());
        QVERIFY(Test::waylandSync()); // register wl_pointer before sending native motion
        QSignalSpy buttonSpy(pointer.get(), &KWayland::Client::Pointer::buttonStateChanged);
        QSignalSpy axisSpy(pointer.get(), &KWayland::Client::Pointer::axisChanged);
        MOTION(c->clientGeometry().center());
        QVERIFY(Test::waylandSync());
        QTRY_COMPARE(pointer->enteredSurface(), sc.get());
        QVERIFY(!input()->pointer()->decoration());
        press();
        wheel();
        release();
        QVERIFY(Test::waylandSync());
        QTRY_COMPARE(buttonSpy.count(), 2);
        QTRY_VERIFY(axisSpy.count() > 0);
        QCOMPARE(requests, 0);
        QCOMPARE(workspace()->activeWindow(), c);
    } else if (scenario == QStringLiteral("candidateFullscreen")) {
        // A fullscreen candidate on the other output must not be selected.
        const auto outputs = workspace()->outputs();
        QCOMPARE(outputs.size(), 2);
        a->sendToOutput(outputs[1]);
        QCOMPARE(a->output(), outputs[1]);
        QVERIFY(changeFullscreen(fullWindow, fullShell, fullSurface, true, false));
        workspace()->activateWindow(c);
        QTRY_COMPARE(workspace()->activeWindow(), c);
        MOTION(title(c));
        QCOMPARE(c->decoration()->sectionUnderMouse(), Qt::TitleBarArea);
        press();
        wheel();
        QCOMPARE(requests, 1); // resolve candidate, then reject it, without claim
        QCOMPARE(workspace()->activeWindow(), c);
        wheel();
        QCOMPARE(requests, 1);
        release();
    } else {
        MOTION(title(c));
        QCOMPARE(c->decoration()->sectionUnderMouse(), Qt::TitleBarArea);
        press();
        wheel();
        QTRY_COMPARE(workspace()->activeWindow(), a);
        QCOMPARE(requests, 2);
        QVERIFY(changeFullscreen(fullWindow, fullShell, fullSurface, true, true));
        QVERIFY(fullWindow->isFullScreen());
        QVERIFY(!fullWindow->isDecorated());
        wheel();
        QCOMPARE(requests, 2);
        release();
    }

    QVERIFY(!workspace()->moveResizeWindow());
    QVERIFY(changeFullscreen(fullWindow, fullShell, fullSurface, false, false));
    QVERIFY(fullWindow->isDecorated());
    // The next legitimate gesture must work after exiting fullscreen.
    QTest::qWait(QGuiApplication::styleHints()->mouseDoubleClickInterval() + 20);
    workspace()->activateWindow(b);
    QTRY_COMPARE(workspace()->activeWindow(), b);
    MOTION(title(b));
    QVERIFY(input()->pointer()->decoration());
    QCOMPARE(input()->pointer()->decoration()->window(), b);
    QCOMPARE(b->decoration()->sectionUnderMouse(), Qt::TitleBarArea);
    const int before = requests;
    press();
    wheel();
    QTRY_COMPARE(workspace()->activeWindow(), c);
    release();
    QCOMPARE(requests, before + 2);
    QVERIFY(!workspace()->moveResizeWindow());
    qInfo("SMARTBAR_T56_SSD_FULLSCREEN=%s", qPrintable(scenario));
}

void DecorationInputTest::testSmartbarSsdSharedSelector_data()
{
    QTest::addColumn<QString>("scenario");
    for (const char *name : {"individual", "minimized", "desktop", "noAlternative", "currentExcluded"}) {
        QTest::newRow(name) << QString::fromLatin1(name);
    }
}

void DecorationInputTest::testSmartbarSsdSharedSelector()
{
    QFETCH(QString, scenario);
    auto [a, sa, ta, da] = showWindow();
    QVERIFY(a);
    auto [b, sb, tb, db] = showWindow();
    QVERIFY(b);
    auto [c, sc, tc, dc] = showWindow();
    QVERIFY(c);
    auto [d, sd, td, dd] = showWindow();
    QVERIFY(d);
    // Two real clients with the same app ID, a second group, and an excluded app.
    ta->set_app_id(QStringLiteral("org.smartbar.Alpha"));
    tb->set_app_id(QStringLiteral("org.smartbar.Alpha"));
    tc->set_app_id(QStringLiteral("org.smartbar.Beta"));
    td->set_app_id(QStringLiteral("org.smartbar.Aardvark"));
    QVERIFY(Test::waylandSync());
    QTRY_COMPARE(a->desktopFileName(), QStringLiteral("org.smartbar.Alpha"));
    QTRY_COMPARE(b->desktopFileName(), a->desktopFileName());
    QTRY_COMPARE(c->desktopFileName(), QStringLiteral("org.smartbar.Beta"));
    QTRY_COMPARE(d->desktopFileName(), QStringLiteral("org.smartbar.Aardvark"));
    a->move(QPointF(100, 100));
    b->move(QPointF(100, 250));
    c->move(QPointF(100, 400));
    d->move(QPointF(100, 550));
    QVERIFY(a->internalId() != b->internalId());
    Window *first = a->internalId().toString() < b->internalId().toString() ? a : b;
    Window *second = first == a ? b : a;
    if (scenario == QStringLiteral("desktop")) {
        const auto desktops = VirtualDesktopManager::self()->desktops();
        QCOMPARE(desktops.size(), 2);
        auto *other = desktops.at(0) == VirtualDesktopManager::self()->currentDesktop() ? desktops.at(1) : desktops.at(0);
        d->setDesktops({other});
        QVERIFY(!d->isOnCurrentDesktop());
    } else {
        d->setSkipTaskbar(true);
        QVERIFY(d->skipTaskbar());
    }
    if (scenario == QStringLiteral("minimized")) {
        first->setMinimized(true);
        QVERIFY(first->isMinimized());
    }
    if (scenario == QStringLiteral("noAlternative")) {
        a->setSkipTaskbar(true);
        b->setSkipTaskbar(true);
    }
    workspace()->activateWindow(c);
    QTRY_COMPARE(workspace()->activeWindow(), c);
    SmartbarSsdSharedSelector selector;
    QVERIFY(selector.ready());
    int requests = 0;
    setSmartbarSsdTestSelector([&](Window *current, int steps) -> QPointer<Window> {
        ++requests;
        return selector.select(current, steps);
    });
    quint32 timestamp = 1;
    bool held = false;
    const auto cleanup = qScopeGuard([&] {
        if (held) { RELEASE; }
        setSmartbarSsdTestSelector({});
    });
    const auto title = [](Window *w) {
        return QPointF(w->frameGeometry().center().x(), w->y() + w->frameMargins().top() / 2.0);
    };
    const auto press = [&] { PRESS; held = true; };
    const auto release = [&] { RELEASE; held = false; };
    const auto wheel = [&](int amount) {
        Test::pointerAxisVertical(amount / 8.0, timestamp++, amount, PointerAxisSource::Wheel);
    };
    const auto originGeometry = c->frameGeometry();
    MOTION(title(c));
    QVERIFY(input()->pointer()->decoration());
    QCOMPARE(input()->pointer()->decoration()->window(), c);
    QCOMPARE(c->decoration()->sectionUnderMouse(), Qt::TitleBarArea);
    press();
    wheel(-120);
    if (scenario == QStringLiteral("noAlternative")) {
        QCOMPARE(requests, 1);
        QCOMPARE(workspace()->activeWindow(), c);
        wheel(-120);
        QCOMPARE(requests, 1);
    } else {
        QTRY_COMPARE(workspace()->activeWindow(), first);
        QVERIFY(!first->isMinimized());
        QCOMPARE(requests, 2);
        if (scenario == QStringLiteral("currentExcluded")) {
            // The chosen window leaves the real eligible snapshot while held.
            first->setSkipTaskbar(true);
            QVERIFY(first->skipTaskbar());
            wheel(-120);
            QCOMPARE(requests, 3);
            QCOMPARE(workspace()->activeWindow(), first);
            wheel(-120);
            QCOMPARE(requests, 3);
            release();
            QTest::qWait(QGuiApplication::styleHints()->mouseDoubleClickInterval() + 20);
            workspace()->activateWindow(c);
            QTRY_COMPARE(workspace()->activeWindow(), c);
            MOTION(title(c));
            press();
            wheel(-120);
            QTRY_COMPARE(workspace()->activeWindow(), second);
        } else {
            wheel(-120);
            QTRY_COMPARE(workspace()->activeWindow(), second);
            wheel(-120);
            QTRY_COMPARE(workspace()->activeWindow(), c);
            wheel(120);
            QTRY_COMPARE(workspace()->activeWindow(), second);
            wheel(120);
            QTRY_COMPARE(workspace()->activeWindow(), first);
            wheel(120);
            QTRY_COMPARE(workspace()->activeWindow(), c);
            QCOMPARE(requests, 7);
        }
    }
    release();
    QVERIFY(!workspace()->moveResizeWindow());
    QCOMPARE(c->frameGeometry(), originGeometry);
    const int after = requests;
    wheel(-120);
    QCOMPARE(requests, after);
    qInfo("SMARTBAR_T56_SSD_SHARED=%s", qPrintable(scenario));
}
