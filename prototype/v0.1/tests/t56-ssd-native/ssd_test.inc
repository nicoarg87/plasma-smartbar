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
    const QList<Window *> order{a, b, c};
    int requests = 0;
    setSmartbarSsdTestSelector([&](Window *current, int steps) -> Window * {
        ++requests;
        const auto index = order.indexOf(current);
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
