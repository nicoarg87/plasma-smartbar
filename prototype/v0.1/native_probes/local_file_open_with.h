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
    int index = 0;
    for (auto it = groups.cbegin(); it != groups.cend(); ++it) {
        GList *files = nullptr;
        for (const auto &url : it.value())
            files = g_list_prepend(files, g_file_new_for_path(url.toLocalFile().toUtf8().constData()));
        files = g_list_reverse(files);
        GError *error = nullptr;
        if (!g_app_info_launch(apps[index++], files, nullptr, &error)) ++failures;
        if (error) g_error_free(error);
        g_list_free_full(files, g_object_unref);
    }
    for (auto *app : apps) g_object_unref(app);
    return failures ? QStringLiteral("No se pudo abrir %1 grupo(s) de archivos.").arg(failures) : QString();
#else
    Q_UNUSED(urls);
    Q_UNUSED(selected);
    return QStringLiteral("La elección de aplicaciones no está disponible en este build.");
#endif
}
}
