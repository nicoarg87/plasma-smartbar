// SPDX-License-Identifier: MIT
// Private test adapter. Only the pinned, embedded SO policy is evaluated.
// No QObjects, application-supplied scripts, IPC, polling or runtime file loading.
#pragma once

#include "smartbar_t56_so_policy.h"
#include "window.h"
#include "workspace.h"

#include <QJSEngine>
#include <QJSValue>
#include <QHash>
#include <QJsonArray>
#include <QJsonObject>
#include <QMap>
#include <QPointer>
#include <QSet>
#include <QStringList>
#include <QUuid>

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

    // The producer supplies order only. Never trust its row as a KWin index,
    // its claimed eligibility, its spelling of UUIDs, or an activation command.
    // No transport is registered here. The caller must be the native owner.
    QPointer<Window> selectOrdered(Window *current, int steps, const QJsonObject &snapshot)
    {
        constexpr int limit = 512;
        if (!ready() || !current || !steps || !eligible(current) ||
            snapshot.size() != 2 || !snapshot.value(QStringLiteral("groups")).isArray() ||
            !snapshot.value(QStringLiteral("windows")).isArray()) return {};
        const auto groups = snapshot.value(QStringLiteral("groups")).toArray();
        const auto windows = snapshot.value(QStringLiteral("windows")).toArray();
        const auto stack = workspace()->stackingOrder();
        if (groups.size() > limit || windows.size() > limit || stack.size() > limit) return {};
        QHash<QUuid, QPointer<Window>> native;
        for (Window *w : stack) {
            if (!eligible(w)) continue;
            if (native.contains(w->internalId())) return {};
            native.insert(w->internalId(), QPointer<Window>(w));
        }
        QSet<int> usedRows;
        QSet<QUuid> usedIds;
        QHash<int, QPointer<Window>> liveRows;
        QHash<int, QString> rowIds;
        QString currentId;
        QJSValue jsRows = m_engine.newArray();
        uint n = 0;
        for (const auto value : windows) {
            const auto item = value.toObject();
            if (!value.isObject() || item.size() != 2 ||
                !item.value(QStringLiteral("row")).isDouble() || !item.value(QStringLiteral("uuid")).isString()) return {};
            const int row = item.value(QStringLiteral("row")).toInt(-1);
            const QString id = item.value(QStringLiteral("uuid")).toString();
            const QUuid uuid = checkedUuid(id);
            if (row < 0 || row >= limit || uuid.isNull() ||
                usedRows.contains(row) || usedIds.contains(uuid)) return {};
            usedRows.insert(row);
            usedIds.insert(uuid);
            const auto w = native.value(uuid);
            if (!w) continue; // Stale or out-of-scope row cannot authorize input.
            liveRows.insert(row, w);
            rowIds.insert(row, id);
            if (w.data() == current) currentId = id;
            QJSValue jsRow = m_engine.newObject();
            jsRow.setProperty(QStringLiteral("uuid"), QJSValue(id));
            jsRow.setProperty(QStringLiteral("row"), QJSValue(row));
            jsRows.setProperty(n++, jsRow);
        }
        if (currentId.isEmpty() || n < 2) return {};
        QJSValue jsGroups = m_engine.newArray();
        uint groupIndex = 0;
        qsizetype total = 0;
        bool currentGrouped = false;
        for (const auto value : groups) {
            const auto group = value.toObject();
            if (!value.isObject() || group.size() != 1 || !group.value(QStringLiteral("ids")).isArray()) return {};
            const auto ids = group.value(QStringLiteral("ids")).toArray();
            total += ids.size();
            if (total > limit) return {};
            QJSValue jsIds = m_engine.newArray(uint(ids.size()));
            for (qsizetype i = 0; i < ids.size(); ++i) {
                if (!ids.at(i).isString()) return {};
                const QString id = ids.at(i).toString();
                if (checkedUuid(id).isNull()) return {};
                currentGrouped |= id == currentId;
                jsIds.setProperty(uint(i), QJSValue(id));
            }
            QJSValue jsGroup = m_engine.newObject();
            jsGroup.setProperty(QStringLiteral("ids"), jsIds);
            jsGroups.setProperty(groupIndex++, jsGroup);
        }
        if (!currentGrouped) return {};
        const auto result = m_next.call({jsGroups, jsRows, QJSValue(currentId), QJSValue(steps)});
        if (result.isError() || !result.isObject()) return {};
        const auto row = result.property(QStringLiteral("row"));
        const auto id = result.property(QStringLiteral("uuid"));
        if (!row.isNumber() || !id.isString() || row.toNumber() != row.toInt()) return {};
        const auto target = liveRows.value(row.toInt());
        if (!target || !eligible(target.data()) ||
            !workspace()->stackingOrder().contains(target.data()) ||
            rowIds.value(row.toInt()) != id.toString() ||
            target->internalId() != checkedUuid(id.toString())) return {};
        return target;
    }

private:
    static QUuid checkedUuid(const QString &id)
    {
        const QUuid uuid(id);
        if (uuid.isNull() || (id.compare(uuid.toString(), Qt::CaseInsensitive) != 0 &&
                              id.compare(uuid.toString(QUuid::WithoutBraces), Qt::CaseInsensitive) != 0)) return {};
        return uuid;
    }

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
