// SPDX-License-Identifier: MIT
#pragma once
#include <QVariantMap>
#include <QMetaType>
#include <QString>

namespace SmartBarBluetooth {
enum class State { Disabled, Unknown, Present, Absent, ServiceUnavailable, DetectionError };
inline QString stateName(State state) {
    switch (state) {
    case State::Disabled: return QStringLiteral("disabled");
    case State::Unknown: return QStringLiteral("unknown");
    case State::Present: return QStringLiteral("present");
    case State::Absent: return QStringLiteral("absent");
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
// Acumular exclusivamente propiedades booleanas; una respuesta inválida no
// constituye evidencia de ausencia de adaptadores.
struct Observation {
    bool hasAdapter = false, hasDevice = false, invalid = false;
    bool powered = false, connected = false;
    void observe(const QString &iface, const QVariantMap &props) {
        if (iface == QStringLiteral("org.bluez.Adapter1")) {
            hasAdapter = true;
            const auto value = props.value(QStringLiteral("Powered"));
            if (value.metaType().id() != QMetaType::Bool) invalid = true;
            else powered = powered || value.toBool();
        } else if (iface == QStringLiteral("org.bluez.Device1")) {
            hasDevice = true;
            const auto value = props.value(QStringLiteral("Connected"));
            if (value.metaType().id() != QMetaType::Bool) invalid = true;
            else connected = connected || value.toBool();
        }
    }
    State state() const {
        if (invalid || (!hasAdapter && hasDevice)) return State::DetectionError;
        return hasAdapter ? State::Present : State::Absent;
    }
};
}
