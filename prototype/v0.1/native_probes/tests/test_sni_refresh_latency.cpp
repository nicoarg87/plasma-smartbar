// Copyright (c) Plasma SmartBar contributors. SPDX-License-Identifier: MIT
// Baseline de latencia: consumidor real, proveedores sintéticos en otro proceso.
#include "../status_notifier_bridge.h"
#include <QCoreApplication>
#include <QDBusConnection>
#include <QDBusVirtualObject>
#include <QDBusMessage>
#include <QDBusVariant>
#include <QDBusMetaType>
#include <QImage>
#include <QElapsedTimer>
#include <QProcess>
#include <QThread>
#include <QDebug>
#include <QTimer>
#include <QEventLoop>
#include <functional>
#include <QVariantMap>

struct TestPixmap { int width; int height; QByteArray bytes; };
using TestPixmaps = QList<TestPixmap>;
Q_DECLARE_METATYPE(TestPixmap)
Q_DECLARE_METATYPE(TestPixmaps)
QDBusArgument &operator<<(QDBusArgument &arg, const TestPixmap &p) {
    arg.beginStructure(); arg << p.width << p.height << p.bytes; arg.endStructure(); return arg;
}
const QDBusArgument &operator>>(const QDBusArgument &arg, TestPixmap &p) {
    arg.beginStructure(); arg >> p.width >> p.height >> p.bytes; arg.endStructure(); return arg;
}
class Watcher final : public QObject {
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.kde.StatusNotifierWatcher")
    Q_PROPERTY(QStringList RegisteredStatusNotifierItems READ items)
public:
    QStringList items() const { return {QStringLiteral("org.smartbar.TestItem/StatusNotifierItem")}; }
signals:
    void StatusNotifierItemRegistered(const QString &id);
    void StatusNotifierItemUnregistered(const QString &id);
};

class Item final : public QObject {
    Q_OBJECT
    Q_CLASSINFO("D-Bus Interface", "org.kde.StatusNotifierItem")
    Q_PROPERTY(QString Id READ id)
    Q_PROPERTY(QString Title READ title)
    Q_PROPERTY(QString Status READ status)
    Q_PROPERTY(QString IconName READ icon)
    Q_PROPERTY(TestPixmaps IconPixmap READ pixmaps)
public:
    explicit Item(unsigned delay, bool pixmap) : m_delay(delay), m_pixmap(pixmap) {}
    QString id() const { return value("test-item"); }
    QString title() const { return value("Synthetic item"); }
    QString status() const { return value("Active"); }
    QString icon() const { return value(m_pixmap ? "" : "application-x-executable"); }
    TestPixmaps pixmaps() const { return {{1, 1, QByteArray::fromHex("ff336699")}, {129, 1, QByteArray(516, char(0))}}; }
signals:
    void NewIcon();
    void NewAttentionIcon();
    void NewTitle();
    void NewStatus(const QString &status);
private:
    QString value(const char *s) const {
        QThread::msleep(m_delay);
        return QString::fromLatin1(s);
    }
    unsigned m_delay;
    bool m_pixmap;
};

static int fixture(QCoreApplication &app, unsigned delay, bool pixmap) {
    auto bus = QDBusConnection::sessionBus();
    Watcher watcher;
    Item item(delay, pixmap);
    const auto flags = QDBusConnection::ExportAllProperties | QDBusConnection::ExportAllSignals;
    if (!bus.registerService(QStringLiteral("org.kde.StatusNotifierWatcher")) ||
        !bus.registerService(QStringLiteral("org.smartbar.TestItem")) ||
        !bus.registerObject(QStringLiteral("/StatusNotifierWatcher"), &watcher, flags) ||
        !bus.registerObject(QStringLiteral("/StatusNotifierItem"), &item, flags)) return 2;
    qInfo("FIXTURE_READY");
    return app.exec();
}

