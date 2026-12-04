// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QVariantList>
#include <QHash>
#include <QStringList>
class NativeAppletAccess final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList entries READ entries CONSTANT)
public:
    explicit NativeAppletAccess(bool enabled, QObject *parent = nullptr);
    QVariantList entries() const { return m_entries; }
    Q_INVOKABLE bool open(const QString &id);
private:
    QVariantList m_entries;
    QHash<QString, QStringList> m_commands;
};
