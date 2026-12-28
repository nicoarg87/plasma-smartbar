// SPDX-License-Identifier: MIT
// Tests actual anonymous pipes between distinct processes, real Qt JSON/JS,
// and a real virtual TasksModel in --live mode. No native press owner here.
#include "order_pipe.h"
#include "ssd_selector.h"
#include <QCoreApplication>
#include <QDebug>
#include <QEventLoop>
#include <QSet>
#include <QTimer>
#include <algorithm>
#include <cstdio>
#include <functional>

using SmartbarT56::OrderPipe;
using namespace KWin;

// Test coordinator only: event loop with a one-shot deadline, never a polling
// timer or a blocking QProcess wait. The mailbox itself has no timers.
static bool until(QProcess &process, const std::function<bool()> &done, int timeout = 5000)
{
    if (done()) return true;
    QEventLoop loop;
    QTimer deadline;
    deadline.setSingleShot(true);
    const auto observe = [&] { if (done()) loop.quit(); };
    QObject::connect(&process, &QProcess::readyReadStandardOutput, &loop, observe);
    QObject::connect(&process, &QProcess::stateChanged, &loop, observe);
    QObject::connect(&process, &QProcess::errorOccurred, &loop, observe);
    QObject::connect(&deadline, &QTimer::timeout, &loop, &QEventLoop::quit);
    deadline.start(timeout);
    if (!done()) loop.exec();
    return done();
}

static bool stopped(QProcess &p)
{
    return until(p, [&] { return p.state() == QProcess::NotRunning; });
}

static bool start(QProcess &p, const QString &python, const QString &fixture)
{
    p.start(python, {QStringLiteral("-u"), fixture});
    return until(p, [&] { return p.state() == QProcess::Running; });
}

static bool modelMembership(const QJsonObject &snapshot, QSet<QUuid> &rows, QList<qsizetype> &groupSizes)
{
    const auto groups = snapshot.value(QStringLiteral("groups")).toArray();
    const auto windows = snapshot.value(QStringLiteral("windows")).toArray();
    QSet<QUuid> grouped;
    QSet<int> indexes;
    for (const auto group : groups) {
        const auto ids = group.toObject().value(QStringLiteral("ids")).toArray();
        if (ids.isEmpty()) return false;
        groupSizes.append(ids.size());
        for (const auto value : ids) {
            const QUuid id(value.toString());
            if (id.isNull() || grouped.contains(id)) return false;
            grouped.insert(id);
        }
    }
    for (const auto value : windows) {
        const auto row = value.toObject();
        const QUuid id(row.value(QStringLiteral("uuid")).toString());
        const int index = row.value(QStringLiteral("row")).toInt(-1);
        if (id.isNull() || rows.contains(id) || indexes.contains(index) || index < 0) return false;
        rows.insert(id);
        indexes.insert(index);
    }
    std::sort(groupSizes.begin(), groupSizes.end());
    return grouped.size() == windows.size() && grouped == rows;
}

static bool distinctLiveRows(const QJsonObject &snapshot, QSet<QUuid> &rows)
{
    QList<qsizetype> sizes;
    return modelMembership(snapshot, rows, sizes) && sizes.size() == 1 &&
        (rows.size() == 1 || rows.size() == 2);
}