static bool waitUntil(const std::function<bool()> &predicate, int timeout = 4000) {
    QElapsedTimer clock;
    clock.start();
    while (!predicate() && clock.elapsed() < timeout) {
        QCoreApplication::processEvents(QEventLoop::AllEvents, 5);
        QThread::msleep(1);
    }
    return predicate();
}
static bool startFixture(QProcess &child, unsigned delay, bool pixmap = false) {
    child.setProcessChannelMode(QProcess::MergedChannels);
    child.start(QCoreApplication::applicationFilePath(),
                {QStringLiteral("--fixture"), QString::number(delay), pixmap ? QStringLiteral("pixmap") : QStringLiteral("named")});
    bool ok = child.waitForStarted(3000);
    QByteArray output;
    QElapsedTimer wait;
    wait.start();
    while (ok && !output.contains("FIXTURE_READY") && wait.elapsed() < 5000) {
        child.waitForReadyRead(200);
        output += child.readAll();
        if (child.state() == QProcess::NotRunning) break;
    }
    ok = ok && output.contains("FIXTURE_READY");
    if (!ok) qCritical() << "Fixture did not become ready:" << output;
    return ok;
}
static void stopFixture(QProcess &child) {
    if (child.state() == QProcess::NotRunning) return;
    child.terminate();
    if (!child.waitForFinished(2000)) {
        child.kill();
        child.waitForFinished(2000);
    }
}
static bool measure(unsigned delay, bool pixmap = false) {
    QProcess child;
    bool ok = startFixture(child, delay, pixmap);
    if (ok) {
        StatusNotifierBridge bridge(true);
        ok = waitUntil([&]{ return bridge.available() && bridge.entries().size() == 1; });
        if (pixmap && ok) {
            const auto source = bridge.entries().first().toMap().value(QStringLiteral("iconSource")).toString();
            const auto prefix = QStringLiteral("data:image/png;base64,");
            const auto image = source.startsWith(prefix)
                ? QImage::fromData(QByteArray::fromBase64(source.mid(prefix.size()).toLatin1()), "PNG") : QImage();
            ok = !image.isNull() && image.pixel(0, 0) == qRgb(0x33, 0x66, 0x99)
                && image.width() == 48 && image.height() == 48;
        }
        int changes = 0, beats = 0;
        QObject::connect(&bridge, &StatusNotifierBridge::entriesChanged, &bridge, [&]{ ++changes; });
        QTimer heartbeat;
        heartbeat.setInterval(5);
        QObject::connect(&heartbeat, &QTimer::timeout, &bridge, [&]{ ++beats; });
        heartbeat.start();
        for (int sample = 0; sample < 3 && ok && !pixmap; ++sample) {
            QElapsedTimer clock;
            const int previousChanges = changes, previousBeats = beats;
            clock.start();
            // DirectConnection mide el tiempo de lanzamiento, no la respuesta.
            const bool invoked = QMetaObject::invokeMethod(&bridge, "refresh", Qt::DirectConnection);
            const qint64 us = clock.nsecsElapsed() / 1000;
            const bool delivered = waitUntil([&]{ return changes > previousChanges; });
            const qint64 deliveryUs = clock.nsecsElapsed() / 1000;
            const int heartbeats = beats - previousBeats;
            const auto entries = bridge.entries();
            const auto row = entries.isEmpty() ? QVariantMap{} : entries.first().toMap();
            const auto source = row.value(QStringLiteral("iconSource")).toString();
            const auto prefix = QStringLiteral("data:image/png;base64,");
            const auto image = pixmap && source.startsWith(prefix)
                ? QImage::fromData(QByteArray::fromBase64(source.mid(prefix.size()).toLatin1()), "PNG") : QImage();
            const bool validIcon = pixmap ? !image.isNull() && image.pixel(0, 0) == qRgb(0x33, 0x66, 0x99)
                : source.startsWith(QStringLiteral("image://smartbar-sni/"));
            ok = invoked && delivered && bridge.enabled() && bridge.available() && entries.size() == 1
                && row.value(QStringLiteral("itemId")).toString() == QStringLiteral("test-item")
                && row.value(QStringLiteral("title")).toString() == QStringLiteral("Synthetic item")
                && row.value(QStringLiteral("status")).toString() == QStringLiteral("Active")
                && row.value(QStringLiteral("iconName")).toString() == (pixmap ? QString() : QStringLiteral("application-x-executable"))
                && validIcon
                && us < 50000 && (delay == 0 || (deliveryUs >= qint64(delay) * 4 * 1000 && heartbeats >= 2));
            qInfo().nospace() << "SNI_LATENCY delay_per_property_ms=" << delay
                << " sample=" << sample + 1 << " refresh_us=" << us
                << " delivery_us=" << deliveryUs << " heartbeats=" << heartbeats
                << " entries=" << entries.size() << " valid=" << ok;
        }
        // Perder el dueño con una consulta en curso; recuperación del mismo
        // bridge con proveedor nuevo. Ninguna interacción con el bus real.
        if (ok && delay) {
            QMetaObject::invokeMethod(&bridge, "refresh", Qt::DirectConnection);
            QMetaObject::invokeMethod(&bridge, "refresh", Qt::DirectConnection);
            QTimer::singleShot(20, &bridge, [&]{ stopFixture(child); });
            ok = waitUntil([&]{ return child.state() == QProcess::NotRunning
                                        && !bridge.available() && bridge.entries().isEmpty(); });
            if (ok) ok = startFixture(child, delay);
            if (ok) ok = waitUntil([&]{ return bridge.available() && bridge.entries().size() == 1; });
            qInfo() << "SNI_LATENCY owner_loss_and_recovery=" << ok;
        }
    }
    stopFixture(child);
    return ok;
}

