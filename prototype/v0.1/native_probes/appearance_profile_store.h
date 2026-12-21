// SPDX-License-Identifier: MIT
#pragma once
#include "appearance_patch_policy.h"
#include "appearance_profile_read.h"
#include <QSaveFile>
#include <QLockFile>
#include <QDir>
#include <QDebug>
#include <QRegularExpression>

// Validación pura compartida por preflight de temas y guardado real.
inline bool parseAppearancePatch(const QString &text, QJsonObject &patch)
{
    if (text.toUtf8().size() > 40000) {
        qWarning() << "SmartBar temas: validación=patch_demasiado_grande";
        return false;
    }
    QJsonParseError err;
    const auto incoming = QJsonDocument::fromJson(text.toUtf8(), &err);
    if (err.error != QJsonParseError::NoError || !incoming.isObject()) {
        qWarning() << "SmartBar temas: validación=json_invalido";
        return false;
    }
    patch = incoming.object();
    if (!AppearancePatch::validPatch(patch)) {
        qWarning() << "SmartBar apariencia: cambios inválidos, no se guardó";
        if (patch.isEmpty() || patch.size() > 113)
            qWarning() << "SmartBar temas: validación=cantidad_campos_invalida";
        const QRegularExpression safe(QStringLiteral("^demo[A-Za-z0-9]{1,64}$"));
        for (auto it = patch.constBegin(); it != patch.constEnd(); ++it) {
            if (AppearancePatch::validValue(it.key(), it.value())) continue;
            qWarning().noquote() << "SmartBar temas: campo rechazado=" <<
                (safe.match(it.key()).hasMatch() ? it.key() : QStringLiteral("clave-no-reconocida"));
        }
        return false;
    }
    return true;
}

// Transacción compartida por el puente real y la prueba aislada de disco.
inline bool saveAppearanceProfilePatch(const QString &path, const QString &text)
{
    if (path.isEmpty()) return false;
    QJsonObject patch;
    // Reject the entire patch before touching the profile or its lock.
    if (!parseAppearancePatch(text, patch)) return false;
    // Los dos procesos escriben sobre el mismo perfil. Un lock corto
    // protege el ciclo completo leer-mezclar-guardar de pérdida de
    // modificaciones por otro Aplicar simultáneo.
    QLockFile lock(path + QStringLiteral(".lock"));
    lock.setStaleLockTime(10000);
    if (!lock.tryLock(2000)) {
        qWarning() << "SmartBar apariencia: perfil ocupado, no se guardó";
        return false;
    }
    QJsonObject current;
    if (!readAppearanceForMerge(path, current)) {
        qWarning() << "SmartBar apariencia: perfil existente ilegible o inválido, no se guardó";
        return false;
    }
    for (auto it = patch.begin(); it != patch.end(); ++it)
        current.insert(it.key(), it.value());
    const QFileInfo info(path);
    if (!QDir(info.absolutePath()).exists()) return false;
    QSaveFile out(path);
    out.setDirectWriteFallback(false);
    if (!out.open(QIODevice::WriteOnly)) return false;
    const QByteArray bytes = QJsonDocument(current).toJson(QJsonDocument::Compact);
    if (bytes.size() > 200000 || out.write(bytes) != bytes.size()) {
        out.cancelWriting();
        return false;
    }
    if (!out.commit()) return false;
    QFile::setPermissions(path, QFileDevice::ReadOwner | QFileDevice::WriteOwner);
    qInfo() << "SmartBar apariencia: cambios visuales guardados"
            << patch.size();
    return true;
}
