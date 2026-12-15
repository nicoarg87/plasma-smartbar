// Copyright (c) Plasma SmartBar contributors. SPDX-License-Identifier: MIT
// Observador SNI experimental. Solo consulta propiedades y señales D-Bus.
// NO registra hosts/watchers, no ejecuta Activate ni ContextMenu, no toca KDE.
#include "status_notifier_bridge.h"
#include "sni_icon_pixmap.h"
#include <QGuiApplication>
#include <QIcon>
#include <QDebug>
#include <QPixmap>
#include <QPainter>
#include <QPolygonF>
#include <QQuickImageProvider>
#include <QRegularExpression>
#include <QStringList>
#include <QUrl>
#include <QVariantMap>

#ifdef SMARTBAR_HAS_DBUS
#include <QDBusConnection>
#include <QDBusMessage>
#include <QDBusPendingCallWatcher>
#include <QDBusPendingReply>
#include <QDBusVariant>
#include <QDBusArgument>
#include <utility>
#include <QDBusServiceWatcher>
#endif

class StatusNotifierIconProvider final : public QQuickImageProvider {
public:
    StatusNotifierIconProvider() : QQuickImageProvider(QQuickImageProvider::Pixmap) {}
    QPixmap requestPixmap(const QString &id, QSize *size, const QSize &requestedSize) override {
        // No tratar el identificador de imagen como ruta de archivo o URL.
        const QString name = QUrl::fromPercentEncoding(id.section(QLatin1Char('?'), 0, 0).toUtf8());
        static const QRegularExpression safe(QStringLiteral(R"(^[A-Za-z0-9_+-][A-Za-z0-9_.+-]{0,127}$)"));
        const int px = requestedSize.width() > 0 && requestedSize.height() > 0
            ? qBound(16, qMin(requestedSize.width(), requestedSize.height()), 64)
            : 24;
        const QSize requested(px, px);
        if (size) *size = requested;
        const QString iconName = safe.match(name).hasMatch() ? name
                                                             : QStringLiteral("application-x-executable");
        // Native Bluetooth: theme aliases first, then a local vector glyph.
        if (iconName == QStringLiteral("smartbar-bluetooth-off") ||
            iconName == QStringLiteral("smartbar-bluetooth-on") ||
            iconName == QStringLiteral("smartbar-bluetooth-connected")) {
            const bool off = iconName.endsWith(QStringLiteral("-off"));
            const bool connected = iconName.endsWith(QStringLiteral("-connected"));
            const QStringList candidates = off
                ? QStringList{QStringLiteral("network-bluetooth-inactive"), QStringLiteral("bluetooth-disabled")}
                : connected
                    ? QStringList{QStringLiteral("network-bluetooth-activated"), QStringLiteral("bluetooth-active"), QStringLiteral("network-bluetooth")}
                    : QStringList{QStringLiteral("network-bluetooth"), QStringLiteral("bluetooth")};
            for (const auto &candidate : candidates) {
                const auto themed = QIcon::fromTheme(candidate);
                if (!themed.isNull()) {
                    const auto pixmap = themed.pixmap(requested);
                    if (!pixmap.isNull()) return pixmap;
                }
            }
            QPixmap fallback(requested);
            fallback.fill(Qt::transparent);
            QPainter painter(&fallback);
            painter.setRenderHint(QPainter::Antialiasing);
            painter.scale(px / 24.0, px / 24.0);
            const QColor color = off ? QColor(150, 150, 150) : QColor(220, 220, 220);
            painter.setPen(QPen(color, 1.8, Qt::SolidLine, Qt::RoundCap, Qt::RoundJoin));
            painter.drawLine(QPointF(12, 3), QPointF(12, 21));
            painter.drawPolyline(QPolygonF{QPointF(12, 3), QPointF(18, 8), QPointF(6, 17)});
            painter.drawPolyline(QPolygonF{QPointF(12, 21), QPointF(18, 16), QPointF(6, 7)});
            if (off) painter.drawLine(QPointF(4, 4), QPointF(20, 20));
            if (connected) {
                painter.setBrush(color);
                painter.drawEllipse(QPointF(21, 12), 1.3, 1.3);
            }
            painter.end();
            return fallback;
        }
        QIcon icon = QIcon::fromTheme(iconName);
        if (icon.isNull()) icon = QIcon::fromTheme(QStringLiteral("application-x-executable"));
        return icon.pixmap(requested);
    }
};

