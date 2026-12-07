// SPDX-License-Identifier: MIT
#include "../native_network_indicator.h"
#include <QCoreApplication>
#include <QDebug>
using namespace SmartBarNetwork;
static void check(bool ok, const char *message) { if (!ok) qFatal("%s", message); }
int main(int argc, char **argv) {
    QCoreApplication app(argc, argv);
    for (uint n : {10u,20u,30u,40u,50u,60u,70u}) {
        const auto o = observe({{"State",n},{"PrimaryConnectionType",QString("802-11-wireless")}});
        check(o.state == State::Present && o.connected() == (n>=50), "estado NM válido");
    }
    check(observe({{"State",20u},{"PrimaryConnectionType",QString("")}}).state==State::Present,"sin conexión no es ausencia");
    for (uint n : {0u,1u,49u,80u})
        check(observe({{"State",n},{"PrimaryConnectionType",QString("")}}).state==State::DetectionError,"estado desconocido no es desconexión");
    check(observe({}).state==State::DetectionError,"propiedades ausentes");
    check(observe({{"State",QString("70")},{"PrimaryConnectionType",QString("")}}).state==State::DetectionError,"estado coercible no válido");
    check(observe({{"State",70u},{"PrimaryConnectionType",false}}).state==State::DetectionError,"tipo inválido");
    check(errorState("org.freedesktop.DBus.Error.ServiceUnknown")==State::ServiceUnavailable,"servicio ausente");
    check(errorState("org.freedesktop.DBus.Error.NameHasNoOwner")==State::ServiceUnavailable,"sin propietario");
    for (const auto *name : {"NoReply","AccessDenied","Disconnected","InvalidSignature"})
        check(errorState(QString("org.freedesktop.DBus.Error.")+name)==State::DetectionError,"error no es ausencia");
    NativeNetworkIndicator disabled(false);
    check(disabled.detectionState()=="disabled" && disabled.entries().isEmpty() && !disabled.openSettings(),"deshabilitado");
#ifndef SMARTBAR_HAS_DBUS
    NativeNetworkIndicator unavailable(true);
    check(unavailable.detectionState()=="service_unavailable" && unavailable.entries().isEmpty() && !unavailable.openSettings(),"sin Qt DBus");
#endif
    qInfo() << "NetworkManager: estados Qt aprobados; sin red real ni inventario físico.";
}
