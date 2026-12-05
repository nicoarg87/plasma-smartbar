// SPDX-License-Identifier: MIT
#pragma once
#include <QByteArray>
#include <QFile>
#include <QFileInfo>
#include <QSet>
#include <QString>
#include <QStringList>
#include <unistd.h>

namespace TaskAudioProcessIdentity {
// Read only process identity, never command lines, environment or open files.
inline QByteArray statFor(qint64 pid) {
    if (pid <= 1 || pid > 2147483647) return {};
    const QString path=QStringLiteral("/proc/")+QString::number(pid);
    if (QFileInfo(path).ownerId()!=static_cast<uint>(getuid())) return {};
    QFile f(path+QStringLiteral("/stat"));
    if (!f.open(QIODevice::ReadOnly)) return {};
    return f.read(8192);
}
inline QList<QByteArray> statFields(const QByteArray &raw) {
    // comm may contain spaces and parentheses; the final ')' ends that field.
    const auto close=raw.lastIndexOf(')');
    if (close<0) return {};
    return raw.mid(close+1).simplified().split(' ');
}
inline QString processStart(const QString &value) {
    bool ok=false; const qint64 pid=value.toLongLong(&ok);
    if (!ok) return {};
    const auto fields=statFields(statFor(pid));
    return fields.size()>19 ? QString::fromLatin1(fields.at(19)) : QString();
}
inline QString executable(qint64 pid) {
    if (pid <= 1 || pid > 2147483647) return {};
    const QString proc=QStringLiteral("/proc/")+QString::number(pid);
    if (QFileInfo(proc).ownerId()!=static_cast<uint>(getuid())) return {};
    return QFileInfo(proc+QStringLiteral("/exe")).symLinkTarget();
}
inline QStringList sameExecutableAncestors(const QString &value) {
    bool ok=false; qint64 pid=value.toLongLong(&ok);
    if (!ok || pid<=1) return {};
    const QString origin=executable(pid);
    if (origin.isEmpty()) return {};
    QStringList result;
    QSet<qint64> visited;
    // Chromium utility/zygote processes share the browser executable.
    // Never walk across an unrelated launcher, shell or other binary.
    for (int depth=0;depth<16 && pid>1 && !visited.contains(pid);++depth) {
        visited.insert(pid);
        const auto fields=statFields(statFor(pid));
        if (fields.size()<=19) break;
        bool valid=false; const qint64 parent=fields.at(1).toLongLong(&valid);
        if (!valid || parent<=1 || visited.contains(parent) ||
            executable(parent)!=origin || statFor(parent).isEmpty()) break;
        result.append(QString::number(parent));
        pid=parent;
    }
    return result;
}
}
