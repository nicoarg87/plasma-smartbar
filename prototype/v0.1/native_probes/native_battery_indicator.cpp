// SPDX-License-Identifier: MIT
#include "native_battery_indicator.h"
#include <QIcon>
#include <QProcess>
#include <QStandardPaths>
#include <QDebug>
#include <cmath>
#ifdef SMARTBAR_HAS_DBUS
#include <QDBusConnection>
#include <QDBusMessage>
#include <QDBusPendingCallWatcher>
#include <QDBusPendingReply>
#include <QDBusServiceWatcher>
#endif
namespace {
const QString service = QStringLiteral("org.freedesktop.UPower");
const QString path = QStringLiteral("/org/freedesktop/UPower/devices/DisplayDevice");
const QString device = QStringLiteral("org.freedesktop.UPower.Device");
const QString properties = QStringLiteral("org.freedesktop.DBus.Properties");
}
NativeBatteryIndicator::NativeBatteryIndicator(bool enabled, QObject *parent)
    : QObject(parent), m_enabled(enabled) {
#ifdef SMARTBAR_HAS_DBUS
    if (!enabled) { publish({}, QStringLiteral("disabled")); return; }
    auto bus = QDBusConnection::systemBus();
    if (!bus.isConnected()) { publish({}, QStringLiteral("service_unavailable")); return; }
    m_debounce.setSingleShot(true);
    m_debounce.setInterval(150);
    connect(&m_debounce, &QTimer::timeout, this, &NativeBatteryIndicator::refresh);
    auto *watcher = new QDBusServiceWatcher(service, bus, QDBusServiceWatcher::WatchForOwnerChange, this);
    connect(watcher, &QDBusServiceWatcher::serviceOwnerChanged, this,
        [this](const QString &, const QString &, const QString &owner) {
            ++m_generation;
            m_debounce.stop();
            m_dirty = false;
            publish({}, owner.isEmpty() ? QStringLiteral("service_unavailable") : QStringLiteral("unknown"));
            if (!owner.isEmpty()) m_debounce.start();
        });
    bus.connect(service, path, properties, QStringLiteral("PropertiesChanged"),
                this, SLOT(propertiesChanged(QString,QVariantMap,QStringList)));
    QTimer::singleShot(0, this, &NativeBatteryIndicator::refresh);
#else
    publish({}, enabled ? QStringLiteral("dependency_missing") : QStringLiteral("disabled"));
#endif
}
QVariantList NativeBatteryIndicator::observe(const QVariantMap &values, QString &state) {
    state = QStringLiteral("detection_error");
    const auto present = values.value(QStringLiteral("IsPresent"));
    if (present.typeId() != QMetaType::Bool) return {};
    if (!present.toBool()) { state = QStringLiteral("absent"); return {}; }
    const auto type = values.value(QStringLiteral("Type"));
    const auto percent = values.value(QStringLiteral("Percentage"));
    const auto powerState = values.value(QStringLiteral("State"));
    if (type.typeId() != QMetaType::UInt || percent.typeId() != QMetaType::Double ||
        powerState.typeId() != QMetaType::UInt) return {};
    // DisplayDevice is a composite Battery (2) or UPS (3); do not mislabel UPS.
    if (type.toUInt() == 3) { state = QStringLiteral("not_battery"); return {}; }
    if (type.toUInt() != 2 || powerState.toUInt() > 6) return {};
    const double p = percent.toDouble();
    if (!std::isfinite(p) || p < 0 || p > 100) return {};
    const int level = qRound(p);
    const bool charging = powerState.toUInt() == 1;
    const QString status = charging ? QStringLiteral("cargando") :
        powerState.toUInt() == 2 ? QStringLiteral("descargando") :
        powerState.toUInt() == 4 ? QStringLiteral("cargada") : QStringLiteral("estado sin confirmar");
    const int bucket = qBound(0, qRound(p / 10.0) * 10, 100);
    QString icon = QStringLiteral("battery-level-%1%2-symbolic").arg(bucket).arg(charging ? QStringLiteral("-charging") : QString());
    if (!QIcon::hasThemeIcon(icon)) {
        const int step = qBound(0, qRound(p / 20.0) * 20, 100);
        icon = QStringLiteral("battery-%1%2").arg(step, 3, 10, QLatin1Char('0')).arg(charging ? QStringLiteral("-charging") : QString());
    }
    if (!QIcon::hasThemeIcon(icon)) icon = charging ? QStringLiteral("battery-charging") :
        p <= 10 ? QStringLiteral("battery-caution") : p <= 25 ? QStringLiteral("battery-low") :
        p <= 75 ? QStringLiteral("battery-good") : QStringLiteral("battery-full");
    if (!QIcon::hasThemeIcon(icon)) icon = QStringLiteral("battery");
    state = QStringLiteral("present");
    // Preserve the historical local applet identity for saved placement only.
    // Actions are routed explicitly by the host, not by D-Bus object identity.
    return {QVariantMap{
        {QStringLiteral("provider"), QStringLiteral("native-applet")},
        {QStringLiteral("itemId"), QStringLiteral("org.kde.plasma.battery")},
        {QStringLiteral("service"), QStringLiteral("smartbar.local.applet")},
        {QStringLiteral("objectPath"), QStringLiteral("/")},
        {QStringLiteral("title"), QStringLiteral("Batería: %1 % — %2").arg(level).arg(status)},
        {QStringLiteral("iconName"), icon},
        {QStringLiteral("iconSource"), QStringLiteral("image://smartbar-sni/") + icon},
        {QStringLiteral("status"), QStringLiteral("Active")}
    }};
}
void NativeBatteryIndicator::publish(const QVariantList &entries, const QString &state) {
    if (m_state != state) {
        m_state = state;
        qInfo() << "SmartBar bateria: deteccion=" << state;
    }
    if (m_entries != entries) { m_entries = entries; emit entriesChanged(); }
}
void NativeBatteryIndicator::propertiesChanged(const QString &interface, const QVariantMap &, const QStringList &) {
    if (m_enabled && interface == device) m_debounce.start();
}
void NativeBatteryIndicator::refresh() {
#ifdef SMARTBAR_HAS_DBUS
    if (!m_enabled) return;
    if (m_busy) { m_dirty = true; return; }
    m_busy = true;
    const auto generation = m_generation;
    auto message = QDBusMessage::createMethodCall(service, path, properties, QStringLiteral("GetAll"));
    message.setAutoStartService(false);
    message << device;
    auto *pending = new QDBusPendingCallWatcher(QDBusConnection::systemBus().asyncCall(message, 3000), this);
    connect(pending, &QDBusPendingCallWatcher::finished, this,
        [this, generation](QDBusPendingCallWatcher *call) {
            const QDBusPendingReply<QVariantMap> reply = *call;
            call->deleteLater();
            m_busy = false;
            if (generation == m_generation) {
                if (reply.isError()) {
                    const auto name = reply.error().name();
                    publish({}, name == QStringLiteral("org.freedesktop.DBus.Error.ServiceUnknown") ||
                        name == QStringLiteral("org.freedesktop.DBus.Error.NameHasNoOwner")
                        ? QStringLiteral("service_unavailable") : QStringLiteral("detection_error"));
                } else {
                    QString state;
                    const auto entries = observe(reply.value(), state);
                    publish(entries, state);
                }
            }
            if (m_dirty) { m_dirty = false; m_debounce.start(); }
        });
#endif
}
bool NativeBatteryIndicator::openSettings() {
    if (!m_enabled || m_entries.isEmpty()) return false;
    const auto program = QStandardPaths::findExecutable(QStringLiteral("kcmshell6"));
    if (program.isEmpty()) return false;
    const bool started = QProcess::startDetached(program, QStringList{QStringLiteral("kcm_powerdevilprofilesconfig")});
    qInfo() << "SmartBar bateria: configuracion solicitada; inicio=" << started;
    return started;
}
