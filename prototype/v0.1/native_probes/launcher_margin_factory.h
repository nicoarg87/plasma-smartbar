// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QMargins>
#include <QVariant>

// Pure Qt value transport. No window, compositor, settings or input access.
class LauncherMarginFactory final : public QObject
{
    Q_OBJECT
public:
    explicit LauncherMarginFactory(QObject *parent = nullptr) : QObject(parent)
    {
        qRegisterMetaType<QMargins>();
    }

    Q_INVOKABLE QVariant create(int left, int top, int right, int bottom) const
    {
        return QVariant::fromValue(QMargins(left, top, right, bottom));
    }
};
