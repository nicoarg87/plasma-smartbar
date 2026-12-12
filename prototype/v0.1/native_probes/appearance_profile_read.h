// SPDX-License-Identifier: MIT
#pragma once
#include <QFile>
#include <QFileInfo>
#include <QJsonDocument>
#include <QJsonObject>
#include <QJsonParseError>
#include <cerrno>
#include <fcntl.h>
#include <sys/stat.h>
#include <unistd.h>

// Missing and unreadable are different states. Called under the shared profile lock.
// Only a genuinely absent file in an existing directory permits a new profile.
inline bool readAppearanceForMerge(const QString &path, QJsonObject &result)
{
    if (path.isEmpty() || !QFileInfo(QFileInfo(path).absolutePath()).isDir())
        return false;
    const QByteArray encoded = QFile::encodeName(path);
    const int fd = ::open(encoded.constData(), O_RDONLY | O_CLOEXEC | O_NOFOLLOW | O_NONBLOCK);
    if (fd < 0) {
        if (errno != ENOENT) return false;
        result = QJsonObject{};
        return true;
    }
    struct stat st {};
    if (::fstat(fd, &st) != 0 || !S_ISREG(st.st_mode) || st.st_size < 1 || st.st_size > 200000) {
        ::close(fd);
        return false;
    }
    QFile file;
    if (!file.open(fd, QIODevice::ReadOnly, QFileDevice::AutoCloseHandle)) {
        ::close(fd);
        return false;
    }
    const QByteArray raw = file.read(200001);
    if (file.error() != QFileDevice::NoError || raw.size() != st.st_size || raw.size() > 200000)
        return false;
    QJsonParseError error;
    const QJsonDocument doc = QJsonDocument::fromJson(raw, &error);
    if (error.error != QJsonParseError::NoError || !doc.isObject()) return false;
    result = doc.object();
    return true;
}