QQuickImageProvider *createStatusNotifierIconProvider() {
    return new StatusNotifierIconProvider();
}

#ifdef SMARTBAR_HAS_DBUS
namespace {
const QStringList watchers() {
    return {QStringLiteral("org.kde.StatusNotifierWatcher"),
            QStringLiteral("org.freedesktop.StatusNotifierWatcher")};
}
bool parseItem(const QString &raw, QString *service, QString *objectPath) {
    if (raw.isEmpty() || raw.size() > 512) return false;
    const qsizetype slash = raw.indexOf(QLatin1Char('/'));
    *service = slash == -1 ? raw : raw.left(slash);
    *objectPath = slash == -1 ? QStringLiteral("/StatusNotifierItem") : raw.mid(slash);
    static const QRegularExpression validService(
        QStringLiteral(R"(^(?:(?:[A-Za-z_][A-Za-z0-9_-]*\.)+[A-Za-z_][A-Za-z0-9_-]*|:[0-9]+(?:\.[0-9]+)+)$)"));
    static const QRegularExpression validPath(
        QStringLiteral(R"(^/(?:[A-Za-z0-9_]+(?:/[A-Za-z0-9_]+)*)?$)"));
    return service->size() <= 255 && validService.match(*service).hasMatch() &&
           validPath.match(*objectPath).hasMatch();
}
QString clean(const QString &value) {
    QString result = value.left(128);
    for (qsizetype i = 0; i < result.size(); ++i) {
        const QChar ch = result.at(i);
        if (ch.isNull() || (ch.isSpace() && ch != QLatin1Char(' ')))
            result[i] = QLatin1Char(' ');
    }
    return result;
}
QString iconUrl(const QString &name, quint64 revision) {
    static const QRegularExpression safe(QStringLiteral(R"(^[A-Za-z0-9_+-][A-Za-z0-9_.+-]{0,127}$)"));
    if (!safe.match(name).hasMatch()) return QString();
    return QStringLiteral("image://smartbar-sni/") +
        QString::fromLatin1(QUrl::toPercentEncoding(name)) +
        QStringLiteral("?v=") + QString::number(revision);
}
QString pixmapUrl(const QVariant &value) {
    if (value.metaType().id() != qMetaTypeId<QDBusArgument>()) return {};
    const auto array = value.value<QDBusArgument>();
    if (array.currentSignature() != QStringLiteral("a(iiay)")) return {};
    QImage best;
    int count = 0;
    array.beginArray();
    while (!array.atEnd()) {
        if (++count > 16) return {};
        int width = 0, height = 0;
        QByteArray bytes;
        array.beginStructure();
        array >> width >> height >> bytes;
        array.endStructure();
        const auto candidate = SmartBarSniIcon::decode(width, height, bytes);
        if (!candidate.isNull() && (best.isNull() ||
            candidate.width() * candidate.height() > best.width() * best.height()))
            best = candidate;
    }
    array.endArray();
    return SmartBarSniIcon::pngUrl(best);
}
} // namespace
#endif

