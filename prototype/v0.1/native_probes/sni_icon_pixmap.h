// SPDX-License-Identifier: MIT
#pragma once
#include <QImage>
#include <QByteArray>
#include <QBuffer>
#include <QString>
#include <QtEndian>
namespace SmartBarSniIcon {
inline QImage decode(int width, int height, const QByteArray &bytes) {
    if (width < 1 || height < 1 || width > 128 || height > 128 ||
        bytes.size() != qsizetype(width) * height * 4) return {};
    QImage image(width, height, QImage::Format_ARGB32);
    if (image.isNull()) return {};
    // SNI pixmaps are ARGB32 in network byte order, never a file path.
    const auto *src = reinterpret_cast<const uchar *>(bytes.constData());
    for (int y = 0; y < height; ++y) {
        auto *row = reinterpret_cast<QRgb *>(image.scanLine(y));
        for (int x = 0; x < width; ++x)
            row[x] = qFromBigEndian<quint32>(src + (y * width + x) * 4);
    }
    return image;
}
inline QString pngUrl(const QImage &source) {
    if (source.isNull() || source.width() > 128 || source.height() > 128) return {};
    const QImage image = source.scaled(48, 48, Qt::KeepAspectRatio, Qt::SmoothTransformation);
    QByteArray bytes;
    QBuffer buffer(&bytes);
    if (!buffer.open(QIODevice::WriteOnly) || !image.save(&buffer, "PNG") || bytes.size() > 32768) return {};
    return QStringLiteral("data:image/png;base64,") + QString::fromLatin1(bytes.toBase64());
}
}
