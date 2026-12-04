// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QVariantList>
#include <QString>
class NativeClipboardIndicator final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList entries READ entries NOTIFY entriesChanged)
public:
    explicit NativeClipboardIndicator(bool enabled, QObject *parent = nullptr);
    QVariantList entries() const { return m_entries; }
    Q_INVOKABLE bool openPopup();
signals:
    void entriesChanged();
private:
    void setOwner(const QString &owner);
    QString m_owner;
    QVariantList m_entries;
    quint64 m_generation = 0;
    bool m_pending = false;
};
