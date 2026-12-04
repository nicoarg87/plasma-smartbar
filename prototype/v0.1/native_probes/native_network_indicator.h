// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QVariantList>
#include <QVariantMap>
#include <QStringList>
#include <QTimer>
class NativeNetworkIndicator final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList entries READ entries NOTIFY entriesChanged)
public:
    explicit NativeNetworkIndicator(bool enabled, QObject *parent = nullptr);
    QVariantList entries() const { return m_entries; }
    Q_INVOKABLE bool openSettings();
signals:
    void entriesChanged();
private slots:
    void refresh();
    void propertiesChanged(const QString &interface, const QVariantMap &, const QStringList &);
private:
    void replaceEntries(const QVariantList &entries);
    bool m_enabled = false;
    bool m_busy = false;
    bool m_dirty = false;
    quint64 m_generation = 0;
    QVariantList m_entries;
    QTimer m_debounce;
};
