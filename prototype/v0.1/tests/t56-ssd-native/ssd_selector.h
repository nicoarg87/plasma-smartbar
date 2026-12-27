// SPDX-License-Identifier: MIT
// Private test adapter. Only the pinned, embedded SO policy is evaluated.
// No QObjects, application-supplied scripts, IPC, polling or runtime file loading.
#pragma once

#include "smartbar_t56_so_policy.h"
#include "window.h"
#include "workspace.h"

#include <QJSEngine>
#include <QJSValue>
#include <QMap>
#include <QPointer>
#include <QStringList>

namespace KWin
{
class SmartbarSsdSharedSelector
{
public:
    SmartbarSsdSharedSelector()
    {
        const auto loaded = m_engine.evaluate(QString::fromUtf8(smartbarT56SoPolicy), QStringLiteral("SoledadQuickTaskCycle.js"));
        if (!loaded.isError()) {
            m_next = m_engine.globalObject().property(QStringLiteral("nextWindow"));
        }
    }

    bool ready() const { return m_next.isCallable(); }

    QPointer<Window> select(Window *current, int steps)
    {
        if (!ready() || !current || !steps) return {};
        // A conservative private snapshot: current desktop/activity only,
        // exclude special, skipped and requested/effective fullscreen windows.
        // App identity order here is provisional; SO's actual drawer model is
        // not available in this isolated compositor and is not claimed identical.
        const auto stack = workspace()->stackingOrder();
        if (stack.size() > 512) return {};
        QList<QPointer<Window>> rows;
        QMap<QString, QStringList> groups;
        bool currentFound = false;
        for (Window *window : stack) {
            if (!eligible(window)) continue;
            const QString uuid = window->internalId().toString();
            QString key = window->desktopFileName();
            if (key.isEmpty()) key = window->resourceClass();
            if (key.isEmpty()) key = uuid;
            groups[key].append(uuid);
            rows.append(QPointer<Window>(window));
            currentFound |= window == current;
        }
        if (!currentFound || rows.size() < 2) return {};
        QJSValue jsGroups = m_engine.newArray(uint(groups.size()));
        uint groupIndex = 0;
        for (auto it = groups.cbegin(); it != groups.cend(); ++it) {
            QJSValue group = m_engine.newObject();
            QJSValue ids = m_engine.newArray(uint(it.value().size()));
            for (qsizetype i = 0; i < it.value().size(); ++i) {
                ids.setProperty(uint(i), QJSValue(it.value().at(i)));
            }
            group.setProperty(QStringLiteral("ids"), ids);
            group.setProperty(QStringLiteral("name"), QJSValue(it.key()));
            jsGroups.setProperty(groupIndex++, group);
        }
        QJSValue jsRows = m_engine.newArray(uint(rows.size()));
        for (qsizetype i = 0; i < rows.size(); ++i) {
            if (!rows.at(i)) return {};
            QJSValue row = m_engine.newObject();
            row.setProperty(QStringLiteral("uuid"), QJSValue(rows.at(i)->internalId().toString()));
            row.setProperty(QStringLiteral("row"), QJSValue(int(i)));
            jsRows.setProperty(uint(i), row);
        }
        const auto result = m_next.call({jsGroups, jsRows, QJSValue(current->internalId().toString()), QJSValue(steps)});
        if (result.isError() || !result.isObject()) return {};
        const auto rowValue = result.property(QStringLiteral("row"));
        const auto uuidValue = result.property(QStringLiteral("uuid"));
        if (!rowValue.isNumber() || !uuidValue.isString()) return {};
        const int row = rowValue.toInt();
        if (rowValue.toNumber() != row || row < 0 || row >= rows.size()) return {};
        const auto target = rows.at(row);
        if (!target || !workspace()->stackingOrder().contains(target.data()) ||
            !eligible(target.data()) || target->internalId().toString() != uuidValue.toString()) return {};
        return target;
    }

private:
    static bool eligible(Window *w)
    {
        return w && !w->isDeleted() && w->isClient() && !w->isSpecialWindow() &&
            w->wantsInput() && !w->skipTaskbar() && !w->internalId().isNull() &&
            w->isOnCurrentDesktop() && w->isOnCurrentActivity() &&
            !w->isFullScreen() && !w->isRequestedFullScreen();
    }

    QJSEngine m_engine;
    QJSValue m_next;
};
} // namespace KWin
