// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QTimer>
#include <QVariantList>
#include <QVariantMap>
#include <QStringList>
#include "bluetooth_detection_state.h"
#include "manual_recovery_gate.h"

class NativeBluetoothIndicator final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList entries READ entries NOTIFY entriesChanged)
    Q_PROPERTY(QString detectionState READ detectionState NOTIFY detectionStateChanged)
public:
    explicit NativeBluetoothIndicator(bool enabled, QObject *parent = nullptr);
    QVariantList entries() const { return m_entries; }
    QString detectionState() const { return SmartBarBluetooth::stateName(m_detectionState); }
    Q_INVOKABLE bool openSettings();
    Q_INVOKABLE bool requestRecovery();
signals:
    void entriesChanged();
    void detectionStateChanged();
private slots:
    void refresh();
    void scheduleRefresh();
    void propertiesChanged(const QString &, const QVariantMap &, const QStringList &);
private:
    void setDetectionState(SmartBarBluetooth::State state);
    SmartBarBluetooth::State m_detectionState = SmartBarBluetooth::State::Unknown;
    void replaceEntries(const QVariantList &entries);
    bool m_enabled = false;
    bool m_busy = false;
    bool m_dirty = false;
    quint64 m_generation = 0;
    QVariantList m_entries;
    QTimer m_debounce;
    ManualRecoveryGate m_manualRecovery;
};
