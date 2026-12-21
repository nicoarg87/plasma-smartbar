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

// Both GUI refresh and locked merge must use the same bounded descriptor read.
// Missing is distinct from unreadable; only merge can initialize a missing profile.
enum class AppearanceReadState { Missing, Invalid, Valid };
inline AppearanceReadState readAppearanceProfileBytes(const QString &path, QByteArray &result)
{
    if (path.isEmpty() || !QFileInfo(QFileInfo(path).absolutePath()).isDir())
        return AppearanceReadState::Invalid;
    const QByteArray encoded = QFile::encodeName(path);
    const int fd = ::open(encoded.constData(), O_RDONLY | O_CLOEXEC | O_NOFOLLOW | O_NONBLOCK);
    if (fd < 0) {
        return errno == ENOENT ? AppearanceReadState::Missing : AppearanceReadState::Invalid;
    }
    struct stat st {};
    if (::fstat(fd, &st) != 0 || !S_ISREG(st.st_mode) || st.st_size < 1 || st.st_size > 200000) {
        ::close(fd);
        return AppearanceReadState::Invalid;
    }
    QFile file;
    if (!file.open(fd, QIODevice::ReadOnly, QFileDevice::AutoCloseHandle)) {
        ::close(fd);
        return AppearanceReadState::Invalid;
    }
    const QByteArray raw = file.read(200001);
    if (file.error() != QFileDevice::NoError || raw.size() != st.st_size || raw.size() > 200000)
        return AppearanceReadState::Invalid;
    result = raw;
    return AppearanceReadState::Valid;
}

inline bool readAppearanceForMerge(const QString &path, QJsonObject &result)
{
    QByteArray raw;
    const auto state = readAppearanceProfileBytes(path, raw);
    if (state == AppearanceReadState::Missing) {
        result = QJsonObject{};
        return true;
    }
    if (state != AppearanceReadState::Valid) return false;
    QJsonParseError error;
    const QJsonDocument doc = QJsonDocument::fromJson(raw, &error);
    if (error.error != QJsonParseError::NoError || !doc.isObject()) return false;
    result = doc.object();
    return true;
}
