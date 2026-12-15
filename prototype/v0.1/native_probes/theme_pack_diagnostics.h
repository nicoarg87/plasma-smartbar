// SPDX-License-Identifier: MIT
#pragma once
#include "appearance_profile_store.h"
#include <QCoreApplication>
#include <QJSEngine>
#include <QJsonArray>
#include <QFile>
#include <QDir>
#include <QDebug>

// Offline inspection only: identical JS projection and C++ validation;
// no GUI, no D-Bus, no profile writes, no private field values printed.
inline int diagnoseThemePack(const QString &path)
{
    QFile packFile(path);
    if (!packFile.open(QIODevice::ReadOnly)) {
        qWarning() << "SmartBar temas: pack ilegible"; return 2;
    }
    const auto bytes = packFile.read(200001);
    const auto document = QJsonDocument::fromJson(bytes);
    if (bytes.size() > 200000 || !document.isObject()) {
        qWarning() << "SmartBar temas: pack inválido"; return 2;
    }
    const auto pack = document.object();
    const auto id = pack.value("packId").toString();
    const auto sequence = pack.value("themesSequence").toArray();
    const auto themes = pack.value("themes").toObject();
    const QRegularExpression validId(QStringLiteral("^pack-[1-9][0-9]*$"));
    if (pack.value("version").toInt() != 1 ||
        (id != "playa-24hs" && !validId.match(id).hasMatch()) ||
        sequence.isEmpty() || sequence.size() > 20 || themes.isEmpty()) {
        qWarning() << "SmartBar temas: estructura de pack inválida"; return 2;
    }
    QFile js(QDir(QCoreApplication::applicationDirPath()).filePath(
        QStringLiteral("../package/contents/ui/RuntimeAppearance.js")));
    if (!js.open(QIODevice::ReadOnly)) {
        qWarning() << "SmartBar temas: proyección JS no disponible"; return 2;
    }
    QString source = QString::fromUtf8(js.read(200001));
    if (source.size() > 200000 || !source.startsWith(".pragma library")) return 2;
    source.remove(0, QStringLiteral(".pragma library").size());
    QJSEngine engine;
    if (engine.evaluate(source).isError()) {
        qWarning() << "SmartBar temas: proyección JS inválida"; return 2;
    }
    auto opacity = engine.globalObject().property("withThemeOpacity");
    auto geometry = engine.globalObject().property("withoutThemeGeometry");
    if (!opacity.isCallable() || !geometry.isCallable()) return 2;
    bool allValid = true;
    int slot = 0;
    for (const auto &member : sequence) {
        ++slot;
        const auto name = member.toString();
        const QRegularExpression safeMember(QStringLiteral("^(day|sunset|night|member:[0-9]{1,2})$"));
        qInfo().noquote() << "SmartBar temas: etapa=" << slot
            << (safeMember.match(name).hasMatch() ? name : QStringLiteral("personalizada"));
        const auto original = themes.value(name).toObject();
        if (original.size() < 55) {
            qWarning() << "SmartBar temas: perfil incompleto"; allValid = false; continue;
        }
        const auto transformed = opacity.call({engine.toScriptValue(original.toVariantMap()), QJSValue(id)});
        const auto filtered = geometry.call({transformed});
        if (transformed.isError() || filtered.isError() || !filtered.isObject() || filtered.isNull()) {
            qWarning() << "SmartBar temas: proyección rechazada"; allValid = false; continue;
        }
        const auto patch = QJsonObject::fromVariantMap(filtered.toVariant().toMap());
        QJsonObject validated;
        const bool valid = parseAppearancePatch(
            QString::fromUtf8(QJsonDocument(patch).toJson(QJsonDocument::Compact)), validated);
        qInfo().noquote() << "SmartBar temas: resultado=" << (valid ? "valido" : "rechazado");
        allValid = allValid && valid;
    }
    return allValid ? 0 : 1;
}
