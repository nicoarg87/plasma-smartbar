// SPDX-License-Identifier: MIT
#include "local_file_search.h"
#include <QProcess>
#include <QTimer>
#include <QFile>
#include <QFileInfo>
#include <QDir>
#include <QStandardPaths>
#include <QVariantMap>
#include <QStringList>

namespace {
constexpr int maxResults = 200;
constexpr int maxBytes = 1024 * 1024;
constexpr int timeoutMs = 5000;
QString literalPattern(const QString &query) {
    QString pattern = QStringLiteral("*");
    for (const QChar ch : query) {
        if (ch == QLatin1Char('\\') || ch == QLatin1Char('*') ||
            ch == QLatin1Char('?') || ch == QLatin1Char('[') || ch == QLatin1Char(']'))
            pattern += QLatin1Char('\\');
        pattern += ch;
    }
    return pattern + QLatin1Char('*');
}
}
LocalFileSearch::LocalFileSearch(QObject *parent) : QObject(parent) {}
void LocalFileSearch::cancel() {
    auto *old = m_process;
    m_process = nullptr;
    if (old) old->kill();
    m_buffer.clear();
    m_results.clear();
    m_status.clear();
    emit changed();
}
void LocalFileSearch::finish(QProcess *process, const QString &status) {
    if (process != m_process) return;
    m_process = nullptr;
    if (process->state() != QProcess::NotRunning) process->kill();
    m_buffer.clear();
    m_status = status;
    emit changed();
}
void LocalFileSearch::consume(QProcess *process) {
    const auto data = process->readAllStandardOutput();
    if (process != m_process) return;
    if (m_buffer.size() + data.size() > maxBytes) {
        finish(process, QStringLiteral("limited"));
        return;
    }
    m_buffer += data;
    qsizetype start = 0;
    while (true) {
        const auto end = m_buffer.indexOf('\0', start);
        if (end < 0) break;
        const auto bytes = m_buffer.mid(start, end - start);
        start = end + 1;
        const QString path = QFile::decodeName(bytes);
        // Avoid lossy filenames and special files; do not read file contents.
        if (QFile::encodeName(path) != bytes) continue;
        const QFileInfo info(path);
        if (info.isSymLink() || (!info.isFile() && !info.isDir())) continue;
        m_results.append(QVariantMap{
            {QStringLiteral("fileName"), info.fileName()},
            {QStringLiteral("fileIsDir"), info.isDir()},
            {QStringLiteral("fileUrl"), QUrl::fromLocalFile(path).toString(QUrl::FullyEncoded)}
        });
        if (m_results.size() >= maxResults) {
            finish(process, QStringLiteral("limited"));
            return;
        }
    }
    m_buffer.remove(0, start);
    emit changed();
}
void LocalFileSearch::search(const QUrl &folder, const QString &query) {
    cancel();
    const auto term = query.trimmed();
    if (term.isEmpty()) return;
    if (term.size() > 256 || term.contains(QChar::Null) || !folder.isLocalFile() ||
        !folder.host().isEmpty()) {
        m_status = QStringLiteral("invalid"); emit changed(); return;
    }
    const QString root = QFileInfo(folder.toLocalFile()).canonicalFilePath();
    if (root.isEmpty() || root == QDir::rootPath() || !QFileInfo(root).isDir()) {
        m_status = QStringLiteral("invalid"); emit changed(); return;
    }
    const auto program = QStandardPaths::findExecutable(QStringLiteral("find"));
    if (program.isEmpty()) {
        m_status = QStringLiteral("unavailable"); emit changed(); return;
    }
    auto *process = new QProcess(this);
    m_process = process;
    m_status = QStringLiteral("searching");
    // Absolute root and separate arguments; no shell, no execution of matches.
    // Do not cross mounts, follow links or descend into hidden directories.
    process->setProgram(program);
    process->setArguments(QStringList{
        QStringLiteral("-P"), root, QStringLiteral("-xdev"), QStringLiteral("-mindepth"), QStringLiteral("1"),
        QStringLiteral("-name"), QStringLiteral(".*"), QStringLiteral("-prune"), QStringLiteral("-o"),
        QStringLiteral("("), QStringLiteral("-type"), QStringLiteral("f"), QStringLiteral("-o"),
        QStringLiteral("-type"), QStringLiteral("d"), QStringLiteral(")"),
        QStringLiteral("-iname"), literalPattern(term), QStringLiteral("-print0")
    });
    process->setStandardErrorFile(QProcess::nullDevice());
    connect(process, &QProcess::readyReadStandardOutput, this, [this, process] { consume(process); });
    connect(process, &QProcess::finished, this, [this, process](int code, QProcess::ExitStatus status) {
        if (process == m_process) {
            consume(process);
            finish(process, code == 0 && status == QProcess::NormalExit
                ? QStringLiteral("complete") : QStringLiteral("partial"));
        }
        process->deleteLater();
    });
    connect(process, &QProcess::errorOccurred, this, [this, process](QProcess::ProcessError error) {
        if (error == QProcess::FailedToStart) {
            finish(process, QStringLiteral("unavailable"));
            process->deleteLater();
        }
    });
    QTimer::singleShot(timeoutMs, process, [this, process] { finish(process, QStringLiteral("limited")); });
    emit changed();
    process->start();
}