StatusNotifierBridge::StatusNotifierBridge(bool requested, QObject *parent)
    : QObject(parent) {
#ifdef SMARTBAR_HAS_DBUS
    m_enabled = requested && QDBusConnection::sessionBus().isConnected();
    if (requested) setDetectionState(m_enabled ? QStringLiteral("unknown") : QStringLiteral("service_unavailable"));
#else
    if (requested) setDetectionState(QStringLiteral("dependency_missing"));
#endif
    m_refreshTimer.setSingleShot(true);
    m_refreshTimer.setInterval(120);
    connect(&m_refreshTimer, &QTimer::timeout, this, &StatusNotifierBridge::refresh);

#ifdef SMARTBAR_HAS_DBUS
    if (!m_enabled) return;
    QDBusConnection bus = QDBusConnection::sessionBus();
    auto *ownerWatcher = new QDBusServiceWatcher(QString(), bus,
                             QDBusServiceWatcher::WatchForOwnerChange, this);
    connect(ownerWatcher, &QDBusServiceWatcher::serviceOwnerChanged,
            this, [this](const QString &, const QString &, const QString &) {
                ++m_membershipRevision;
                scheduleRefresh();
            });
    for (const QString &watcherName : watchers()) {
        ownerWatcher->addWatchedService(watcherName);
        bus.connect(watcherName, QStringLiteral("/StatusNotifierWatcher"), watcherName,
                    QStringLiteral("StatusNotifierItemRegistered"),
                    this, SLOT(watcherItemChanged(QString)));
        bus.connect(watcherName, QStringLiteral("/StatusNotifierWatcher"), watcherName,
                    QStringLiteral("StatusNotifierItemUnregistered"),
                    this, SLOT(watcherItemChanged(QString)));
    }
    QTimer::singleShot(0, this, &StatusNotifierBridge::refresh);
#endif
}

void StatusNotifierBridge::setDetectionState(const QString &state) {
    if (m_detectionState == state) return;
    m_detectionState = state;
    qInfo() << "SmartBar SNI: deteccion=" << state;
    emit detectionStateChanged();
}

bool StatusNotifierBridge::requestRecovery() {
#ifdef SMARTBAR_HAS_DBUS
    if (!m_enabled || !m_manualRecovery.accept(
            m_detectionState == QStringLiteral("detection_error"),
            m_refreshing || m_refreshAgain || m_refreshTimer.isActive())) return false;
    qInfo() << "SmartBar SNI: reconsulta manual solicitada";
    refresh();
    return true;
#else
    return false;
#endif
}

void StatusNotifierBridge::scheduleRefresh() {
    if (m_enabled) m_refreshTimer.start();
}
void StatusNotifierBridge::watcherItemChanged(const QString &) {
#ifdef SMARTBAR_HAS_DBUS
    ++m_membershipRevision;
#endif
    scheduleRefresh();
}
void StatusNotifierBridge::itemChanged() {
    scheduleRefresh();
}
void StatusNotifierBridge::itemStatusChanged(const QString &) {
    scheduleRefresh();
}

void StatusNotifierBridge::refresh() {
#ifdef SMARTBAR_HAS_DBUS
    if (!m_enabled) return;
    if (m_refreshing) { m_refreshAgain = true; return; }
    m_refreshing = true;
    m_refreshAgain = false;
    m_snapshotMembershipRevision = m_membershipRevision;
    m_snapshotAvailable = false;
    m_watcherDetectionError = false;
    m_pendingItems.clear();
    m_nextItem = m_activeItems = 0;
    readWatcher(0);
#endif
}

#ifdef SMARTBAR_HAS_DBUS
void StatusNotifierBridge::readProperty(const QString &service, const QString &path,
    const QString &iface, const QString &property, std::function<void(QVariant, QString)> completed) {
    // No introspección ni espera síncrona. Solo Properties.Get de los campos
    // conocidos; IconPixmap se consulta solo como alternativa acotada al nombre.
    // No se consulta GetAll ni se habilitan acciones remotas.
    auto bus = QDBusConnection::sessionBus();
    auto message = QDBusMessage::createMethodCall(service, path,
        QStringLiteral("org.freedesktop.DBus.Properties"), QStringLiteral("Get"));
    message.setAutoStartService(false);
    message << iface << property;
    auto *pending = new QDBusPendingCallWatcher(bus.asyncCall(message, 750), this);
    connect(pending, &QDBusPendingCallWatcher::finished, this,
            [completed = std::move(completed)](QDBusPendingCallWatcher *call) {
        QDBusPendingReply<QDBusVariant> reply = *call;
        const QVariant value = reply.isError() ? QVariant{} : reply.value().variant();
        const QString errorName = reply.isError() ? reply.error().name() : QString();
        call->deleteLater();
        completed(value, errorName);
    });
}