class RecoveryWatcher final : public QDBusVirtualObject {
public:
    enum Mode { Denied, WrongType, Empty } mode = Denied;
    bool alternateValid = false;
    int requests = 0;
    QString introspect(const QString &) const override { return {}; }
    bool handleMessage(const QDBusMessage &msg, const QDBusConnection &bus) override {
        if (msg.interface() != QStringLiteral("org.freedesktop.DBus.Properties") ||
            msg.member() != QStringLiteral("Get")) return false;
        ++requests;
        const bool alternate = alternateValid && msg.arguments().value(0).toString() == QStringLiteral("org.freedesktop.StatusNotifierWatcher");
        if (mode == Denied && !alternate)
            return bus.send(msg.createErrorReply(QStringLiteral("org.freedesktop.DBus.Error.AccessDenied"), QStringLiteral("synthetic")));
        const QVariant value = mode == WrongType && !alternate ? QVariant(QStringLiteral("invalid")) : QVariant(QStringList{});
        return bus.send(msg.createReply(QVariantList{QVariant::fromValue(QDBusVariant(value))}));
    }
};

static bool recovery() {
    auto bus = QDBusConnection::connectToBus(QString::fromUtf8(qgetenv("DBUS_SESSION_BUS_ADDRESS")), QStringLiteral("smartbar-test-recovery"));
    const QString name = QStringLiteral("org.kde.StatusNotifierWatcher");
    const QString alt = QStringLiteral("org.freedesktop.StatusNotifierWatcher");
    const QString path = QStringLiteral("/StatusNotifierWatcher");
    RecoveryWatcher watcher;
    if (!bus.isConnected() || !bus.registerVirtualObject(path, &watcher, QDBusConnection::SingleNode)) return false;
    StatusNotifierBridge disabled(false), bridge(true);
    auto state = [&](const char *expected) { return waitUntil([&]{ return bridge.detectionState() == QString::fromLatin1(expected); }); };
    bool ok = !disabled.requestRecovery() && state("service_unavailable") && !bridge.requestRecovery();
    ok = ok && bus.registerService(name) && state("detection_error") && !bridge.available();
    watcher.mode = RecoveryWatcher::Empty;
    const int before = watcher.requests;
    ok = ok && bridge.requestRecovery() && !bridge.requestRecovery() && state("present")
        && bridge.available() && bridge.entries().isEmpty() && watcher.requests == before + 1 && !bridge.requestRecovery();
    watcher.mode = RecoveryWatcher::WrongType;
    QMetaObject::invokeMethod(&bridge, "refresh", Qt::DirectConnection);
    ok = ok && state("detection_error") && !bridge.requestRecovery();
    // Both names present: the primary returns a malformed value, the
    // alternate returns a valid empty list. Fallback must win.
    watcher.alternateValid = true;
    ok = ok && bus.registerService(alt) && state("present") && bridge.available() && bridge.entries().isEmpty();
    ok = ok && bus.unregisterService(name) && bus.unregisterService(alt)
        && state("service_unavailable") && !bridge.requestRecovery();
    qInfo() << "SNI_RECOVERY classification_empty_absent_error_manual_throttle=" << ok;
    return ok;
}

int main(int argc, char **argv) {
    QCoreApplication app(argc, argv);
    if (qgetenv("SMARTBAR_PRIVATE_DBUS_TEST") != "1" ||
        qgetenv("DBUS_SESSION_BUS_ADDRESS").isEmpty() ||
        qgetenv("DBUS_SESSION_BUS_ADDRESS") != qgetenv("DBUS_SYSTEM_BUS_ADDRESS")) {
        qCritical("Private bus wrapper required");
        return 1;
    }
    qDBusRegisterMetaType<TestPixmap>();
    qDBusRegisterMetaType<TestPixmaps>();
    if (app.arguments().size() == 4 && app.arguments().at(1) == QStringLiteral("--fixture"))
        return fixture(app, app.arguments().at(2).toUInt(), app.arguments().at(3) == QStringLiteral("pixmap"));
    const bool icons = measure(0, true);
    qInfo() << "SNI_PIXMAP private_bus_argb_and_invalid_size=" << icons;
    return icons && measure(0) && measure(40) && recovery() ? 0 : 1;
}

#include "test_sni_refresh_latency.moc"
