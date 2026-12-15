// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QVariantList>
#include <QVariantMap>
#include <QTimer>
#include <QStringList>
class NativeBatteryIndicator final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList entries READ entries NOTIFY entriesChanged)
public:
    explicit NativeBatteryIndicator(bool enabled, QObject *parent = nullptr);
    QVariantList entries() const { return m_entries; }
    Q_INVOKABLE bool openSettings();
    static QVariantList observe(const QVariantMap &properties, QString &state);
signals:
    void entriesChanged();
private slots:
    void refresh();
    void propertiesChanged(const QString &interface, const QVariantMap &, const QStringList &);
private:
    void publish(const QVariantList &entries, const QString &state);
    bool m_enabled = false, m_busy = false, m_dirty = false;
    quint64 m_generation = 0;
    QString m_state;
    QVariantList m_entries;
    QTimer m_debounce;
};