void StatusNotifierBridge::readWatcher(int index) {
    const auto names = watchers();
    if (m_snapshotMembershipRevision != m_membershipRevision || index >= names.size()) {
        finishRefresh();
        return;
    }
    const auto name = names.at(index);
    readProperty(name, QStringLiteral("/StatusNotifierWatcher"), name,
                 QStringLiteral("RegisteredStatusNotifierItems"),
                 [this, index](const QVariant &value, const QString &errorName) {
        if (m_snapshotMembershipRevision != m_membershipRevision) { finishRefresh(); return; }
        if (value.metaType().id() != QMetaType::QStringList) {
            // Only these explicit bus errors establish absence of a name.
            if (errorName != QStringLiteral("org.freedesktop.DBus.Error.ServiceUnknown") &&
                errorName != QStringLiteral("org.freedesktop.DBus.Error.NameHasNoOwner"))
                m_watcherDetectionError = true;
            readWatcher(index + 1);
            return;
        }
        m_snapshotAvailable = true;
        beginItems(value.toStringList());
    });
}

void StatusNotifierBridge::beginItems(const QStringList &ids) {
    QSet<QString> seen;
    const int limit = qMin(ids.size(), qsizetype(32));
    for (int i = 0; i < limit; ++i) {
        QString service, path;
        if (!parseItem(ids.at(i), &service, &path)) continue;
        const auto key = service + QLatin1Char('|') + path;
        if (seen.contains(key)) continue;
        seen.insert(key);
        PendingItem item;
        item.service = service;
        item.path = path;
        m_pendingItems.append(item);
    }
    pumpItems();
}

void StatusNotifierBridge::pumpItems() {
    // Cuatro ítems simultáneos, cuatro lecturas por ítem: máximo 16 pendientes.
    // Mantener el orden del watcher aunque las respuestas lleguen desordenadas.
    if (m_snapshotMembershipRevision != m_membershipRevision) {
        if (m_activeItems == 0) finishRefresh();
        return;
    }
    while (m_activeItems < 4 && m_nextItem < m_pendingItems.size()) {
        const int index = m_nextItem++;
        ++m_activeItems;
        readItem(index, 0);
    }
    if (m_activeItems == 0) finishRefresh();
}

void StatusNotifierBridge::readItem(int index, int interfaceIndex) {
    auto &item = m_pendingItems[index];
    const QString iface = interfaceIndex == 0
        ? QStringLiteral("org.kde.StatusNotifierItem")
        : QStringLiteral("org.freedesktop.StatusNotifierItem");
    const QStringList fields{QStringLiteral("Id"), QStringLiteral("Title"),
                             QStringLiteral("Status"), QStringLiteral("IconName")};
    item.iface = iface;
    item.fields.clear();
    item.remaining = fields.size();
    for (const auto &field : fields) {
        readProperty(item.service, item.path, iface, field,
                     [this, index, interfaceIndex, field](const QVariant &value, const QString &) {
            auto &current = m_pendingItems[index];
            if (value.metaType().id() == QMetaType::QString)
                current.fields.insert(field, value);
            if (--current.remaining == 0) finishItem(index, interfaceIndex);
        });
    }
}

void StatusNotifierBridge::finishItem(int index, int interfaceIndex) {
    auto &item = m_pendingItems[index];
    if (m_snapshotMembershipRevision == m_membershipRevision) {
        const QString id = item.fields.value(QStringLiteral("Id")).toString();
        const QString title = item.fields.value(QStringLiteral("Title")).toString();
        const QString status = item.fields.value(QStringLiteral("Status")).toString();
        const QString iconName = item.fields.value(QStringLiteral("IconName")).toString();
        if (id.isEmpty() && title.isEmpty() && iconName.isEmpty()) {
            if (interfaceIndex == 0) { readItem(index, 1); return; }
        } else {
            item.entry.insert(QStringLiteral("itemId"), id.size() <= 255 ? id : QString());
            item.entry.insert(QStringLiteral("service"), item.service);
            item.entry.insert(QStringLiteral("objectPath"), item.path);
            item.entry.insert(QStringLiteral("title"), clean(title.isEmpty() ? id : title));
            item.entry.insert(QStringLiteral("status"), clean(status));
            item.entry.insert(QStringLiteral("iconName"), iconName.left(128));
            const auto named = iconUrl(iconName, m_revision + 1);
            item.entry.insert(QStringLiteral("iconSource"), named);
            // Only one extra request for this item, after its four reads ended.
            // Keep the existing maximum of four concurrent items / 16 calls.
            const bool unresolved = named.isEmpty() ||
                (qobject_cast<QGuiApplication *>(QCoreApplication::instance()) &&
                 !QIcon::hasThemeIcon(iconName));
            if (unresolved) {
                readProperty(item.service, item.path, item.iface, QStringLiteral("IconPixmap"),
                    [this, index](const QVariant &value, const QString &) {
                        if (m_snapshotMembershipRevision == m_membershipRevision) {
                            const auto image = pixmapUrl(value);
                            m_pendingItems[index].entry.insert(QStringLiteral("iconSource"), image);
                        }
                        --m_activeItems;
                        pumpItems();
                    });
                return;
            }
        }
    }
    --m_activeItems;
    pumpItems();
}

