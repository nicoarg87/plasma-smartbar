// SPDX-License-Identifier: MIT
#include "native_applet_access.h"
#include <QFile>
#include <QCoreApplication>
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
#include <QTimer>

namespace {
const QString volumeId = QStringLiteral("org.kde.plasma.volume");
const QString mixerId = QStringLiteral("smartbar.audio.mixer");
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
struct Metadata {
    QJsonObject object;
    bool invalid = false;
    QString reason;
};
Metadata metadata(const QString &id) {
    QString rejection;
    // KPackage JSON: retain explicit identity validation. Never read or load QML.
    for (const auto &root : QStandardPaths::standardLocations(QStandardPaths::GenericDataLocation)) {
        QFile f(QDir(root).filePath(QStringLiteral("plasma/plasmoids/")+id+QStringLiteral("/metadata.json")));
        if (f.open(QIODevice::ReadOnly)) {
            if (f.size() >= 512*1024) {
                rejection = QStringLiteral("package_size");
                continue;
            }
            QJsonParseError parseError;
            const auto doc = QJsonDocument::fromJson(f.read(512*1024), &parseError);
            const auto object = doc.object().value(QStringLiteral("KPlugin")).toObject();
            if (f.error() != QFileDevice::NoError || parseError.error != QJsonParseError::NoError || !doc.isObject())
                rejection = QStringLiteral("package_read_or_json");
            else if (object.value(QStringLiteral("Id")).toString() == id)
                return {object, false, {}};
            else
                rejection = QStringLiteral("package_identity");
        } else if (f.error() == QFileDevice::PermissionsError || QFileInfo::exists(f.fileName())) {
            rejection = QStringLiteral("package_access");
        }
    }
    // KF6 derives the compiled plugin ID from its filename. Read Qt metadata
    // without loading the library. An arbitrary file with the right name is
    // not evidence; require the KDE factory IID and reject conflicting IDs.
    auto roots = QCoreApplication::libraryPaths();
    const auto qtPlugins = QLibraryInfo::path(QLibraryInfo::PluginsPath);
    if (!roots.contains(qtPlugins)) roots.append(qtPlugins);
    for (const auto &root : roots) {
        const auto file = QDir(root).filePath(QStringLiteral("plasma/applets/")+id+QStringLiteral(".so"));
        const QFileInfo info(file);
        if (!info.isFile()) continue;
        QPluginLoader loader(file);
        const auto envelope = loader.metaData();
        if (envelope.value(QStringLiteral("IID")).toString() != QStringLiteral("org.kde.KPluginFactory")) {
            rejection = QStringLiteral("plugin_factory_metadata");
            continue;
        }
        const auto raw = envelope.value(QStringLiteral("MetaData"));
        if (!raw.isUndefined() && !raw.isObject()) {
            rejection = QStringLiteral("plugin_metadata_type");
            continue;
        }
        const auto plugin = raw.toObject().value(QStringLiteral("KPlugin"));
        if (!plugin.isUndefined() && !plugin.isObject()) {
            rejection = QStringLiteral("plugin_metadata_type");
            continue;
        }
        auto object = plugin.toObject();
        if (object.contains(QStringLiteral("Id")) && object.value(QStringLiteral("Id")).toString() != id) {
            rejection = QStringLiteral("plugin_identity");
            continue;
        }
        // The requested basename is fixed by the approved catalog, not remote
        // input. Keep the saved identity and the existing isolated launch route.
        object.insert(QStringLiteral("Id"), id);
        return {object, false, {}};
    }
    return {{}, !rejection.isEmpty(), rejection};
}
}
NativeAppletAccess::NativeAppletAccess(bool enabled, QObject *parent) : QObject(parent), m_enabled(enabled) {
    if (enabled) scan(false);
}
void NativeAppletAccess::setVolumeState(const QString &state) {
    if (m_volumeState == state) return;
    m_volumeState = state;
    qInfo() << "SmartBar acceso volumen: deteccion=" << state;
    emit volumeDetectionStateChanged();
}
void NativeAppletAccess::scan(bool volumeOnly) {
    const auto config = configured();
    if (config.state != ConfigState::Available) {
        qInfo() << "SmartBar applets: configuracion=" << (config.state == ConfigState::Unavailable ? "unavailable" : "read_error");
        // Configuration is advisory for initial placement only. A missing or
        // unreadable KDE profile must not hide otherwise verified local applets.
    }
    int unavailable = 0, invalid = 0, noExecutable = 0;
    const auto windowed = QStandardPaths::findExecutable(QStringLiteral("plasmawindowed"));
    const auto kcm = QStandardPaths::findExecutable(QStringLiteral("kcmshell6"));
    const auto contacts = QStandardPaths::findExecutable(QStringLiteral("merkuro-contact"));
    for (const auto &spec : specs) {
        const auto id = QString::fromLatin1(spec.id);
        const bool volume = id == volumeId;
        if (volumeOnly && !volume) continue;
        if (volume && !volumeOnly) m_volumeIndex = m_entries.size();
        const bool configuredInKde = config.state == ConfigState::Available && config.ids.contains(id);
        const auto result = metadata(id);
        if (result.object.isEmpty()) {
            if (result.invalid) {
                ++invalid;
                // Only fixed catalog ID and a finite reason; no path or user data.
                qInfo() << "SmartBar applets: rechazo=" << id << "causa=" << result.reason;
            } else ++unavailable;
            if (volume) setVolumeState(result.invalid ? QStringLiteral("detection_error") :
                configuredInKde ? QStringLiteral("dependency_missing") :
                config.state == ConfigState::Unavailable ? QStringLiteral("service_unavailable") :
                config.state == ConfigState::ReadError ? QStringLiteral("unknown") : QStringLiteral("not_configured"));
            continue;
        }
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
        if (command.isEmpty()) {
            ++noExecutable;
            if (volume) setVolumeState(QStringLiteral("dependency_missing"));
            continue;
        }
        auto icon = meta.value(QStringLiteral("Icon")).toString();
        static const QRegularExpression safe(QStringLiteral("^[A-Za-z0-9_+-][A-Za-z0-9_.+-]{0,127}$"));
        if (!safe.match(icon).hasMatch() || !QIcon::hasThemeIcon(icon)) icon = QString::fromLatin1(spec.icon);
        m_commands.insert(id, command);
        const QVariantMap entry{
            {QStringLiteral("provider"), QStringLiteral("native-applet")},
            {QStringLiteral("itemId"), id},
            {QStringLiteral("service"), QStringLiteral("smartbar.local.applet")},
            {QStringLiteral("objectPath"), QStringLiteral("/")},
            {QStringLiteral("title"), QString::fromUtf8(spec.title) + QStringLiteral(" — acceso KDE")},
            {QStringLiteral("iconName"), icon},
            {QStringLiteral("iconSource"), QStringLiteral("image://smartbar-sni/")+icon},
            {QStringLiteral("status"), QStringLiteral("Access")},
            {QStringLiteral("catalogOnly"), !configuredInKde}
        };
        if (volumeOnly) m_entries.insert(qMin(m_volumeIndex, m_entries.size()), entry);
        else m_entries.append(entry);
        if (volume) setVolumeState(QStringLiteral("present"));
    }
    if (volumeOnly) {
        emit entriesChanged();
        return;
    }
    // Optional, separately identifiable mixer; no invented system indicator.
    // Only fixed local executable names, with no shell, no arguments or autostart.
    auto mixer = QStandardPaths::findExecutable(QStringLiteral("pavucontrol-qt"));
    const bool qtMixer = !mixer.isEmpty();
    if (mixer.isEmpty()) mixer = QStandardPaths::findExecutable(QStringLiteral("pavucontrol"));
    if (!mixer.isEmpty()) {
        m_commands.insert(mixerId, QStringList{mixer});
        m_entries.append(QVariantMap{
            {QStringLiteral("provider"), QStringLiteral("native-applet")},
            {QStringLiteral("itemId"), mixerId},
            {QStringLiteral("service"), QStringLiteral("smartbar.local.applet")},
            {QStringLiteral("objectPath"), QStringLiteral("/")},
            {QStringLiteral("title"), qtMixer ? QStringLiteral("Mezclador de audio — Pavucontrol-Qt") :
                                                QStringLiteral("Mezclador de audio — Pavucontrol")},
            {QStringLiteral("iconName"), QStringLiteral("audio-volume-high")},
            {QStringLiteral("iconSource"), QStringLiteral("image://smartbar-sni/audio-volume-high")},
            {QStringLiteral("status"), QStringLiteral("Access")},
            {QStringLiteral("catalogOnly"), true}
        });
    }
    qInfo() << "SmartBar applets: accesos disponibles=" << m_entries.size()
            << "metadata no disponible=" << unavailable << "metadata invalida=" << invalid
            << "sin ejecutable=" << noExecutable;
}
bool NativeAppletAccess::requestVolumeRecovery() {
    if (!m_enabled || !m_volumeRecovery.accept(
            m_volumeState == QStringLiteral("detection_error"), m_recovering)) return false;
    m_recovering = true;
    // Explicit local metadata recheck only. Defer outside the delegate's click.
    QTimer::singleShot(0, this, [this] {
        scan(true);
        m_recovering = false;
    });
    return true;
}
bool NativeAppletAccess::open(const QString &id) {
    const auto command = m_commands.value(id);
    if (command.isEmpty()) return false;
    const bool started = QProcess::startDetached(command.first(), command.mid(1));
    qInfo() << "SmartBar applet: apertura solicitada" << id << started;
    if (!started && id == volumeId) {
        m_commands.remove(id);
        for (qsizetype i = 0; i < m_entries.size(); ++i) {
            if (m_entries.at(i).toMap().value(QStringLiteral("itemId")).toString() != id) continue;
            m_volumeIndex = i;
            m_entries.removeAt(i);
            break;
        }
        setVolumeState(QStringLiteral("detection_error"));
        emit entriesChanged();
    }
    return started;
}

bool NativeAppletAccess::openVolume() {
    if (!m_enabled) return false;
    // This explicit local route never invokes Activate/ContextMenu on an SNI.
    // Open Plasma's volume applet first; if unavailable use a detected mixer.
    if (open(volumeId)) return true;
    if (open(mixerId)) return true;
    qWarning() << "SmartBar volumen: no hay mezclador local disponible";
    return false;
}
