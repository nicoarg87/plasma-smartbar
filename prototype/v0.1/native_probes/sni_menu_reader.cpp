// SPDX-License-Identifier: MIT
#include "sni_menu_reader.h"
#include <QFileInfo>
#include <QJsonArray>
#include <QJsonDocument>
#include <QJsonObject>
#include <QRegularExpression>
#include <QStandardPaths>
#include <QSet>

namespace {
constexpr qsizetype MaxBytes = 131073; // JSON de 128 KiB + salto final
constexpr int DeadlineMs = 13500;
constexpr int MaxEntries = 60;
bool validPath(const QString &s) {
    static const QRegularExpression re(QStringLiteral(R"(^/(?:[A-Za-z0-9_]+(?:/[A-Za-z0-9_]+)*)$)"));
    return s.size() <= 256 && re.match(s).hasMatch();
}
bool validService(const QString &s, bool uniqueOnly = false) {
    static const QRegularExpression unique(QStringLiteral(R"(^:[0-9]+(?:\.[0-9]+)+$)"));
    static const QRegularExpression known(QStringLiteral(R"(^(?:[A-Za-z_][A-Za-z0-9_-]*\.)+[A-Za-z_][A-Za-z0-9_-]*$)"));
    return s.size() <= 255 && (unique.match(s).hasMatch() ||
        (!uniqueOnly && known.match(s).hasMatch()));
}
bool splitId(const QString &raw, QString &service, QString &path) {
    if (raw.isEmpty() || raw.size() > 512) return false;
    const qsizetype slash = raw.indexOf(QLatin1Char('/'));
    service = slash < 0 ? raw : raw.left(slash);
    path = slash < 0 ? QStringLiteral("/StatusNotifierItem") : raw.mid(slash);
    return validService(service) && validPath(path);
}
bool integerIn(const QJsonValue &value, qint64 min, qint64 max) {
    if (!value.isDouble()) return false;
    const double d = value.toDouble();
    return d >= double(min) && d <= double(max) && d == double(qint64(d));
}
}

SniMenuReader::SniMenuReader(bool enabled, const QString &scriptPath, QObject *parent)
    : QObject(parent) {
    if (enabled) {
        m_node = QStandardPaths::findExecutable(QStringLiteral("node"));
        const QFileInfo script(scriptPath);
        if (script.isAbsolute() && script.isFile() && script.isReadable())
            m_script = script.canonicalFilePath();
        m_available = !m_node.isEmpty() && !m_script.isEmpty();
    }
    m_process.setStandardInputFile(QProcess::nullDevice());
    m_process.setStandardErrorFile(QProcess::nullDevice());
    m_deadline.setSingleShot(true);
    connect(&m_deadline, &QTimer::timeout, this, [this] {
        if (!m_busy) return;
        m_overflow = true;
        m_process.kill();
    });
    connect(&m_process, &QProcess::readyReadStandardOutput, this, &SniMenuReader::drain);
    connect(&m_process, qOverload<int, QProcess::ExitStatus>(&QProcess::finished),
            this, [this](int code, QProcess::ExitStatus status) {
        drain();
        finish(code == 0 && status == QProcess::NormalExit);
    });
    connect(&m_process, &QProcess::errorOccurred, this, [this](QProcess::ProcessError error) {
        if (error == QProcess::FailedToStart) finish(false);
    });
}
SniMenuReader::~SniMenuReader() {
    m_deadline.stop();
    disconnect(&m_process, nullptr, this, nullptr);
    if (m_process.state() != QProcess::NotRunning) m_process.kill();
}