// Same receiver as the native owner; only genuine model rows arrive through
// its private pipe. The independent fixture has no native pointer owner.
static int groupedLive(const QStringList &args)
{
    if (args.isEmpty()) return 2;
    QProcess child;
    OrderPipe mailbox(child);
    bool ready = false;
    qsizetype rowCount = -1;
    QList<qsizetype> groupSizes;
    child.start(args.front(), args.mid(1));
    until(child, [&] {
        if (const auto snapshot = mailbox.current()) {
            QSet<QUuid> rows;
            QList<qsizetype> sizes;
            const bool valid = modelMembership(*snapshot, rows, sizes);
            rowCount = rows.size();
            groupSizes = sizes;
            ready |= valid && rows.size() == 3 && sizes == QList<qsizetype>{1, 2};
        }
        return ready || mailbox.poisoned() || child.state() == QProcess::NotRunning;
    }, 15000);
    const bool valid = ready && !mailbox.poisoned();
    if (child.state() != QProcess::NotRunning) child.kill();
    const bool disconnected = stopped(child) && !mailbox.current();
    if (!valid || !disconnected) {
        qCritical() << "T56_REAL_MODEL_GROUPS failed rows=" << rowCount << "sizes=" << groupSizes
                    << "revision=" << mailbox.revision() << "poisoned=" << mailbox.poisoned();
        return 1;
    }
    qInfo("T56_REAL_MODEL_GROUPS=pass rows=3 sizes=1,2 disconnect_invalidated");
    return 0;
}

static int live(const QStringList &args)
{
    if (args.isEmpty()) return 2;
    QProcess child;
    OrderPipe mailbox(child);
    bool seenTwo = false, seenOne = false, valid = true;
    QSet<QUuid> original;
    QObject::connect(&child, &QProcess::readyReadStandardOutput, &child, [&] {
        if (const auto order = mailbox.current()) {
            QSet<QUuid> rows;
            const bool shape = distinctLiveRows(*order, rows);
            valid &= shape;
            if (shape && rows.size() == 2) {
                if (!seenTwo) original = rows;
                valid &= !seenOne && original == rows;
                seenTwo = true;
            } else if (shape && rows.size() == 1) {
                valid &= seenTwo && original.contains(*rows.cbegin());
                seenOne = true;
            }
        }
    });
    // Preserve existing diagnostic markers; payloads are stripped by relay
    // and never forwarded to the workflow log.
    QObject::connect(&child, &QProcess::readyReadStandardError, &child, [&] {
        const auto log = child.readAllStandardError();
        if (!log.isEmpty()) fwrite(log.constData(), 1, size_t(log.size()), stderr);
    });
    child.start(args.front(), args.mid(1));
    if (!until(child, [&] { return child.state() == QProcess::NotRunning; }, 35000)) {
        child.kill();
        stopped(child);
        qCritical("T56_PIPE_LIVE timeout");
        return 1;
    }
    if (child.exitStatus() != QProcess::NormalExit || child.exitCode() != 0 ||
        !seenTwo || !seenOne || !valid || mailbox.poisoned() || mailbox.revision() < 2 || mailbox.current()) {
        qCritical("T56_PIPE_LIVE failed seenTwo=%d seenOne=%d valid=%d revision=%d poisoned=%d exit=%d",
                  seenTwo, seenOne, valid, mailbox.revision(), mailbox.poisoned(), child.exitCode());
        return 1;
    }
    qInfo("T56_PIPE_LIVE=pass real_SO_model_rows=2_to_1 event_driven revisions=%d disconnect_invalidated", mailbox.revision());
    return 0;
}

