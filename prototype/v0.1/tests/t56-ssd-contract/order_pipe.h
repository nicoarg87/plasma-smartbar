// SPDX-License-Identifier: MIT
// Private cooperative experiment. Only an explicitly launched QProcess's
// anonymous stdout pipe; no listener, socket, D-Bus service, input or activation.
// No blocking reads, timers or polling. The native owner independently checks
// current window identities and scope using selectOrdered, not the wire.
#pragma once

#include <QByteArray>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QObject>
#include <QPointer>
#include <QProcess>
#include <optional>
#include <limits>

namespace SmartbarT56 {
class OrderPipe final : public QObject
{
public:
    static constexpr qsizetype MaxFrame = 128 * 1024;
    static constexpr int MaxWindows = 512;

    // Process belongs to the isolated coordinator; attach before start.
    explicit OrderPipe(QProcess &process) : m_process(&process)
    {
        if (process.state() != QProcess::NotRunning) {
            m_poisoned = true;
            return;
        }
        process.setProcessChannelMode(QProcess::SeparateChannels);
        process.setReadChannel(QProcess::StandardOutput);
        connect(&process, &QProcess::stateChanged, this, [this](QProcess::ProcessState state) {
            if (state == QProcess::Starting) {
                m_snapshot.reset();
                m_pending.clear();
                m_revision = 0;
                m_poisoned = false;
            } else if (state == QProcess::NotRunning) {
                invalidate();
            }
        });
        connect(&process, &QProcess::readyReadStandardOutput, this, [this] { receive(); });
        connect(&process, &QProcess::errorOccurred, this, [this](QProcess::ProcessError) {
            m_poisoned = true;
            invalidate();
        });
        connect(&process, &QObject::destroyed, this, [this] {
            m_process = nullptr;
            invalidate();
        });
    }

    std::optional<QJsonObject> current() const
    {
        if (!m_process || m_process->state() != QProcess::Running || m_poisoned ||
            !m_pending.isEmpty()) return std::nullopt;
        return m_snapshot;
    }

    int revision() const { return m_revision; }
    bool poisoned() const { return m_poisoned; }

    // Owner-side invalidation on loss/change of its independently observed
    // scope/membership, or a stopped gesture. Does not ask for activation.
    void invalidate() { m_snapshot.reset(); m_pending.clear(); }

private:
    void reject()
    {
        m_poisoned = true;
        invalidate();
        // Discard the rest of a broken private channel. No signal to/kill of
        // the producer; its coordinator owns lifecycle and can restart it.
        if (m_process) m_process->closeReadChannel(QProcess::StandardOutput);
    }

    static bool shape(const QJsonObject &snapshot)
    {
        const auto groups = snapshot.value(QStringLiteral("groups"));
        const auto windows = snapshot.value(QStringLiteral("windows"));
        if (snapshot.size() != 2 || !groups.isArray() || !windows.isArray() ||
            groups.toArray().size() > MaxWindows || windows.toArray().size() > MaxWindows) return false;
        const auto validId = [](const QJsonValue &id) {
            return id.isString() && !id.toString().isEmpty() && id.toString().size() <= 80;
        };
        qsizetype ids = 0;
        for (const auto value : groups.toArray()) {
            const auto group = value.toObject();
            const auto list = group.value(QStringLiteral("ids"));
            if (!value.isObject() || group.size() != 1 || !list.isArray()) return false;
            ids += list.toArray().size();
            if (ids > MaxWindows) return false;
            for (const auto id : list.toArray()) if (!validId(id)) return false;
        }
        for (const auto value : windows.toArray()) {
            const auto row = value.toObject();
            const auto index = row.value(QStringLiteral("row"));
            if (!value.isObject() || row.size() != 2 || !validId(row.value(QStringLiteral("uuid"))) ||
                !index.isDouble() || index.toInt(-1) < 0 || index.toInt(-1) >= MaxWindows) return false;
        }
        // UUID canonicalization, duplicate rows/identifiers, live identity and
        // eligibility are exclusively the receiver selector's responsibility.
        return true;
    }

    bool accept(const QByteArray &line)
    {
        QJsonParseError error;
        const auto doc = QJsonDocument::fromJson(line, &error);
        if (error.error != QJsonParseError::NoError || !doc.isObject()) return false;
        const auto envelope = doc.object();
        const auto revision = envelope.value(QStringLiteral("revision"));
        const auto payload = envelope.value(QStringLiteral("snapshot"));
        if (envelope.size() != 3 || envelope.value(QStringLiteral("version")).toInt(-1) != 1 ||
            m_revision == std::numeric_limits<int>::max() ||
            !revision.isDouble() || revision.toInt(-1) != m_revision + 1 ||
            (!payload.isNull() && (!payload.isObject() || !shape(payload.toObject())))) return false;
        ++m_revision;
        if (payload.isNull()) m_snapshot.reset();
        else m_snapshot = payload.toObject();
        return true;
    }

    void receive()
    {
        if (!m_process || m_process->state() != QProcess::Running || m_poisoned) return;
        // Bound both parsing memory and work per readiness notification.
        // QProcess itself owns its internal buffering; this is only a
        // trusted, privately launched fixture, not an untrusted public IPC.
        const QByteArray bytes = m_process->read(MaxFrame + 1);
        if (bytes.size() > MaxFrame || m_pending.size() + bytes.size() > MaxFrame ||
            m_process->bytesAvailable() > 0) { reject(); return; }
        if (bytes.isEmpty()) return;
        m_pending.append(bytes);
        for (;;) {
            const auto end = m_pending.indexOf('\n');
            if (end < 0) break;
            const QByteArray line = m_pending.left(end);
            m_pending.remove(0, end + 1);
            if (line.isEmpty() || !accept(line)) { reject(); return; }
        }
        if (!m_pending.isEmpty()) m_snapshot.reset(); // fail closed on partial next revision
    }

    QPointer<QProcess> m_process;
    QByteArray m_pending;
    std::optional<QJsonObject> m_snapshot;
    int m_revision = 0;
    bool m_poisoned = false;
};
} // namespace SmartbarT56
