// SPDX-License-Identifier: MIT
#include "../native_clipboard_indicator.h"
#include <QCoreApplication>
#include <QDebug>
using namespace SmartBarClipboard;
static void check(bool ok,const char *msg){if(!ok) qFatal("%s",msg);}
int main(int argc,char **argv){
    QCoreApplication app(argc,argv);
    for(const auto *s:{":1.0",":a-b._0",":1.2.3"}) check(validOwner(QString::fromLatin1(s)),"nombre único válido");
    for(const auto *s:{"",":",":1",":1.",":.2",":1..2",":1.2/","org.kde.klipper",":1.á"}) check(!validOwner(QString::fromUtf8(s)),"nombre inválido");
    check(!validOwner(":"+QString(256,'a')+".2"),"longitud inválida");
    check(errorState("org.freedesktop.DBus.Error.NameHasNoOwner")==State::ServiceUnavailable,"ausencia confirmada");
    check(errorState("org.freedesktop.DBus.Error.ServiceUnknown")==State::ServiceUnavailable,"servicio no disponible");
    for(const auto *s:{"NoReply","AccessDenied","Disconnected","InvalidSignature"})
        check(errorState(QString("org.freedesktop.DBus.Error.")+s)==State::DetectionError,"error no equivale a ausencia");
    NativeClipboardIndicator disabled(false);
    check(disabled.detectionState()=="disabled" && disabled.entries().isEmpty() && !disabled.openPopup(),"deshabilitado");
#ifndef SMARTBAR_HAS_DBUS
    NativeClipboardIndicator unavailable(true);
    check(unavailable.detectionState()=="service_unavailable" && unavailable.entries().isEmpty() && !unavailable.openPopup(),"sin módulo D-Bus");
#endif
    qInfo()<<"Klipper: clasificación y nombres únicos aprobados, sin leer portapapeles.";
}
