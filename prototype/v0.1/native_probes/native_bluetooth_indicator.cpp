// SPDX-License-Identifier: MIT
#include "native_bluetooth_indicator.h"
#include <QProcess>
#include <QStandardPaths>
#include <QDebug>
#ifdef SMARTBAR_HAS_DBUS
#include <QDBusConnection>
#include <QDBusMessage>
#include <QDBusPendingCallWatcher>
#include <QDBusServiceWatcher>
#include <QDBusArgument>
#include <QDBusObjectPath>
#endif

namespace {
const QString service = QStringLiteral("org.bluez");
const QString adapter = QStringLiteral("org.bluez.Adapter1");
const QString device = QStringLiteral("org.bluez.Device1");
const QString manager = QStringLiteral("org.freedesktop.DBus.ObjectManager");
}

NativeBluetoothIndicator::NativeBluetoothIndicator(bool enabled, QObject *parent)
    : QObject(parent), m_enabled(enabled) {
#ifdef SMARTBAR_HAS_DBUS
    if (!m_enabled) return;
    auto bus = QDBusConnection::systemBus();
    m_debounce.setSingleShot(true);
    m_debounce.setInterval(200);
    connect(&m_debounce, &QTimer::timeout, this, &NativeBluetoothIndicator::refresh);
    auto *watcher = new QDBusServiceWatcher(service, bus,
        QDBusServiceWatcher::WatchForOwnerChange, this);
    connect(watcher, &QDBusServiceWatcher::serviceOwnerChanged, this,
        [this](const QString &, const QString &, const QString &owner) {
            ++m_generation;
            replaceEntries({});
            if (!owner.isEmpty()) scheduleRefresh();
        });
    bus.connect(service, QStringLiteral("/"), manager, QStringLiteral("InterfacesAdded"),
        this, SLOT(scheduleRefresh()));
    bus.connect(service, QStringLiteral("/"), manager, QStringLiteral("InterfacesRemoved"),
        this, SLOT(scheduleRefresh()));
    bus.connect(service, QString(), QStringLiteral("org.freedesktop.DBus.Properties"),
        QStringLiteral("PropertiesChanged"), this, SLOT(propertiesChanged(QString,QVariantMap,QStringList)));
    QTimer::singleShot(0, this, &NativeBluetoothIndicator::refresh);
#endif
}
void NativeBluetoothIndicator::replaceEntries(const QVariantList &entries) {
    if (m_entries == entries) return;
    m_entries = entries;
    emit entriesChanged();
}
void NativeBluetoothIndicator::scheduleRefresh() {
    if (m_enabled && !m_debounce.isActive()) m_debounce.start();
}
void NativeBluetoothIndicator::propertiesChanged(const QString &iface, const QVariantMap &changed,
                                                  const QStringList &invalidated) {
    const auto key = iface == adapter ? QStringLiteral("Powered")
        : iface == device ? QStringLiteral("Connected") : QString();
    if (!key.isEmpty() && (changed.contains(key) || invalidated.contains(key))) scheduleRefresh();
}
void NativeBluetoothIndicator::refresh() {
#ifdef SMARTBAR_HAS_DBUS
    if (!m_enabled) return;
    if (m_busy) { m_dirty = true; return; }
    m_busy = true;
    const auto generation = m_generation;
    auto message = QDBusMessage::createMethodCall(service, QStringLiteral("/"), manager,
        QStringLiteral("GetManagedObjects"));
    message.setAutoStartService(false);
    auto *pending = new QDBusPendingCallWatcher(QDBusConnection::systemBus().asyncCall(message, 3000), this);
    connect(pending, &QDBusPendingCallWatcher::finished, this,
        [this, generation](QDBusPendingCallWatcher *call) {
            const auto reply = call->reply();
            call->deleteLater();
            m_busy = false;
            if (generation == m_generation) {
                bool present = false, powered = false, connected = false;
                if (reply.type() == QDBusMessage::ReplyMessage && reply.arguments().size() == 1 &&
                    reply.signature() == QStringLiteral("a{oa{sa{sv}}}")) {
                    // Solo conservar booleanos agregados; no nombres, direcciones ni datos de dispositivos.
                    const auto objects = qvariant_cast<QDBusArgument>(reply.arguments().first());
                    objects.beginMap();
                    while (!objects.atEnd()) {
                        objects.beginMapEntry();
                        QDBusObjectPath objectPath;
                        objects >> objectPath;
                        objects.beginMap();
                        while (!objects.atEnd()) {
                            objects.beginMapEntry();
                            QString iface;
                            QVariantMap props;
                            objects >> iface >> props;
                            objects.endMapEntry();
                            if (iface == adapter && props.contains(QStringLiteral("Powered"))) {
                                present = true;
                                powered = powered || props.value(QStringLiteral("Powered")).toBool();
                            }
                            if (iface == device)
                                connected = connected || props.value(QStringLiteral("Connected")).toBool();
                        }
                        objects.endMap();
                        objects.endMapEntry();
                    }
                    objects.endMap();
                }
                if (!present) replaceEntries({});
                else {
                    const auto icon = powered ? (connected ? QStringLiteral("smartbar-bluetooth-connected")
                        : QStringLiteral("smartbar-bluetooth-on")) : QStringLiteral("smartbar-bluetooth-off");
                    const auto title = !powered ? QStringLiteral("Bluetooth: apagado")
                        : connected ? QStringLiteral("Bluetooth: dispositivo conectado")
                                    : QStringLiteral("Bluetooth: encendido");
                    replaceEntries(QVariantList{QVariantMap{
                        {QStringLiteral("provider"), QStringLiteral("native-bluetooth")},
                        {QStringLiteral("itemId"), QStringLiteral("bluetooth")},
                        {QStringLiteral("service"), service},
                        {QStringLiteral("objectPath"), QStringLiteral("/")},
                        {QStringLiteral("title"), title},
                        {QStringLiteral("iconName"), icon},
                        {QStringLiteral("iconSource"), QStringLiteral("image://smartbar-sni/") + icon},
                        {QStringLiteral("status"), QStringLiteral("Active")}
                    }});
                }
            }
            if (m_dirty) { m_dirty = false; scheduleRefresh(); }
        });
#endif
}
bool NativeBluetoothIndicator::openSettings() {
    if (!m_enabled || m_entries.isEmpty()) return false;
    const auto program = QStandardPaths::findExecutable(QStringLiteral("kcmshell6"));
    if (program.isEmpty()) return false;
    const bool started = QProcess::startDetached(program, QStringList{QStringLiteral("kcm_bluetooth")});
    qInfo() << "SmartBar bandeja: configuración Bluetooth solicitada; inicio=" << started;
    return started;
}
