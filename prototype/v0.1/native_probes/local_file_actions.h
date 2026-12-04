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

class LocalFileActions final : public QObject {
    Q_OBJECT
    Q_PROPERTY(QString manager READ manager WRITE setManager NOTIFY managerChanged)
    Q_PROPERTY(QVariantList managers READ managers CONSTANT)
public:
    explicit LocalFileActions(QObject *parent = nullptr) : QObject(parent) {}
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
            const auto mime = QMimeDatabase().mimeTypeForFile(info, QMimeDatabase::MatchDefault);
            // Open documents, never launch selected executables or desktop entries.
            if (!info.isFile() || info.isExecutable() ||
                mime.inherits("application/x-executable") ||
                mime.inherits("application/x-executable-script") ||
                mime.inherits("application/x-desktop") ||
                info.suffix().compare("desktop", Qt::CaseInsensitive) == 0 ||
                !QDesktopServices::openUrl(QUrl::fromLocalFile(path))) ++failures;
        }
        return failures ? QStringLiteral("No se pudo abrir %1 elemento(s).").arg(failures) : QString();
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
private:
    static QStringList managerIds() {
        return {"dolphin", "konqueror", "thunar", "nautilus", "nemo", "pcmanfm", "pcmanfm-qt"};
    }
    static QFileInfo localInfo(const QUrl &url) {
        if (!url.isLocalFile() || !url.host().isEmpty() || !QDir::isAbsolutePath(url.toLocalFile()))
            return QFileInfo();
        const QFileInfo info(url.toLocalFile());
        return info.isSymLink() ? QFileInfo() : info;
    }
    bool openDirectory(const QString &path) {
        if (path.isEmpty() || !QFileInfo(path).isDir()) return false;
        const auto id = manager();
        if (id == "default") return QDesktopServices::openUrl(QUrl::fromLocalFile(path));
        const auto executable = QStandardPaths::findExecutable(id);
        return !executable.isEmpty() && QProcess::startDetached(executable, {path});
    }
};