void StatusNotifierBridge::finishRefresh() {
    const bool stale = m_snapshotMembershipRevision != m_membershipRevision;
    if (!stale) {
        QVariantList next;
        QSet<QString> desiredConnections;
        for (const auto &item : m_pendingItems) {
            if (item.entry.isEmpty()) continue;
            next.append(item.entry);
            desiredConnections.insert(item.service + QLatin1Char('|') + item.path
                                      + QLatin1Char('|') + item.iface);
        }
        ++m_revision;
        publishSnapshot(m_snapshotAvailable, next, desiredConnections);
        setDetectionState(m_snapshotAvailable ? QStringLiteral("present") :
            m_watcherDetectionError ? QStringLiteral("detection_error") : QStringLiteral("service_unavailable"));
    }
    m_pendingItems.clear();
    m_refreshing = false;
    if (stale || m_refreshAgain) m_refreshTimer.start();
    m_refreshAgain = false;
}

void StatusNotifierBridge::publishSnapshot(bool available, const QVariantList &next,
    const QSet<QString> &desiredConnections) {
    QDBusConnection bus = QDBusConnection::sessionBus();
    // Suscribirse solo a los emisores vivos. Sin consultas periódicas.
    for (const QString &signalKey : desiredConnections) {
        if (m_connectedSignals.contains(signalKey)) continue;
        const QStringList parts = signalKey.split(QLatin1Char('|'));
        if (parts.size() != 3) continue;
        const QString &service = parts.at(0), &objectPath = parts.at(1), &iface = parts.at(2);
        bus.connect(service, objectPath, iface, QStringLiteral("NewIcon"),
                    this, SLOT(itemChanged()));
        bus.connect(service, objectPath, iface, QStringLiteral("NewAttentionIcon"),
                    this, SLOT(itemChanged()));
        bus.connect(service, objectPath, iface, QStringLiteral("NewTitle"),
                    this, SLOT(itemChanged()));
        bus.connect(service, objectPath, iface, QStringLiteral("NewStatus"),
                    this, SLOT(itemStatusChanged(QString)));
        m_connectedSignals.insert(signalKey);
    }
    for (const QString &old : m_connectedSignals - desiredConnections) {
        const QStringList parts = old.split(QLatin1Char('|'));
        if (parts.size() != 3) continue;
        const QString &service = parts.at(0), &objectPath = parts.at(1), &iface = parts.at(2);
        bus.disconnect(service, objectPath, iface, QStringLiteral("NewIcon"),
                       this, SLOT(itemChanged()));
        bus.disconnect(service, objectPath, iface, QStringLiteral("NewAttentionIcon"),
                       this, SLOT(itemChanged()));
        bus.disconnect(service, objectPath, iface, QStringLiteral("NewTitle"),
                       this, SLOT(itemChanged()));
        bus.disconnect(service, objectPath, iface, QStringLiteral("NewStatus"),
                       this, SLOT(itemStatusChanged(QString)));
    }
    m_connectedSignals = desiredConnections;
    // El número de versión en iconSource fuerza la actualización al recibir NewIcon.
    if (m_available != available || m_entries != next) {
        m_available = available;
        m_entries = next;
        emit entriesChanged();
    }
}
#endif
