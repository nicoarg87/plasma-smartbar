// SPDX-License-Identifier: MIT
#include "native_applet_access.h"
#include <QFile>
#include <QDir>
#include <QFileInfo>
#include <QStandardPaths>
#include <QLibraryInfo>
#include <QPluginLoader>
#include <QJsonDocument>
#include <QJsonObject>
#include <QRegularExpression>
#include <QSet>
#include <QVariantMap>
#include <QProcess>
#include <QDebug>
#include <QIcon>

namespace {
struct Spec { const char *id; const char *title; const char *icon; };
const Spec specs[] = {
    {"org.kde.plasma.vault", "Bóvedas", "folder-encrypted"},
    {"org.kde.plasma.kclock_1x2", "KClock", "clock"},
    {"org.kde.kdeconnect", "KDE Connect", "kdeconnect"},
    {"org.kde.plasma.devicenotifier", "Dispositivos extraíbles", "device-notifier"},
    {"org.kde.plasma.manage-inputmethod", "Método de entrada", "input-keyboard"},
    {"org.kde.plasma.mediacontroller", "Multimedia", "media-playback-start"},
    {"org.kde.plasma.notifications", "Configuración de notificaciones", "preferences-desktop-notification"},
    {"org.kde.plasma.keyboardindicator", "Indicador de teclado", "input-keyboard"},
    {"org.kde.plasma.weather", "Meteorología", "weather-clear"},
    {"org.kde.kscreen", "Pantallas", "preferences-desktop-display"},
    {"org.kde.merkuro.contact.applet", "Contactos de Merkuro", "address-book-new"},
    {"org.kde.plasma.battery", "Batería y energía", "battery"},
    {"org.kde.plasma.brightness", "Brillo", "brightness-high"},
    {"org.kde.plasma.keyboardlayout", "Distribución del teclado", "input-keyboard"},
    {"org.kde.plasma.volume", "Volumen de Plasma", "audio-volume-high"},
    {"org.kde.plasma.printmanager", "Impresoras", "printer"},
    {"org.kde.plasma.dwellclicker", "Clic automático", "preferences-desktop-accessibility"}
};
enum class ConfigState { Available, Unavailable, ReadError };
struct Configured { QSet<QString> ids; ConfigState state; };
Configured configured() {
    QFile file(QDir(QStandardPaths::writableLocation(QStandardPaths::ConfigLocation))
                   .filePath(QStringLiteral("plasma-org.kde.plasma.desktop-appletsrc")));
    QSet<QString> ids;
    if (!file.open(QIODevice::ReadOnly))
        return {{}, file.error() == QFileDevice::PermissionsError || QFileInfo::exists(file.fileName()) ? ConfigState::ReadError : ConfigState::Unavailable};
    if (file.size() > 8*1024*1024) return {{}, ConfigState::ReadError};
    while (!file.atEnd()) {
        const auto line = QString::fromUtf8(file.readLine()).trimmed();
        if (!line.startsWith(QStringLiteral("extraItems="))) continue;
        for (const auto &id : line.mid(11).split(QLatin1Char(','), Qt::SkipEmptyParts))
            ids.insert(id.trimmed());
    }
    if (file.error() != QFileDevice::NoError) return {{}, ConfigState::ReadError};
    return {ids, ConfigState::Available};
}
struct Metadata { QJsonObject object; bool invalid = false; };
Metadata metadata(const QString &id) {
    bool invalid = false;
    // Read metadata only: do not instantiate the applet in SmartBar.
    for (const auto &root : QStandardPaths::standardLocations(QStandardPaths::GenericDataLocation)) {
        QFile f(QDir(root).filePath(QStringLiteral("plasma/plasmoids/")+id+QStringLiteral("/metadata.json")));
        if (f.open(QIODevice::ReadOnly) && f.size() < 512*1024) {
            const auto object = QJsonDocument::fromJson(f.readAll()).object().value(QStringLiteral("KPlugin")).toObject();
            if (f.error() == QFileDevice::NoError && object.value(QStringLiteral("Id")).toString() == id) return {object, false};
        }
        if (f.error() == QFileDevice::PermissionsError || QFileInfo::exists(f.fileName())) invalid = true;
    }
    const auto file = QDir(QLibraryInfo::path(QLibraryInfo::PluginsPath))
        .filePath(QStringLiteral("plasma/applets/")+id+QStringLiteral(".so"));
    if (QFileInfo(file).isFile()) {
        QPluginLoader loader(file);
        const auto object = loader.metaData().value(QStringLiteral("MetaData")).toObject().value(QStringLiteral("KPlugin")).toObject();
        if (!object.isEmpty()) {
            if (object.value(QStringLiteral("Id")).toString() != id) return {{}, true};
            return {object, false};
        }
        // A compiled plugin with the exact installed filename is evidence of installation.
        QJsonObject fallback; fallback.insert(QStringLiteral("Id"), id); return {fallback, false};
    }
    return {{}, invalid};
}
}
NativeAppletAccess::NativeAppletAccess(bool enabled, QObject *parent) : QObject(parent) {
    if (!enabled) return;
    const auto config = configured();
    if (config.state != ConfigState::Available) {
        qInfo() << "SmartBar applets: configuracion=" << (config.state == ConfigState::Unavailable ? "unavailable" : "read_error");
        return;
    }
    int unavailable = 0, invalid = 0, noExecutable = 0;
    const auto windowed = QStandardPaths::findExecutable(QStringLiteral("plasmawindowed"));
    const auto kcm = QStandardPaths::findExecutable(QStringLiteral("kcmshell6"));
    const auto contacts = QStandardPaths::findExecutable(QStringLiteral("merkuro-contact"));
    for (const auto &spec : specs) {
        const auto id = QString::fromLatin1(spec.id);
        if (!config.ids.contains(id)) continue;
        const auto result = metadata(id);
        if (result.object.isEmpty()) { if (result.invalid) ++invalid; else ++unavailable; continue; }
        const auto &meta = result.object;
        QStringList command;
        if (id == QStringLiteral("org.kde.plasma.notifications")) {
            // Do not create a second notification server.
            if (!kcm.isEmpty()) command = QStringList{kcm, QStringLiteral("kcm_notifications")};
        } else if (id == QStringLiteral("org.kde.merkuro.contact.applet") && !contacts.isEmpty()) {
            command = QStringList{contacts};
        } else if (!windowed.isEmpty()) {
            command = QStringList{windowed, id};
        }
        if (command.isEmpty()) { ++noExecutable; continue; }
        auto icon = meta.value(QStringLiteral("Icon")).toString();
        static const QRegularExpression safe(QStringLiteral("^[A-Za-z0-9_+-][A-Za-z0-9_.+-]{0,127}$"));
        if (!safe.match(icon).hasMatch() || !QIcon::hasThemeIcon(icon)) icon = QString::fromLatin1(spec.icon);
        m_commands.insert(id, command);
        m_entries.append(QVariantMap{
            {QStringLiteral("provider"), QStringLiteral("native-applet")},
            {QStringLiteral("itemId"), id},
            {QStringLiteral("service"), QStringLiteral("smartbar.local.applet")},
            {QStringLiteral("objectPath"), QStringLiteral("/")},
            {QStringLiteral("title"), QString::fromUtf8(spec.title) + QStringLiteral(" — acceso KDE")},
            {QStringLiteral("iconName"), icon},
            {QStringLiteral("iconSource"), QStringLiteral("image://smartbar-sni/")+icon},
            {QStringLiteral("status"), QStringLiteral("Access")}
        });
    }
    qInfo() << "SmartBar applets: accesos disponibles=" << m_entries.size()
            << "metadata no disponible=" << unavailable << "metadata invalida=" << invalid
            << "sin ejecutable=" << noExecutable;
}
bool NativeAppletAccess::open(const QString &id) {
    const auto command = m_commands.value(id);
    if (command.isEmpty()) return false;
    const bool started = QProcess::startDetached(command.first(), command.mid(1));
    qInfo() << "SmartBar applet: apertura solicitada" << id << started;
    return started;
}
