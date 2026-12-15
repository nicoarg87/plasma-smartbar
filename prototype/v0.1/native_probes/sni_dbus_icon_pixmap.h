// SPDX-License-Identifier: MIT
#pragma once
#include "sni_icon_pixmap.h"
#include <QDBusArgument>
#include <QVariant>
namespace SmartBarSniIcon {
// Only the flat signature a(iiay), bounded; never decode DBusMenu trees.
inline QString pixmapUrl(const QVariant &value) {
    if (value.metaType().id() != qMetaTypeId<QDBusArgument>()) return {};
    const auto array = value.value<QDBusArgument>();
    if (array.currentSignature() != QStringLiteral("a(iiay)")) return {};
    QImage best;
    int count = 0;
    array.beginArray();
    while (!array.atEnd()) {
        if (++count > 16) return {};
        int width = 0, height = 0;
        QByteArray bytes;
        array.beginStructure();
        array >> width >> height >> bytes;
        array.endStructure();
        const auto candidate = SmartBarSniIcon::decode(width, height, bytes);
        if (!candidate.isNull() && (best.isNull() ||
            candidate.width() * candidate.height() > best.width() * best.height()))
            best = candidate;
    }
    array.endArray();
    return SmartBarSniIcon::pngUrl(best);
}
}
