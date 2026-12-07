// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QVariantList>
#include <QString>
#include "clipboard_detection_state.h"
class NativeClipboardIndicator final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList entries READ entries NOTIFY entriesChanged)
    Q_PROPERTY(QString detectionState READ detectionState NOTIFY detectionStateChanged)
public:
    explicit NativeClipboardIndicator(bool enabled, QObject *parent = nullptr);
    QVariantList entries() const { return m_entries; }
    QString detectionState() const { return SmartBarClipboard::stateName(m_detectionState); }
    Q_INVOKABLE bool openPopup();
signals:
    void entriesChanged();
    void detectionStateChanged();
private:
    void setOwner(const QString &owner, SmartBarClipboard::State state);
    SmartBarClipboard::State m_detectionState = SmartBarClipboard::State::Unknown;
    QString m_owner;
    QVariantList m_entries;
    quint64 m_generation = 0;
    bool m_pending = false;
};
