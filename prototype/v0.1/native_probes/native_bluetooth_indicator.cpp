// SPDX-License-Identifier: MIT
#include "native_bluetooth_indicator.h"
#include <QMetaType>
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
    if (!m_enabled) { setDetectionState(SmartBarBluetooth::State::Disabled); return; }
    auto bus = QDBusConnection::systemBus();
    m_debounce.setSingleShot(true);
    m_debounce.setInterval(200);
    connect(&m_debounce, &QTimer::timeout, this, &NativeBluetoothIndicator::refresh);
    auto *watcher = new QDBusServiceWatcher(service, bus,
        QDBusServiceWatcher::WatchForOwnerChange, this);
    connect(watcher, &QDBusServiceWatcher::serviceOwnerChanged, this,
        [this](const QString &, const QString &, const QString &owner) {
            ++m_generation;
            setDetectionState(owner.isEmpty() ? SmartBarBluetooth::State::ServiceUnavailable
                : SmartBarBluetooth::State::Unknown);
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
#else
    setDetectionState(m_enabled ? SmartBarBluetooth::State::ServiceUnavailable
        : SmartBarBluetooth::State::Disabled);
#endif
}
void NativeBluetoothIndicator::setDetectionState(SmartBarBluetooth::State state) {
    if (m_detectionState == state) return;
    m_detectionState = state;
    // Solo estado agregado; sin nombres, direcciones ni mensajes privados de D-Bus.
    qInfo() << "SmartBar Bluetooth: deteccion=" << detectionState();
    emit detectionStateChanged();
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
                SmartBarBluetooth::Observation observed;
                auto state = SmartBarBluetooth::State::DetectionError;
                if (reply.type() == QDBusMessage::ReplyMessage && reply.arguments().size() == 1 &&
                    reply.signature() == QStringLiteral("a{oa{sa{sv}}}") &&
                    reply.arguments().first().metaType() == QMetaType::fromType<QDBusArgument>()) {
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
                            observed.observe(iface, props);
                        }
                        objects.endMap();
                        objects.endMapEntry();
                    }
                    objects.endMap();
                    state = observed.state();
                } else if (reply.type() == QDBusMessage::ErrorMessage) {
                    state = SmartBarBluetooth::errorState(reply.errorName());
                }
                setDetectionState(state);
                // Sin un estado actual acreditado no mostrar un indicador engañoso.
                if (state != SmartBarBluetooth::State::Present) replaceEntries({});
                else {
                    const bool powered = observed.powered, connected = observed.connected;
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
bool NativeBluetoothIndicator::requestRecovery() {
#ifdef SMARTBAR_HAS_DBUS
    if (!m_enabled || !m_manualRecovery.accept(
            m_detectionState == SmartBarBluetooth::State::DetectionError,
            m_busy || m_dirty || m_debounce.isActive())) return false;
    qInfo() << "SmartBar Bluetooth: reconsulta manual solicitada";
    refresh();
    return true;
#else
    return false;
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
