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

void DecorationInputTest::testSmartbarSsdRealModelOwner()
{
    // KWin's integration application replaces HOME and enables Qt test mode.
    // Give the fake applications unambiguous, directly readable desktop-file
    // identities; otherwise KDE may resolve both via the shared test PID.
    const auto alpha = qEnvironmentVariable("SMARTBAR_T56_MODEL_ALPHA");
    const auto beta = qEnvironmentVariable("SMARTBAR_T56_MODEL_BETA");
    QVERIFY(!alpha.isEmpty() && alpha != beta);
    QVERIFY(QFileInfo(alpha).isAbsolute() && QFileInfo(alpha).isFile());
    QVERIFY(QFileInfo(beta).isAbsolute() && QFileInfo(beta).isFile());
    auto [a, sa, ta, da] = showWindow();
    QVERIFY(a);
    auto [b, sb, tb, db] = showWindow();
    QVERIFY(b);
    auto [c, sc, tc, dc] = showWindow();
    QVERIFY(c);
    ta->set_app_id(alpha);
    tb->set_app_id(alpha);
    tc->set_app_id(beta);
    ta->set_title(QStringLiteral("T56 Alpha one"));
    tb->set_title(QStringLiteral("T56 Alpha two"));
    tc->set_title(QStringLiteral("T56 Beta"));
    QVERIFY(Test::waylandSync());
    QTRY_COMPARE(a->desktopFileName(), alpha);
    QTRY_COMPARE(b->desktopFileName(), a->desktopFileName());
    QTRY_COMPARE(c->desktopFileName(), beta);
    QTRY_VERIFY(a->windowManagementInterface() && b->windowManagementInterface() && c->windowManagementInterface());
    a->move(QPointF(100, 100));
    b->move(QPointF(100, 300));
    c->move(QPointF(100, 500));
    const QUuid aId = a->internalId(), bId = b->internalId(), cId = c->internalId();
    const QSet<QUuid> siblings{aId, bId};
    const QSet<QUuid> all{aId, bId, cId};
    const auto geometryA = a->frameGeometry(), geometryB = b->frameGeometry();
    SmartbarSsdSharedSelector selector;
    QVERIFY(selector.ready());
    QProcess child;
    SmartbarT56::OrderPipe mailbox(child);
    const auto program = qEnvironmentVariable("SMARTBAR_T56_REAL_MODEL");
    const auto fixture = qEnvironmentVariable("SMARTBAR_T56_REAL_MODEL_QML");
    QVERIFY(!program.isEmpty() && !fixture.isEmpty());
    auto environment = QProcessEnvironment::systemEnvironment();
    environment.insert(QStringLiteral("WAYLAND_DISPLAY"), qAppName());
    environment.insert(QStringLiteral("QT_QPA_PLATFORM"), QStringLiteral("wayland"));
    environment.insert(QStringLiteral("QT_QUICK_BACKEND"), QStringLiteral("software"));
    environment.remove(QStringLiteral("WAYLAND_SOCKET"));
    environment.remove(QStringLiteral("QT_WAYLAND_SHELL_INTEGRATION"));
    environment.remove(QStringLiteral("KWIN_WAYLAND_NO_PERMISSION_CHECKS"));
    child.setProcessEnvironment(environment);
    QObject::connect(&child, &QProcess::readyReadStandardError, &child, [&] {
        const auto bytes = child.readAllStandardError();
        if (!bytes.isEmpty()) qInfo().noquote() << "T56 private model diagnostic:" << QString::fromUtf8(bytes.left(2048));
    });
    quint32 timestamp = 1;
    bool held = false;
    const auto cleanup = qScopeGuard([&] {
        if (held) { RELEASE; }
        setSmartbarSsdTestSelector({});
        if (child.state() != QProcess::NotRunning) {
            child.kill();
            child.waitForFinished(3000); // test teardown only
        }
    });
    // Validate the real producer's membership against native identities and
    // require two distinct windows in one group, not one app-level row.
    QList<QUuid> ordered;
    QString lastReason = QStringLiteral("not read yet");
    bool finished = false;
    const auto diagnostic = qScopeGuard([&] {
        if (!finished) qInfo().noquote() << "SMARTBAR_T56_REAL_MODEL_DIAGNOSTIC" << lastReason;
    });
    const auto read = [&](const QSet<QUuid> &expected) {
        const auto data = mailbox.current();
        lastReason = QStringLiteral("expected=%1 revision=%2 available=%3 poisoned=%4 process=%5")
                         .arg(expected.size()).arg(mailbox.revision()).arg(int(bool(data))).arg(int(mailbox.poisoned())).arg(int(child.state()));
        if (!data) return false;
        const auto rows = data->value(QStringLiteral("windows")).toArray();
        const auto groups = data->value(QStringLiteral("groups")).toArray();
        QSet<QUuid> rowIds, groupIds;
        QList<QUuid> candidate;
        bool grouped = false;
        for (const auto row : rows) rowIds.insert(QUuid(row.toObject().value(QStringLiteral("uuid")).toString()));
        QStringList groupSizes;
        for (const auto group : groups) {
            QStringList ids;
            QSet<QUuid> same;
            for (const auto id : group.toObject().value(QStringLiteral("ids")).toArray()) {
                ids.append(id.toString());
                same.insert(QUuid(id.toString()));
            }
            groupSizes.append(QString::number(ids.size()));
            grouped |= same == siblings;
            std::sort(ids.begin(), ids.end());
            for (const auto &id : ids) {
                const QUuid uuid(id);
                if (groupIds.contains(uuid)) { lastReason += QStringLiteral(" duplicate_group_id"); return false; }
                groupIds.insert(uuid);
                candidate.append(uuid);
            }
        }
        lastReason += QStringLiteral(" rows=%1 groups=%2 group_sizes=%3 native_rows_match=%4 native_groups_match=%5 siblings_grouped=%6")
                          .arg(rows.size()).arg(groups.size()).arg(groupSizes.join(QLatin1Char(',')))
                          .arg(int(rowIds == expected)).arg(int(groupIds == expected)).arg(int(grouped));
        if (rows.size() != expected.size() || groups.size() != (expected.size() == 3 ? 2 : 1) ||
            !grouped || rowIds != expected || groupIds != expected || candidate.size() != expected.size()) return false;
        ordered = candidate;
        return true;
    };
    const auto window = [&](const QUuid &id) -> Window * {
        if (id == aId) return a;
        if (id == bId) return b;
        if (id == cId) return c;
        return nullptr;
    };
    setSmartbarSsdTestSelector([&](Window *current, int steps) -> QPointer<Window> {
        const auto order = mailbox.current();
        return order ? selector.selectOrdered(current, steps, *order) : QPointer<Window>{};
    });
    child.start(program, {fixture});
    QTRY_COMPARE(child.state(), QProcess::Running);
    QTRY_VERIFY_WITH_TIMEOUT(read(all), 15000);
    QVERIFY(!mailbox.poisoned());
    const auto revision = mailbox.revision();
    qInfo("SMARTBAR_T56_REAL_MODEL=3 individual 2 grouped_apps");
    workspace()->activateWindow(b);
    QTRY_COMPARE(workspace()->activeWindow(), b);
    const auto title = [](Window *w) {
        return QPointF(w->frameGeometry().center().x(), w->y() + w->frameMargins().top() / 2.0);
    };
    MOTION(title(b));
    QVERIFY(input()->pointer()->decoration());
    QCOMPARE(input()->pointer()->decoration()->window(), b);
    QCOMPARE(b->decoration()->sectionUnderMouse(), Qt::TitleBarArea);
    PRESS;
    held = true;
    int index = ordered.indexOf(bId);
    QVERIFY(index >= 0);
    for (const int direction : {1, 1, 1, -1, 1}) {
        index = (index + direction + ordered.size()) % ordered.size();
        Test::pointerAxisVertical(-15.0 * direction, timestamp++, -120 * direction, PointerAxisSource::Wheel);
        QTRY_COMPARE(workspace()->activeWindow(), window(ordered.at(index)));
    }
    QCOMPARE(workspace()->activeWindow(), b);
    // Remove only the third disposable client while the native hold is live.
    dc.reset(); tc.reset(); sc.reset();
    QVERIFY(Test::waylandSync());
    QTRY_VERIFY_WITH_TIMEOUT(read(siblings) && mailbox.revision() > revision, 10000);
    QVERIFY(!mailbox.poisoned());
    Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
    QTRY_COMPARE(workspace()->activeWindow(), a);
    child.kill();
    QTRY_COMPARE(child.state(), QProcess::NotRunning);
    QVERIFY(!mailbox.current());
    Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
    QCOMPARE(workspace()->activeWindow(), a);
    // Restore provider but never inherit the original claimed sequence.
    child.start(program, {fixture});
    QTRY_COMPARE(child.state(), QProcess::Running);
    QTRY_VERIFY_WITH_TIMEOUT(read(siblings), 15000);
    Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
    QCOMPARE(workspace()->activeWindow(), a);
    RELEASE;
    held = false;
    QVERIFY(!workspace()->moveResizeWindow());
    QCOMPARE(a->frameGeometry(), geometryA);
    QCOMPARE(b->frameGeometry(), geometryB);
    QTest::qWait(QGuiApplication::styleHints()->mouseDoubleClickInterval() + 20);
    workspace()->activateWindow(b);
    QTRY_COMPARE(workspace()->activeWindow(), b);
    MOTION(title(b));
    PRESS;
    held = true;
    Test::pointerAxisVertical(-15.0, timestamp++, -120, PointerAxisSource::Wheel);
    QTRY_COMPARE(workspace()->activeWindow(), a);
    RELEASE;
    held = false;
    QCOMPARE(a->frameGeometry(), geometryA);
    QCOMPARE(b->frameGeometry(), geometryB);
    QVERIFY(!workspace()->moveResizeWindow());
    finished = true;
    qInfo("SMARTBAR_T56_REAL_MODEL_OWNER=pass same_private_session initial3_to2 forward_reverse_wrap disconnect_restart release_no_move");
}
