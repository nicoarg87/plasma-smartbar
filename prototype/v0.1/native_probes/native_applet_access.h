// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QVariantList>
#include <QHash>
#include <QStringList>
#include "manual_recovery_gate.h"
class NativeAppletAccess final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList entries READ entries NOTIFY entriesChanged)
    Q_PROPERTY(QString volumeDetectionState READ volumeDetectionState NOTIFY volumeDetectionStateChanged)
public:
    explicit NativeAppletAccess(bool enabled, QObject *parent = nullptr);
    QVariantList entries() const { return m_entries; }
    Q_INVOKABLE bool open(const QString &id);
    Q_INVOKABLE bool openVolume();
    QString volumeDetectionState() const { return m_volumeState; }
    Q_INVOKABLE bool requestVolumeRecovery();
signals:
    void entriesChanged();
    void volumeDetectionStateChanged();
private:
    void scan(bool volumeOnly);
    void setVolumeState(const QString &state);
    bool m_enabled = false;
    bool m_recovering = false;
    qsizetype m_volumeIndex = 0;
    QString m_volumeState = QStringLiteral("disabled");
    ManualRecoveryGate m_volumeRecovery;
    QVariantList m_entries;
    QHash<QString, QStringList> m_commands;
};
