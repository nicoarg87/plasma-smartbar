// SPDX-License-Identifier: MIT
#pragma once
#include <QFileInfo>
#include <QMimeDatabase>
#include <QUrl>
#include <QDir>
#include <QMap>
#include <QSet>
#include <QVariantList>
#include <QVariantMap>
#include <QList>
#include <QProcess>
#include <QStandardPaths>
#include <QDebug>
#ifdef SMARTBAR_HAS_GIO
// Qt's signals/slots macros must not rewrite GLib declarations.
#pragma push_macro("signals")
#pragma push_macro("slots")
#undef signals
#undef slots
#include <gio/gio.h>
#pragma pop_macro("slots")
#pragma pop_macro("signals")
#endif

namespace FileOpenWith {
inline QFileInfo localInfo(const QUrl &url) {
    if (!url.isLocalFile() || !url.host().isEmpty() || !QDir::isAbsolutePath(url.toLocalFile()))
        return QFileInfo();
    const QFileInfo info(url.toLocalFile());
    return info.isSymLink() ? QFileInfo() : info;
}
inline bool safeDocument(const QFileInfo &info) {
    if (!info.isFile() || info.isExecutable() ||
        info.suffix().compare("desktop", Qt::CaseInsensitive) == 0) return false;
    const auto mime = QMimeDatabase().mimeTypeForFile(info, QMimeDatabase::MatchDefault);
    return !mime.inherits("application/x-executable") &&
           !mime.inherits("application/x-executable-script") &&
           !mime.inherits("application/x-desktop") &&
           !mime.inherits("application/x-sharedlib");
}
using Groups = QMap<QString, QList<QUrl>>;
inline Groups group(const QVariantList &urls, bool &valid) {
    Groups result;
    valid = !urls.isEmpty();
    QSet<QString> seen;
    for (const auto &value : urls) {
        const auto info = localInfo(QUrl(value.toString()));
        if (!safeDocument(info)) { valid = false; return {}; }
        const auto path = info.canonicalFilePath();
        if (path.isEmpty()) { valid = false; return {}; }
        if (seen.contains(path)) continue;
        seen.insert(path);
        const auto mime = QMimeDatabase().mimeTypeForFile(info, QMimeDatabase::MatchDefault).name();
        result[mime].append(QUrl::fromLocalFile(path));
    }
    return result;
}
inline bool available() {
#ifdef SMARTBAR_HAS_GIO
    return true;
#else
    return false;
#endif
}
#ifdef SMARTBAR_HAS_GIO
inline bool usable(GAppInfo *app) {
    return g_app_info_get_id(app) && g_app_info_should_show(app) &&
        (g_app_info_supports_files(app) || g_app_info_supports_uris(app));
}
#endif
// A desktop association alone does not promise a fresh window.
// Gwenview documents a single image argument and creates a MainWindow at startup.
// Limit direct launches to a verified desktop ID and executable; no shell or
// guessed flags, and never substitute a different viewer.
enum class SeparateLaunch { Unsupported, Started, Failed };
#ifdef SMARTBAR_HAS_GIO
inline SeparateLaunch launchSeparate(GAppInfo *app, const QUrl &url) {
    if (!app) return SeparateLaunch::Unsupported;
    const QString id = QString::fromUtf8(g_app_info_get_id(app));
    const QString program = QFileInfo(QString::fromUtf8(g_app_info_get_executable(app))).fileName();
    if (id != "org.kde.gwenview.desktop" || program != "gwenview")
        return SeparateLaunch::Unsupported;
    const QString executable = QStandardPaths::findExecutable(QStringLiteral("gwenview"));
    const auto info = localInfo(url);
    if (executable.isEmpty() || !safeDocument(info)) return SeparateLaunch::Failed;
    return QProcess::startDetached(executable, {info.canonicalFilePath()})
        ? SeparateLaunch::Started : SeparateLaunch::Failed;
}
#endif
inline SeparateLaunch launchDefaultSeparate(const QFileInfo &info) {
#ifdef SMARTBAR_HAS_GIO
    const auto mime = QMimeDatabase().mimeTypeForFile(info, QMimeDatabase::MatchDefault).name();
    GAppInfo *app = g_app_info_get_default_for_type(mime.toUtf8().constData(), false);
    const auto result = launchSeparate(app, QUrl::fromLocalFile(info.canonicalFilePath()));
    if (result == SeparateLaunch::Unsupported)
        qInfo() << "SmartBar apertura múltiple: aplicación sin adaptador de ventana"
                << (app ? QString::fromUtf8(g_app_info_get_id(app)) : QStringLiteral("sin asociación GIO"));
    if (app) g_object_unref(app);
    return result;
#else
    Q_UNUSED(info);
    qInfo() << "SmartBar apertura múltiple: asociación GIO no disponible";
    return SeparateLaunch::Unsupported;
#endif
}
inline QVariantList choices(const QVariantList &urls) {
    QVariantList rows;
#ifdef SMARTBAR_HAS_GIO
    bool valid;
    const auto groups = group(urls, valid);
    if (!valid) return rows;
    for (auto it = groups.cbegin(); it != groups.cend(); ++it) {
        QVariantList apps;
        GList *list = g_app_info_get_all_for_type(it.key().toUtf8().constData());
        for (GList *p = list; p; p = p->next) {
            auto *app = G_APP_INFO(p->data);
            if (!usable(app)) continue;
            apps.append(QVariantMap{
                {"id", QString::fromUtf8(g_app_info_get_id(app))},
                {"label", QString::fromUtf8(g_app_info_get_display_name(app))}
            });
        }
        g_list_free_full(list, g_object_unref);
        const auto mime = QMimeDatabase().mimeTypeForName(it.key());
        rows.append(QVariantMap{{"mime", it.key()}, {"label", mime.comment()},
            {"count", int(it.value().size())}, {"apps", apps}});
    }
#else
    Q_UNUSED(urls);
#endif
    return rows;
}
inline QString launch(const QVariantList &urls, const QVariantMap &selected) {
#ifdef SMARTBAR_HAS_GIO
    bool valid;
    const auto groups = group(urls, valid);
    if (!valid) return QStringLiteral("La selección cambió o contiene elementos no admitidos.");
    // Validate every requested application against its MIME group before opening anything.
    QList<GAppInfo*> apps;
    for (auto it = groups.cbegin(); it != groups.cend(); ++it) {
        const auto id = selected.value(it.key()).toString();
        GAppInfo *chosen = nullptr;
        GList *list = g_app_info_get_all_for_type(it.key().toUtf8().constData());
        for (GList *p = list; p; p = p->next) {
            auto *app = G_APP_INFO(p->data);
            if (usable(app) && QString::fromUtf8(g_app_info_get_id(app)) == id) {
                chosen = G_APP_INFO(g_object_ref(app));
                break;
            }
        }
        g_list_free_full(list, g_object_unref);
        if (!chosen) {
            for (auto *app : apps) g_object_unref(app);
            return QStringLiteral("Elegí una aplicación compatible para cada formato.");
        }
        apps.append(chosen);
    }
    int failures = 0;
    bool independentUnverified = false;
    int index = 0;
    for (auto it = groups.cbegin(); it != groups.cend(); ++it) {
        GAppInfo *app = apps[index++];
        GList *files = nullptr;
        for (const auto &url : it.value()) {
            if (urls.size() > 1) {
                const auto result = launchSeparate(app, url);
                if (result == SeparateLaunch::Started) continue;
                if (result == SeparateLaunch::Failed) { ++failures; continue; }
                independentUnverified = true;
            }
            files = g_list_prepend(files, g_file_new_for_path(url.toLocalFile().toUtf8().constData()));
        }
        if (!files) continue;
        files = g_list_reverse(files);
        GError *error = nullptr;
        if (!g_app_info_launch(app, files, nullptr, &error)) ++failures;
        if (error) g_error_free(error);
        g_list_free_full(files, g_object_unref);
    }
    for (auto *app : apps) g_object_unref(app);
    if (failures) return QStringLiteral("No se pudo abrir %1 solicitud(es).").arg(failures);
    return independentUnverified ? QStringLiteral("La aplicación elegida puede reutilizar una ventana.") : QString();
#else
    Q_UNUSED(urls);
    Q_UNUSED(selected);
    return QStringLiteral("La elección de aplicaciones no está disponible en este build.");
#endif
}
}
