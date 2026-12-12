// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QVariantList>
#include <QVariantMap>
#include <QStringList>
#include <QTimer>
#include "network_detection_state.h"
#include "manual_recovery_gate.h"
class NativeNetworkIndicator final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList entries READ entries NOTIFY entriesChanged)
    Q_PROPERTY(QString detectionState READ detectionState NOTIFY detectionStateChanged)
public:
    explicit NativeNetworkIndicator(bool enabled, QObject *parent = nullptr);
    QVariantList entries() const { return m_entries; }
    QString detectionState() const { return SmartBarNetwork::stateName(m_detectionState); }
    Q_INVOKABLE bool openSettings();
    Q_INVOKABLE bool requestRecovery();
signals:
    void entriesChanged();
    void detectionStateChanged();
private slots:
    void refresh();
    void propertiesChanged(const QString &interface, const QVariantMap &, const QStringList &);
private:
    void setDetectionState(SmartBarNetwork::State state);
    SmartBarNetwork::State m_detectionState = SmartBarNetwork::State::Unknown;
    void replaceEntries(const QVariantList &entries);
    bool m_enabled = false;
    bool m_busy = false;
    bool m_dirty = false;
    quint64 m_generation = 0;
    QVariantList m_entries;
    QTimer m_debounce;
    ManualRecoveryGate m_manualRecovery;
};