int main(int argc, char **argv)
{
    QCoreApplication app(argc, argv);
    const auto args = app.arguments();
    if (args.size() >= 3 && args.at(1) == QStringLiteral("--live")) return live(args.mid(2));
    if (args.size() >= 3 && args.at(1) == QStringLiteral("--grouped-live")) return groupedLive(args.mid(2));
    if (args.size() != 3) return 2;
    const auto python = args.at(1), fixture = args.at(2);
    Window a(QStringLiteral("A"), QUuid(QStringLiteral("{00000000-0000-0000-0000-000000000001}")));
    Window b(QStringLiteral("B"), QUuid(QStringLiteral("{00000000-0000-0000-0000-000000000002}")));
    Window c(QStringLiteral("C"), QUuid(QStringLiteral("{00000000-0000-0000-0000-000000000003}")));
    workspace()->windows = {&a, &b, &c};
    SmartbarSsdSharedSelector selector;
    int count = 0;
    QProcess child;
    OrderPipe mailbox(child);
    const auto cleanup = [&] {
        if (child.state() != QProcess::NotRunning) { child.kill(); stopped(child); }
    };
    const auto check = [&](bool result, const char *what) {
        if (!result) { qCritical("FAIL %s revision=%d", what, mailbox.revision()); cleanup(); return false; }
        ++count; qInfo("PASS %s", what); return true;
    };
#define CHECK(test) do { if (!check(bool(test), #test)) return 1; } while (false)
    const auto send = [&](const QByteArray &command) {
        const QByteArray line = command + '\n';
        return child.write(line) == line.size();
    };
    const auto revision = [&](int rev) {
        return until(child, [&] { return mailbox.revision() == rev || mailbox.poisoned(); }) &&
            mailbox.revision() == rev && !mailbox.poisoned();
    };
    const auto next = [&](Window *w, int steps) -> Window * {
        const auto snapshot = mailbox.current();
        return snapshot ? selector.selectOrdered(w, steps, *snapshot).data() : nullptr;
    };

    CHECK(selector.ready());
    CHECK(!mailbox.current());
    CHECK(start(child, python, fixture));
    CHECK(!mailbox.current());
    CHECK(send("first"));
    CHECK(revision(1));
    CHECK(next(&b,1)==&a);
    CHECK(next(&b,-1)==&c);
    // Native owner never trusts the provider's claimed membership.
    a.skipped = true;
    CHECK(next(&b,1)==&c);
    a.skipped = false;
    // Split one update across two real pipe writes.
    bool partialSeen = false;
    QObject::connect(&child, &QProcess::readyReadStandardOutput, &child, [&] { partialSeen = true; });
    CHECK(send("split"));
    CHECK(until(child, [&] { return partialSeen; }));
    CHECK(mailbox.revision()==1 && !mailbox.current());
    CHECK(next(&b,1)==nullptr);
    CHECK(send("tail"));
    CHECK(revision(2));
    CHECK(next(&b,1)==&c); // real update reverses order
    CHECK(send("null"));
    CHECK(revision(3));
    CHECK(!mailbox.current() && next(&b,1)==nullptr);
    CHECK(send("first"));
    CHECK(revision(4));
    CHECK(next(&b,1)==&a);
    mailbox.invalidate(); // owner's local membership change
    CHECK(!mailbox.current());
    CHECK(send("first"));
    CHECK(revision(5));
    CHECK(next(&b,1)==&a);
    CHECK(send("exit"));
    CHECK(stopped(child));
    CHECK(!mailbox.current() && next(&b,1)==nullptr);
    // The revision space is reset only by a new private process.
    for (const QByteArray command : {"duplicate", "skip", "metadata", "bad", "flood"}) {
        CHECK(start(child, python, fixture));
        CHECK(send("first"));
        CHECK(revision(1));
        CHECK(next(&b,1)==&a);
        CHECK(send(command));
        CHECK(until(child, [&] { return mailbox.poisoned(); }));
        CHECK(!mailbox.current() && next(&b,1)==nullptr);
        cleanup();
        CHECK(child.state()==QProcess::NotRunning);
    }
    CHECK(start(child, python, fixture));
    CHECK(send("first"));
    CHECK(revision(1));
    CHECK(next(&b,1)==&a);
    child.kill(); // only explicitly launched fixture
    CHECK(stopped(child));
    CHECK(!mailbox.current() && next(&b,1)==nullptr);
    CHECK(start(child, python, fixture));
    CHECK(send("first"));
    CHECK(revision(1));
    CHECK(next(&b,1)==&a);
    CHECK(send("exit"));
    CHECK(stopped(child));
    qInfo("T56_PIPE_CONTRACT=%d/%d real_process_pipe real_Qt_JS double_KWin", count, count);
    return 0;
}
