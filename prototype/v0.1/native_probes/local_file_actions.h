// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QUrl>
#include <QDir>
#include <QFileInfo>
#include <QDesktopServices>
#include <QProcess>
#include <QStandardPaths>
#include <QSettings>
#include <QMimeDatabase>
#include <QSet>
#include <QStringList>
#include <QVariantList>
#include <QVariantMap>
#include "local_file_open_with.h"

class LocalFileActions final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QString manager READ manager WRITE setManager NOTIFY managerChanged)
    Q_PROPERTY(QVariantList managers READ managers CONSTANT)
    Q_PROPERTY(bool openWithAvailable READ openWithAvailable CONSTANT)
    Q_PROPERTY(bool imagePreviewsEnabled READ imagePreviewsEnabled WRITE setImagePreviewsEnabled NOTIFY imagePreviewsEnabledChanged)
public:
    explicit LocalFileActions(QObject *parent = nullptr) : QObject(parent) {}
    bool openWithAvailable() const { return FileOpenWith::available(); }
    bool imagePreviewsEnabled() const {
        QSettings s(QSettings::IniFormat, QSettings::UserScope, "PlasmaSmartBar", "Launcher");
        return s.value("imagePreviewsEnabled", true).toBool();
    }
    void setImagePreviewsEnabled(bool enabled) {
        if (imagePreviewsEnabled() == enabled) return;
        QSettings s(QSettings::IniFormat, QSettings::UserScope, "PlasmaSmartBar", "Launcher");
        s.setValue("imagePreviewsEnabled", enabled);
        s.sync();
        emit imagePreviewsEnabledChanged();
    }
    Q_INVOKABLE QVariantList applicationGroups(const QVariantList &urls) const {
        return FileOpenWith::choices(urls);
    }
    Q_INVOKABLE QString openWith(const QVariantList &urls, const QVariantMap &selected) {
        return FileOpenWith::launch(urls, selected);
    }
    QVariantList managers() const {
        QVariantList rows{QVariantMap{{"id", "default"}, {"label", "Predeterminado del sistema"}}};
        for (const auto &id : managerIds())
            if (!QStandardPaths::findExecutable(id).isEmpty())
                rows.append(QVariantMap{{"id", id}, {"label", id.left(1).toUpper() + id.mid(1)}});
        return rows;
    }
    QString manager() const {
        QSettings s(QSettings::IniFormat, QSettings::UserScope, "PlasmaSmartBar", "Launcher");
        const auto id = s.value("fileManager", "default").toString();
        return id == "default" || managerIds().contains(id) ? id : QStringLiteral("default");
    }
    void setManager(const QString &id) {
        if (id != "default" && (!managerIds().contains(id) ||
            QStandardPaths::findExecutable(id).isEmpty())) return;
        QSettings s(QSettings::IniFormat, QSettings::UserScope, "PlasmaSmartBar", "Launcher");
        s.setValue("fileManager", id);
        s.sync();
        emit managerChanged();
    }
    Q_INVOKABLE QString openFiles(const QVariantList &urls) {
        int failures = 0;
        bool independentUnverified = false;
        QSet<QString> seen;
        for (const auto &value : urls) {
            const QUrl url(value.toString());
            const QFileInfo info = localInfo(url);
            if (!info.exists()) { ++failures; continue; }
            const auto path = info.canonicalFilePath();
            if (seen.contains(path)) continue;
            seen.insert(path);
            if (info.isDir()) {
                if (!openDirectory(path)) ++failures;
                continue;
            }
            // Open documents, never launch selected executables or desktop entries.
            if (!FileOpenWith::safeDocument(info)) { ++failures; continue; }
            if (urls.size() > 1) {
                const auto result = FileOpenWith::launchDefaultSeparate(info);
                if (result == FileOpenWith::SeparateLaunch::Started) continue;
                if (result == FileOpenWith::SeparateLaunch::Failed) { ++failures; continue; }
                independentUnverified = true;
            }
            if (!QDesktopServices::openUrl(QUrl::fromLocalFile(path))) ++failures;
        }
        if (failures) return QStringLiteral("No se pudo abrir %1 elemento(s).").arg(failures);
        return independentUnverified ? QStringLiteral("La aplicación predeterminada puede reutilizar una ventana.") : QString();
    }
    Q_INVOKABLE QString openLocations(const QVariantList &urls) {
        QSet<QString> seen;
        int failures = 0;
        for (const auto &value : urls) {
            const auto info = localInfo(QUrl(value.toString()));
            if (!info.exists()) { ++failures; continue; }
            const auto path = info.dir().canonicalPath();
            if (seen.contains(path)) continue;
            seen.insert(path);
            if (!openDirectory(path)) ++failures;
        }
        return failures ? QStringLiteral("No se pudo abrir %1 ubicación(es).").arg(failures) : QString();
    }
    Q_INVOKABLE bool openFolder(const QUrl &url) {
        const auto info = localInfo(url);
        return info.isDir() && openDirectory(info.canonicalFilePath());
    }
signals:
    void managerChanged();
    void imagePreviewsEnabledChanged();
private:
    static QStringList managerIds() {
        return {"dolphin", "konqueror", "thunar", "nautilus", "nemo", "pcmanfm", "pcmanfm-qt"};
    }
    static QFileInfo localInfo(const QUrl &url) {
        return FileOpenWith::localInfo(url);
    }
    bool openDirectory(const QString &path) {
        if (path.isEmpty() || !QFileInfo(path).isDir()) return false;
        const auto id = manager();
        if (id == "default") return QDesktopServices::openUrl(QUrl::fromLocalFile(path));
        const auto executable = QStandardPaths::findExecutable(id);
        return !executable.isEmpty() && QProcess::startDetached(executable, {path});
    }
};
