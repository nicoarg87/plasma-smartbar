// Copyright (c) Plasma SmartBar contributors. SPDX-License-Identifier: MIT
// Baseline de latencia: consumidor real, proveedores sintéticos en otro proceso.
#include "../status_notifier_bridge.h"
#include <QCoreApplication>
#include <QDBusConnection>
#include <QElapsedTimer>
#include <QProcess>
#include <QThread>
#include <QDebug>
#include <QVariantMap>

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
public:
    explicit Item(unsigned delay) : m_delay(delay) {}
    QString id() const { return value("test-item"); }
    QString title() const { return value("Synthetic item"); }
    QString status() const { return value("Active"); }
    QString icon() const { return value("application-x-executable"); }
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
};

static int fixture(QCoreApplication &app, unsigned delay) {
    auto bus = QDBusConnection::sessionBus();
    Watcher watcher;
    Item item(delay);
    const auto flags = QDBusConnection::ExportAllProperties | QDBusConnection::ExportAllSignals;
    if (!bus.registerService(QStringLiteral("org.kde.StatusNotifierWatcher")) ||
        !bus.registerService(QStringLiteral("org.smartbar.TestItem")) ||
        !bus.registerObject(QStringLiteral("/StatusNotifierWatcher"), &watcher, flags) ||
        !bus.registerObject(QStringLiteral("/StatusNotifierItem"), &item, flags)) return 2;
    qInfo("FIXTURE_READY");
    return app.exec();
}

static bool measure(unsigned delay) {
    QProcess child;
    child.setProcessChannelMode(QProcess::MergedChannels);
    child.start(QCoreApplication::applicationFilePath(),
                {QStringLiteral("--fixture"), QString::number(delay)});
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
    if (ok) {
        StatusNotifierBridge bridge(true);
        for (int sample = 0; sample < 3 && ok; ++sample) {
            QElapsedTimer clock;
            clock.start();
            // DirectConnection mide el tiempo ocupado por refresh en el hilo llamante.
            const bool invoked = QMetaObject::invokeMethod(&bridge, "refresh", Qt::DirectConnection);
            const qint64 us = clock.nsecsElapsed() / 1000;
            const auto entries = bridge.entries();
            const auto row = entries.isEmpty() ? QVariantMap{} : entries.first().toMap();
            ok = invoked && bridge.enabled() && bridge.available() && entries.size() == 1
                && row.value(QStringLiteral("itemId")).toString() == QStringLiteral("test-item")
                && row.value(QStringLiteral("title")).toString() == QStringLiteral("Synthetic item")
                && row.value(QStringLiteral("status")).toString() == QStringLiteral("Active")
                && row.value(QStringLiteral("iconName")).toString() == QStringLiteral("application-x-executable")
                && row.value(QStringLiteral("iconSource")).toString().startsWith(QStringLiteral("image://smartbar-sni/"))
                && (delay == 0 || us >= qint64(delay) * 4 * 1000);
            qInfo().nospace() << "SNI_LATENCY delay_per_property_ms=" << delay
                << " sample=" << sample + 1 << " refresh_us=" << us
                << " entries=" << entries.size() << " valid=" << ok;
        }
    } else {
        qCritical() << "Fixture did not become ready:" << output;
    }
    if (child.state() != QProcess::NotRunning) {
        child.terminate();
        if (!child.waitForFinished(2000)) {
            child.kill();
            child.waitForFinished(2000);
        }
    }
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
    if (app.arguments().size() == 3 && app.arguments().at(1) == QStringLiteral("--fixture"))
        return fixture(app, app.arguments().at(2).toUInt());
    return measure(0) && measure(40) ? 0 : 1;
}

#include "test_sni_refresh_latency.moc"
