// SPDX-License-Identifier: MIT
#include "native_clipboard_indicator.h"
#include <QVariantMap>
#include <QDebug>
#ifdef SMARTBAR_HAS_DBUS
#include <QDBusConnection>
#include <QDBusMessage>
#include <QDBusServiceWatcher>
#include <QDBusPendingCallWatcher>
#include <QDBusPendingReply>
#endif
namespace {
const QString service = QStringLiteral("org.kde.klipper");
const QString path = QStringLiteral("/klipper");
}
NativeClipboardIndicator::NativeClipboardIndicator(bool enabled, QObject *parent) : QObject(parent) {
#ifdef SMARTBAR_HAS_DBUS
    if (!enabled) { setOwner({},SmartBarClipboard::State::Disabled); return; }
    auto bus = QDBusConnection::sessionBus();
    if (!bus.isConnected()) { setOwner({},SmartBarClipboard::State::DetectionError); return; }
    auto *watcher = new QDBusServiceWatcher(service, bus, QDBusServiceWatcher::WatchForOwnerChange, this);
    connect(watcher, &QDBusServiceWatcher::serviceOwnerChanged, this,
        [this](const QString &, const QString &, const QString &owner) {
            ++m_generation;
            m_pending = false;
            setOwner(owner,owner.isEmpty() ? SmartBarClipboard::State::ServiceUnavailable
                : SmartBarClipboard::State::Present);
        });
    auto msg = QDBusMessage::createMethodCall(QStringLiteral("org.freedesktop.DBus"),
        QStringLiteral("/org/freedesktop/DBus"), QStringLiteral("org.freedesktop.DBus"), QStringLiteral("GetNameOwner"));
    msg << service;
    const auto generation = m_generation;
    auto *pending = new QDBusPendingCallWatcher(bus.asyncCall(msg, 3000), this);
    connect(pending, &QDBusPendingCallWatcher::finished, this, [this,generation](QDBusPendingCallWatcher *call) {
        const QDBusPendingReply<QString> reply = *call;
        call->deleteLater();
        if (generation == m_generation) {
            if (reply.isError()) setOwner({},SmartBarClipboard::errorState(reply.error().name()));
            else setOwner(reply.value(),SmartBarClipboard::State::Present);
        }
    });
#else
    setOwner({},enabled ? SmartBarClipboard::State::ServiceUnavailable : SmartBarClipboard::State::Disabled);
#endif
}
void NativeClipboardIndicator::setOwner(const QString &owner, SmartBarClipboard::State state) {
    if (state==SmartBarClipboard::State::Present && !SmartBarClipboard::validOwner(owner))
        state=SmartBarClipboard::State::DetectionError;
    m_owner = state==SmartBarClipboard::State::Present ? owner : QString();
    QVariantList next;
    if (!m_owner.isEmpty()) next.append(QVariantMap{
        {QStringLiteral("provider"), QStringLiteral("native-clipboard")},
        {QStringLiteral("itemId"), QStringLiteral("clipboard")},
        {QStringLiteral("service"), service},
        {QStringLiteral("objectPath"), path},
        {QStringLiteral("title"), QStringLiteral("Portapapeles")},
        {QStringLiteral("iconName"), QStringLiteral("edit-paste")},
        {QStringLiteral("iconSource"), QStringLiteral("image://smartbar-sni/edit-paste")},
        {QStringLiteral("status"), QStringLiteral("Active")}
    });
    const bool changed = state != m_detectionState;
    m_detectionState = state;
    if (next != m_entries) { m_entries = next; emit entriesChanged(); }
    if (changed) {
        // Solo estado agregado; no registrar propietario, contenido ni historial.
        qInfo() << "SmartBar portapapeles: deteccion=" << detectionState();
        emit detectionStateChanged();
    }
}
bool NativeClipboardIndicator::openPopup() {
#ifdef SMARTBAR_HAS_DBUS
    if (m_owner.isEmpty() || m_pending) return false;
    auto msg = QDBusMessage::createMethodCall(m_owner, path,
        QStringLiteral("org.kde.klipper.klipper"), QStringLiteral("showKlipperPopupMenu"));
    msg.setAutoStartService(false);
    m_pending = true;
    const auto generation = m_generation;
    auto *pending = new QDBusPendingCallWatcher(QDBusConnection::sessionBus().asyncCall(msg, 3000), this);
    connect(pending, &QDBusPendingCallWatcher::finished, this, [this,generation](QDBusPendingCallWatcher *call) {
        if (generation == m_generation) {
            m_pending = false;
            qInfo() << "SmartBar portapapeles: respuesta KDE válida=" << (call->reply().type() == QDBusMessage::ReplyMessage);
        }
        call->deleteLater();
    });
    return true;
#else
    return false;
#endif
}