bool SniMenuReader::readMenu(const QString &registeredId) {
    QString service, path;
    if (!m_available || m_busy || m_process.state() != QProcess::NotRunning ||
        !splitId(registeredId, service, path)) return false;
    m_requested = registeredId;
    m_output.clear();
    m_discard = false;
    m_overflow = false;
    m_busy = true;
    m_deadline.start(DeadlineMs);
    emit busyChanged();
    // busyChanged puede cancelar sincrónicamente; no iniciar después de cancelar.
    if (m_discard) {
        finish(false);
        return false;
    }
    m_process.start(m_node, {m_script, registeredId});
    return true;
}
void SniMenuReader::cancel() {
    if (!m_busy) return;
    m_discard = true;
    m_output.clear();
    m_deadline.stop();
    if (m_process.state() != QProcess::NotRunning) m_process.kill();
}
void SniMenuReader::drain() {
    const QByteArray chunk = m_process.readAllStandardOutput();
    if (!m_busy || m_discard || m_overflow) return;
    if (chunk.size() > MaxBytes - m_output.size()) {
        m_overflow = true;
        m_output.clear();
        m_process.kill();
        return;
    }
    m_output += chunk;
}
void SniMenuReader::finish(bool success) {
    if (!m_busy) return;
    m_deadline.stop();
    const bool discarded = m_discard;
    const QString requested = m_requested;
    const QVariantMap menu = success && !m_overflow && !discarded
        ? parseReply(m_output, requested) : QVariantMap{};
    m_requested.clear();
    m_output.clear();
    // Mantener busy durante la entrega: impedir una solicitud reentrante
    // desde menuReady/menuFailed antes de terminar este ciclo.
    if (!discarded) {
        if (menu.isEmpty()) emit menuFailed(requested);
        else emit menuReady(requested, menu);
    }
    m_busy = false;
    emit busyChanged();
}
QVariantMap SniMenuReader::parseReply(const QByteArray &payload, const QString &registeredId) {
    if (payload.isEmpty() || payload.size() > MaxBytes) return {};
    QJsonParseError error;
    const QJsonDocument doc = QJsonDocument::fromJson(payload, &error);
    if (error.error != QJsonParseError::NoError || !doc.isObject()) return {};
    const QJsonObject root = doc.object();
    if (!root.value("identity").isObject() || !root.value("layout").isObject()) return {};
    const QJsonObject identity = root.value("identity").toObject();
    const QJsonObject layout = root.value("layout").toObject();
    QString requestedService, requestedPath;
    if (!splitId(registeredId, requestedService, requestedPath)) return {};
    const QString service = identity.value("service").toString();
    const QString itemPath = identity.value("itemPath").toString();
    const QString menuPath = identity.value("menuPath").toString();
    if (!validService(service, true) || itemPath != requestedPath || !validPath(menuPath) ||
        (requestedService.startsWith(QLatin1Char(':')) && service != requestedService)) return {};
    if (!integerIn(layout.value("revision"), 0, 4294967295LL) ||
        !integerIn(layout.value("rootId"), 0, 0) || !layout.value("root").isObject() ||
        !layout.value("entries").isArray()) return {};
    const QJsonArray entries = layout.value("entries").toArray();
    if (entries.size() > MaxEntries) return {};
    QSet<int> seen;
    QVariantList rows;
    for (const QJsonValue &value : entries) {
        if (!value.isObject()) return {};
        const QJsonObject row = value.toObject();
        if (!integerIn(row.value("id"), 1, 2147483647) ||
            !row.value("label").isString() || row.value("label").toString().size() > 256 ||
            !row.value("type").isString() || row.value("type").toString().size() > 256 ||
            !row.value("enabled").isBool() || !row.value("visible").isBool() ||
            !row.value("submenu").isBool()) return {};
        const int id = row.value("id").toInt();
        if (seen.contains(id)) return {};
        seen.insert(id);
        // Presentación exclusivamente. No propagar campos desconocidos ni permisos.
        rows.append(QVariantMap{{"id", id}, {"label", row.value("label").toString()},
            {"type", row.value("type").toString()}, {"enabled", row.value("enabled").toBool()},
            {"visible", row.value("visible").toBool()}, {"submenu", row.value("submenu").toBool()}});
    }
    return {{"service", service}, {"itemPath", itemPath}, {"menuPath", menuPath},
            {"revision", layout.value("revision").toVariant()}, {"entries", rows}};
}
