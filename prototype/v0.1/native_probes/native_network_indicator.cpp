// SPDX-License-Identifier: MIT
#include "native_network_indicator.h"
#include <QProcess>
#include <QStandardPaths>
#include <QVariantMap>
#include <QStringList>
#include <QDebug>
#ifdef SMARTBAR_HAS_DBUS
#include <QDBusConnection>
#include <QDBusMessage>
#include <QDBusPendingCallWatcher>
#include <QDBusPendingReply>
#include <QDBusServiceWatcher>
#endif

namespace {
const QString service = QStringLiteral("org.freedesktop.NetworkManager");
const QString path = QStringLiteral("/org/freedesktop/NetworkManager");
const QString properties = QStringLiteral("org.freedesktop.DBus.Properties");
}

NativeNetworkIndicator::NativeNetworkIndicator(bool enabled, QObject *parent)
    : QObject(parent), m_enabled(enabled) {
#ifdef SMARTBAR_HAS_DBUS
    if (!m_enabled) return;
    auto bus = QDBusConnection::systemBus();
    m_debounce.setSingleShot(true);
    m_debounce.setInterval(150);
    connect(&m_debounce, &QTimer::timeout, this, &NativeNetworkIndicator::refresh);
    auto *watcher = new QDBusServiceWatcher(service, bus,
        QDBusServiceWatcher::WatchForOwnerChange, this);
    connect(watcher, &QDBusServiceWatcher::serviceOwnerChanged, this,
        [this](const QString &, const QString &, const QString &owner) {
            ++m_generation;
            replaceEntries({});
            if (!owner.isEmpty()) m_debounce.start();
        });
    bus.connect(service, path, properties, QStringLiteral("PropertiesChanged"),
                this, SLOT(propertiesChanged(QString,QVariantMap,QStringList)));
    QTimer::singleShot(0, this, &NativeNetworkIndicator::refresh);
#else
    Q_UNUSED(enabled);
#endif
}

void NativeNetworkIndicator::replaceEntries(const QVariantList &entries) {
    if (m_entries == entries) return;
    m_entries = entries;
    emit entriesChanged();
}

void NativeNetworkIndicator::propertiesChanged(const QString &interface,
                                                const QVariantMap &, const QStringList &) {
    if (m_enabled && interface == service) m_debounce.start();
}

void NativeNetworkIndicator::refresh() {
#ifdef SMARTBAR_HAS_DBUS
    if (!m_enabled) return;
    if (m_busy) { m_dirty = true; return; }
    m_busy = true;
    const auto generation = m_generation;
    auto message = QDBusMessage::createMethodCall(service, path, properties, QStringLiteral("GetAll"));
    message.setAutoStartService(false);
    message << service;
    auto *pending = new QDBusPendingCallWatcher(QDBusConnection::systemBus().asyncCall(message, 3000), this);
    connect(pending, &QDBusPendingCallWatcher::finished, this,
        [this, generation](QDBusPendingCallWatcher *call) {
            const QDBusPendingReply<QVariantMap> reply = *call;
            call->deleteLater();
            m_busy = false;
            if (generation == m_generation) {
                if (reply.isError()) replaceEntries({});
                else {
                    const auto data = reply.value();
                    if (!data.contains(QStringLiteral("State")) ||
                        !data.contains(QStringLiteral("PrimaryConnectionType"))) replaceEntries({});
                    else {
                        const uint state = data.value(QStringLiteral("State")).toUInt();
                        const auto type = data.value(QStringLiteral("PrimaryConnectionType")).toString();
                        const bool wifi = type == QStringLiteral("802-11-wireless");
                        const bool connected = state >= 50 && state <= 70;
                        const auto icon = !connected ? QStringLiteral("network-disconnect")
                            : wifi ? QStringLiteral("network-wireless")
                            : type == QStringLiteral("802-3-ethernet") ? QStringLiteral("network-wired")
                            : QStringLiteral("network-transmit-receive");
                        const auto title = !connected ? QStringLiteral("Redes: sin conexión activa")
                            : wifi ? QStringLiteral("Redes: conexión Wi-Fi activa")
                                   : QStringLiteral("Redes: conexión activa");
                        QVariantMap entry{
                            {QStringLiteral("provider"), QStringLiteral("native-network")},
                            {QStringLiteral("itemId"), QStringLiteral("network")},
                            {QStringLiteral("service"), service},
                            {QStringLiteral("objectPath"), path},
                            {QStringLiteral("title"), title},
                            {QStringLiteral("iconName"), icon},
                            {QStringLiteral("iconSource"), QStringLiteral("image://smartbar-sni/") + icon},
                            {QStringLiteral("status"), QStringLiteral("Active")}
                        };
                        replaceEntries(QVariantList{entry});
                    }
                }
            }
            if (m_dirty) { m_dirty = false; m_debounce.start(); }
        });
#endif
}

bool NativeNetworkIndicator::openSettings() {
    if (!m_enabled || m_entries.isEmpty()) return false;
    const auto program = QStandardPaths::findExecutable(QStringLiteral("kcmshell6"));
    if (program.isEmpty()) return false;
    const bool started = QProcess::startDetached(program, QStringList{QStringLiteral("kcm_networkmanagement")});
    qInfo() << "SmartBar bandeja: configuración de redes solicitada; inicio=" << started;
    return started;
}
