// SPDX-License-Identifier: MIT
#pragma once
#include <QVariantMap>
#include <QMetaType>
#include <QString>

namespace SmartBarNetwork {
// GetAll reports the service and connection state, not physical hardware.
enum class State { Disabled, Unknown, Present, ServiceUnavailable, DetectionError };
inline QString stateName(State state) {
    switch (state) {
    case State::Disabled: return QStringLiteral("disabled");
    case State::Unknown: return QStringLiteral("unknown");
    case State::Present: return QStringLiteral("present");
    case State::ServiceUnavailable: return QStringLiteral("service_unavailable");
    case State::DetectionError: return QStringLiteral("detection_error");
    }
    return QStringLiteral("unknown");
}
inline State errorState(const QString &name) {
    return name == QStringLiteral("org.freedesktop.DBus.Error.ServiceUnknown") ||
           name == QStringLiteral("org.freedesktop.DBus.Error.NameHasNoOwner")
        ? State::ServiceUnavailable : State::DetectionError;
}
struct Observation {
    State state = State::DetectionError;
    uint connectionState = 0;
    QString connectionType;
    bool connected() const { return state == State::Present && connectionState >= 50; }
};
inline Observation observe(const QVariantMap &data) {
    const auto status = data.value(QStringLiteral("State"));
    const auto type = data.value(QStringLiteral("PrimaryConnectionType"));
    if (status.metaType().id() != QMetaType::UInt ||
        type.metaType().id() != QMetaType::QString) return {};
    const uint n = status.toUInt();
    // NM_STATE_UNKNOWN (0) means the daemon cannot assess connectivity.
    // Unknown future enum values also cannot establish a valid state.
    if (n < 10 || n > 70 || n % 10 != 0) return {};
    return {State::Present, n, type.toString()};
}
}
