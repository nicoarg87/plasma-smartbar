// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QTimer>
#include <QVariantList>
#include <QVariantMap>
#include <QStringList>

class NativeBluetoothIndicator final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList entries READ entries NOTIFY entriesChanged)
public:
    explicit NativeBluetoothIndicator(bool enabled, QObject *parent = nullptr);
    QVariantList entries() const { return m_entries; }
    Q_INVOKABLE bool openSettings();
signals:
    void entriesChanged();
private slots:
    void refresh();
    void scheduleRefresh();
    void propertiesChanged(const QString &, const QVariantMap &, const QStringList &);
private:
    void replaceEntries(const QVariantList &entries);
    bool m_enabled = false;
    bool m_busy = false;
    bool m_dirty = false;
    quint64 m_generation = 0;
    QVariantList m_entries;
    QTimer m_debounce;
};
