// SPDX-License-Identifier: MIT
#pragma once
#include <QString>
namespace SmartBarClipboard {
enum class State { Disabled, Unknown, Present, ServiceUnavailable, DetectionError };
inline QString stateName(State s) {
    switch(s) {
    case State::Disabled: return QStringLiteral("disabled");
    case State::Unknown: return QStringLiteral("unknown");
    case State::Present: return QStringLiteral("present");
    case State::ServiceUnavailable: return QStringLiteral("service_unavailable");
    case State::DetectionError: return QStringLiteral("detection_error");
    }
    return QStringLiteral("unknown");
}
inline State errorState(const QString &name) {
    return name == QStringLiteral("org.freedesktop.DBus.Error.NameHasNoOwner") ||
           name == QStringLiteral("org.freedesktop.DBus.Error.ServiceUnknown")
        ? State::ServiceUnavailable : State::DetectionError;
}
// A valid unique D-Bus name has a colon and at least two nonempty elements.
inline bool validOwner(const QString &owner) {
    if (!owner.startsWith(QLatin1Char(':')) || owner.size()>255) return false;
    const auto parts=owner.mid(1).split(QLatin1Char('.'));
    if (parts.size()<2) return false;
    for (const auto &part:parts) {
        if (part.isEmpty()) return false;
        for (const auto ch:part) {
            const auto n=ch.unicode();
            if (!((n>='a'&&n<='z')||(n>='A'&&n<='Z')||(n>='0'&&n<='9')||n=='_'||n=='-')) return false;
        }
    }
    return true;
}
}
