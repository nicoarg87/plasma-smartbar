// SPDX-License-Identifier: MIT
#pragma once
// Private, explicit imports for Malvina; no network or filesystem scans at startup.
#include <QBuffer>
#include <QCryptographicHash>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QImage>
#include <QImageReader>
#include <QRegularExpression>
#include <QSaveFile>
#include <QStandardPaths>
#include <QTemporaryDir>
#include <QUrl>
#include <QVariantMap>
#include <cstring>
#include <memory>
#include <unistd.h>

class ProviderIconStore {
public:
    QVariantMap stage(const QUrl &source) {
        if (!source.isLocalFile() || source.hasQuery() || source.hasFragment()) return failure();
        const QFileInfo input(source.toLocalFile());
        if (!input.isFile() || input.isSymLink() || input.size() <= 0 || input.size() > maxInput)
            return failure();
        QFile file(input.absoluteFilePath());
        if (!file.open(QIODevice::ReadOnly) || file.size() > maxInput) return failure();
        QImageReader reader(&file);
        reader.setDecideFormatFromContent(true);
        if (!reader.canRead()) return failure();
        const QByteArray format=reader.format().toLower();
        if (format!="png" && format!="jpeg" && format!="jpg" && format!="webp") return failure();
        const QSize size=reader.size();
        if (!size.isValid() || size.isEmpty() || size.width()>4096 || size.height()>4096 ||
            qint64(size.width())*size.height()>16777216 || reader.imageCount()>1) return failure();
        reader.setAutoTransform(true);
        if (size.width()>1024 || size.height()>1024)
            reader.setScaledSize(size.scaled(1024,1024,Qt::KeepAspectRatio));
        QImage image=reader.read();
        if (image.isNull() || image.width()>4096 || image.height()>4096) return failure();
        if (image.width()>1024 || image.height()>1024)
            image=image.scaled(1024,1024,Qt::KeepAspectRatio,Qt::SmoothTransformation);
        const QImage pixels=image.convertToFormat(QImage::Format_RGBA8888);
        // Re-encode only pixels, never copy source metadata or the original file.
        QImage clean(pixels.size(),QImage::Format_RGBA8888);
        if (pixels.isNull() || clean.isNull()) return failure();
        for (int y=0;y<clean.height();++y)
            std::memcpy(clean.scanLine(y),pixels.constScanLine(y),size_t(clean.width())*4);
        QByteArray bytes;
        QBuffer buffer(&bytes);
        if (!buffer.open(QIODevice::WriteOnly) || !clean.save(&buffer,"PNG") ||
            bytes.isEmpty() || bytes.size()>maxStored) return failure();
        const QString key=digest(bytes);
        if (!m_staging) m_staging=std::make_unique<QTemporaryDir>();
        if (!m_staging->isValid()) return failure();
        const QString path=QDir(m_staging->path()).filePath(key+".png");
        if (!verifiedFile(path,key)) {
            if (QDir(m_staging->path()).entryList(QDir::Files).size()>=32 ||
                !writePrivate(path,bytes)) return failure();
        }
        return {{"ok",true},{"key",key}};
    }
    QUrl preview(const QString &key) const {
        if (!validKey(key)) return {};
        if (m_staging && m_staging->isValid()) {
            const QString path=QDir(m_staging->path()).filePath(key+".png");
            if (safeFile(path)) return QUrl::fromLocalFile(path);
        }
        return installed(key);
    }
    QUrl installed(const QString &key) const {
        if (!validKey(key)) return {};
        const QString dir=privateDirectory(false);
        if (dir.isEmpty()) return {};
        const QString path=QDir(dir).filePath(key+".png");
        return safeFile(path) ? QUrl::fromLocalFile(path) : QUrl();
    }
    bool commit(const QString &key) const {
        if (!validKey(key)) return false;
        const QUrl existing=installed(key);
        if (!existing.isEmpty()) return verifiedFile(existing.toLocalFile(),key);
        if (!m_staging || !m_staging->isValid()) return false;
        const QString from=QDir(m_staging->path()).filePath(key+".png");
        if (!safeFile(from)) return false;
        QFile source(from);
        if (!source.open(QIODevice::ReadOnly)) return false;
        const QByteArray bytes=source.read(maxStored+1);
        if (bytes.isEmpty() || bytes.size()>maxStored || digest(bytes)!=key) return false;
        const QString dir=privateDirectory(true);
        if (dir.isEmpty()) return false;
        const QString to=QDir(dir).filePath(key+".png");
        // Never replace existing unexpected data or a symbolic link.
        const QFileInfo target(to);
        if (target.exists() || target.isSymLink()) return verifiedFile(to,key);
        return writePrivate(to,bytes);
    }
    void discard() { m_staging.reset(); }
private:
    static constexpr qint64 maxInput=10*1024*1024;
    static constexpr qint64 maxStored=5*1024*1024;
    std::unique_ptr<QTemporaryDir> m_staging;
    static QVariantMap failure() { return {{"ok",false}}; }
    static QString digest(const QByteArray &bytes) {
        return QString::fromLatin1(QCryptographicHash::hash(bytes,QCryptographicHash::Sha256).toHex());
    }
    static bool validKey(const QString &key) {
        static const QRegularExpression pattern("^[a-f0-9]{64}$");
        return key.size()==64 && pattern.match(key).hasMatch();
    }
    static bool privateOwner(const QFileInfo &info) {
        const auto forbidden=QFileDevice::ReadGroup|QFileDevice::WriteGroup|QFileDevice::ExeGroup|
                             QFileDevice::ReadOther|QFileDevice::WriteOther|QFileDevice::ExeOther;
        return info.ownerId()==uint(::getuid()) && !(info.permissions() & forbidden);
    }
    static QString privateDirectory(bool create) {
        const QString base=QStandardPaths::writableLocation(QStandardPaths::GenericDataLocation);
        if (base.isEmpty() || !QDir::isAbsolutePath(base)) return {};
        const QString path=QDir(base).filePath("plasma-smartbar-private-icons");
        QFileInfo info(path);
        if (!info.exists() && !info.isSymLink() && create) {
            if (!QDir().mkpath(path) || !QFile::setPermissions(path,QFileDevice::ReadOwner|
                    QFileDevice::WriteOwner|QFileDevice::ExeOwner)) return {};
            info.refresh();
        }
        return info.isDir() && !info.isSymLink() && privateOwner(info) ? path : QString();
    }
    static bool safeFile(const QString &path) {
        const QFileInfo info(path);
        return info.isFile() && !info.isSymLink() && privateOwner(info) &&
               info.size()>0 && info.size()<=maxStored;
    }
    static bool verifiedFile(const QString &path,const QString &key) {
        if (!safeFile(path)) return false;
        QFile file(path);
        return file.open(QIODevice::ReadOnly) && digest(file.read(maxStored+1))==key;
    }
    static bool writePrivate(const QString &path,const QByteArray &bytes) {
        QSaveFile out(path);
        out.setDirectWriteFallback(false);
        if (!out.open(QIODevice::WriteOnly)) return false;
        if (!out.setPermissions(QFileDevice::ReadOwner|QFileDevice::WriteOwner) ||
            out.write(bytes)!=bytes.size()) {
            out.cancelWriting();
            return false;
        }
        return out.commit() && safeFile(path);
    }
};
