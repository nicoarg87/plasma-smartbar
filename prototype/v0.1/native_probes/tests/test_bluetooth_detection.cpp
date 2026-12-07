// SPDX-License-Identifier: MIT
#include "../native_bluetooth_indicator.h"
#include <QCoreApplication>
#include <QDebug>
using namespace SmartBarBluetooth;
static void check(bool ok, const char *message) { if (!ok) qFatal("%s", message); }
int main(int argc,char **argv) {
    QCoreApplication app(argc,argv);
    const QString adapter="org.bluez.Adapter1", device="org.bluez.Device1";
    Observation empty;
    check(empty.state()==State::Absent,"inventario válido vacío");
    empty.observe("org.example.Other", {});
    check(empty.state()==State::Absent,"interfaz no relacionada");
    Observation off; off.observe(adapter,{{"Powered",false}});
    check(off.state()==State::Present && !off.powered,"adaptador apagado presente");
    off.observe(adapter,{{"Powered",true}});
    off.observe(device,{{"Connected",true}});
    check(off.state()==State::Present && off.powered && off.connected,"adaptadores múltiples y conexión");
    Observation bad; bad.observe(adapter,{});
    check(bad.state()==State::DetectionError,"Powered ausente no es ausencia");
    Observation wrong; wrong.observe(adapter,{{"Powered",QString("false")}});
    check(wrong.state()==State::DetectionError,"tipo inválido");
    Observation inconsistent; inconsistent.observe(device,{{"Connected",true}});
    check(inconsistent.state()==State::DetectionError,"dispositivo sin adaptador");
    off.observe(device,{{"Connected",1}});
    check(off.state()==State::DetectionError,"Connected inválido");
    check(errorState("org.freedesktop.DBus.Error.ServiceUnknown")==State::ServiceUnavailable,"servicio no disponible");
    check(errorState("org.freedesktop.DBus.Error.NameHasNoOwner")==State::ServiceUnavailable,"sin propietario");
    for (const auto &name : {"NoReply","AccessDenied","Disconnected","InvalidArgs"})
        check(errorState(QString("org.freedesktop.DBus.Error.")+name)==State::DetectionError,"error no equivale a ausencia");
    NativeBluetoothIndicator disabled(false);
    check(disabled.detectionState()=="disabled" && disabled.entries().isEmpty() && !disabled.openSettings(),"deshabilitado sin acciones");
#ifndef SMARTBAR_HAS_DBUS
    NativeBluetoothIndicator unavailable(true);
    check(unavailable.detectionState()=="service_unavailable" && unavailable.entries().isEmpty(),"sin módulo DBus");
#endif
    qInfo() << "Bluetooth: estados y degradación nativos Qt aprobados; sin hardware real.";
}
