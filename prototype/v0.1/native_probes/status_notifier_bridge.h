// Copyright (c) Plasma SmartBar contributors. SPDX-License-Identifier: MIT
#pragma once

#include <QObject>
#include <QTimer>
#include <QVariantList>
#include <QSet>
#include <QString>
#include <QVector>
#include <QVariantMap>
#include <functional>
#include "manual_recovery_gate.h"

class QQuickImageProvider;
QQuickImageProvider *createStatusNotifierIconProvider();

class StatusNotifierBridge final : public QObject {
    Q_OBJECT
    Q_PROPERTY(bool enabled READ enabled CONSTANT)
    Q_PROPERTY(bool available READ available NOTIFY entriesChanged)
    Q_PROPERTY(QString detectionState READ detectionState NOTIFY detectionStateChanged)
    Q_PROPERTY(QVariantList entries READ entries NOTIFY entriesChanged)
public:
    explicit StatusNotifierBridge(bool requested, QObject *parent = nullptr);
    bool enabled() const { return m_enabled; }
    bool available() const { return m_available; }
    QVariantList entries() const { return m_entries; }
    QString detectionState() const { return m_detectionState; }
    Q_INVOKABLE bool requestRecovery();

signals:
    void entriesChanged();
    void detectionStateChanged();

private slots:
    void refresh();
    void scheduleRefresh();
    void watcherItemChanged(const QString &id);
    void itemChanged();
    void itemStatusChanged(const QString &status);

private:
    void setDetectionState(const QString &state);
    QString m_detectionState = QStringLiteral("disabled");
    ManualRecoveryGate m_manualRecovery;
    bool m_enabled = false;
    bool m_available = false;
    QVariantList m_entries;
    QTimer m_refreshTimer;
    QSet<QString> m_connectedSignals;
    quint64 m_revision = 0;
#ifdef SMARTBAR_HAS_DBUS
    struct PendingItem {
        QString service, path, iface;
        QVariantMap fields;
        int remaining = 0;
        QVariantMap entry;
    };
    void readProperty(const QString &service, const QString &path, const QString &iface,
                      const QString &property, std::function<void(QVariant, QString)> completed);
    void readWatcher(int index);
    void beginItems(const QStringList &ids);
    void pumpItems();
    void readItem(int index, int interfaceIndex);
    void finishItem(int index, int interfaceIndex);
    void finishRefresh();
    void publishSnapshot(bool available, const QVariantList &next,
                         const QSet<QString> &desiredConnections);
    bool m_refreshing = false, m_refreshAgain = false, m_snapshotAvailable = false;
    bool m_watcherDetectionError = false;
    quint64 m_membershipRevision = 0, m_snapshotMembershipRevision = 0;
    QVector<PendingItem> m_pendingItems;
    int m_nextItem = 0, m_activeItems = 0;
#endif
};
