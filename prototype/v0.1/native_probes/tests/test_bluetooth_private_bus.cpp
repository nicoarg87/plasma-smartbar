// SPDX-License-Identifier: MIT
// Transporte D-Bus real, servicio BlueZ sintético, exclusivamente bus privado.
#include "../native_bluetooth_indicator.h"
#include <QCoreApplication>
#include <QDBusConnection>
#include <QDBusMessage>
#include <QDBusMetaType>
#include <QDBusObjectPath>
#include <QDBusVirtualObject>
#include <QElapsedTimer>
#include <QThread>
#include <QDebug>
#include <functional>

using Interfaces = QMap<QString,QVariantMap>;
using Objects = QMap<QDBusObjectPath,Interfaces>;
static const QString service = QStringLiteral("org.bluez");
static const QString manager = QStringLiteral("org.freedesktop.DBus.ObjectManager");
static const QString adapter = QStringLiteral("org.bluez.Adapter1");
static const QString device = QStringLiteral("org.bluez.Device1");
static const QDBusObjectPath adapterPath(QStringLiteral("/org/bluez/hci0"));
static const QDBusObjectPath devicePath(QStringLiteral("/org/bluez/hci0/dev_test"));
static void check(bool ok,const char *message) { if (!ok) qFatal("%s",message); }
static void until(const std::function<bool()> &condition,const char *message) {
    QElapsedTimer elapsed; elapsed.start();
    while (!condition() && elapsed.elapsed()<5000) {
        QCoreApplication::processEvents(QEventLoop::AllEvents,20);
        QThread::msleep(5);
    }
    check(condition(),message);
}
class FakeBluez final : public QDBusVirtualObject {
public:
    Objects objects;
    enum Mode { Valid, WrongSignature, Denied, NoReply } mode=Valid;
    int requests=0;
    QString introspect(const QString &) const override { return {}; }
    bool handleMessage(const QDBusMessage &msg,const QDBusConnection &bus) override {
        if (msg.interface()!=manager || msg.member()!=QStringLiteral("GetManagedObjects")) return false;
        ++requests;
        if (mode==NoReply) return true;
        if (mode==Denied)
            return bus.send(msg.createErrorReply(QStringLiteral("org.freedesktop.DBus.Error.AccessDenied"),QStringLiteral("synthetic")));
        if (mode==WrongSignature) return bus.send(msg.createReply(QVariantList{QStringLiteral("invalid")}));
        return bus.send(msg.createReply(QVariantList{QVariant::fromValue(objects)}));
    }
};
int main(int argc,char **argv) {
    QCoreApplication app(argc,argv);
    const auto address=qgetenv("DBUS_SESSION_BUS_ADDRESS");
    check(qgetenv("SMARTBAR_PRIVATE_DBUS_TEST")=="1" && !address.isEmpty() &&
          address==qgetenv("DBUS_SYSTEM_BUS_ADDRESS"),"solo ejecutar con el wrapper de bus privado");
    qDBusRegisterMetaType<Interfaces>();
    qDBusRegisterMetaType<Objects>();
    auto bus=QDBusConnection::connectToBus(QString::fromUtf8(address),QStringLiteral("smartbar-test-bluez"));
    check(bus.isConnected(),"conectar servicio al bus privado");
    check(QDBusConnection::systemBus().isConnected() &&
          QDBusConnection::systemBus().baseService()!=bus.baseService(),"conexiones independientes");
    FakeBluez fake;
    check(bus.registerVirtualObject(QStringLiteral("/"),&fake,QDBusConnection::SingleNode),"registrar servicio sintético");
    NativeBluetoothIndicator disabled(false);
    check(!disabled.requestRecovery(),"rechazar recuperación deshabilitada");
    NativeBluetoothIndicator indicator(true);
    auto state=[&](const char *expected) {
        until([&]{return indicator.detectionState()==QString::fromLatin1(expected) &&
            (QString::fromLatin1(expected)==QStringLiteral("present") ? indicator.entries().size()==1 : indicator.entries().isEmpty());},expected);
    };
    auto icon=[&](const char *expected) {
        until([&]{return indicator.entries().size()==1 &&
            indicator.entries().first().toMap().value(QStringLiteral("iconName")).toString()==QString::fromLatin1(expected);},expected);
    };
    auto signal=[&](const QString &path,const QString &iface,const QString &member,const QVariantList &args) {
        auto msg=QDBusMessage::createSignal(path,iface,member);
        msg.setArguments(args);
        check(bus.send(msg),"enviar señal sintética");
    };
    auto changed=[&](const QString &iface,const QDBusObjectPath &path,const QVariantMap &props) {
        signal(path.path(),QStringLiteral("org.freedesktop.DBus.Properties"),QStringLiteral("PropertiesChanged"),
            {iface,props,QStringList{}});
    };
    auto added=[&](const QDBusObjectPath &path,const Interfaces &ifaces) {
        signal(QStringLiteral("/"),manager,QStringLiteral("InterfacesAdded"),
            {QVariant::fromValue(path),QVariant::fromValue(ifaces)});
    };
    auto removed=[&](const QDBusObjectPath &path,const QStringList &ifaces) {
        signal(QStringLiteral("/"),manager,QStringLiteral("InterfacesRemoved"),
            {QVariant::fromValue(path),ifaces});
    };
    state("service_unavailable");
    check(!indicator.requestRecovery(),"rechazar servicio ausente");
    check(bus.registerService(service),"adquirir nombre");
    state("absent");
    check(!indicator.requestRecovery(),"rechazar ausencia confirmada de hardware");
    fake.objects[adapterPath][adapter]={{QStringLiteral("Powered"),false}};
    added(adapterPath,fake.objects.value(adapterPath));
    state("present"); icon("smartbar-bluetooth-off");
    fake.objects[adapterPath][adapter][QStringLiteral("Powered")]=true;
    changed(adapter,adapterPath,{{QStringLiteral("Powered"),true}});
    icon("smartbar-bluetooth-on");
    fake.objects[devicePath][device]={{QStringLiteral("Connected"),true}};
    added(devicePath,fake.objects.value(devicePath));
    icon("smartbar-bluetooth-connected");
    fake.objects.remove(devicePath); removed(devicePath,{device});
    icon("smartbar-bluetooth-on");
    fake.objects.remove(adapterPath); removed(adapterPath,{adapter});
    state("absent");
    fake.objects[adapterPath][adapter]={};
    added(adapterPath,fake.objects.value(adapterPath));
    state("detection_error");
    fake.objects[adapterPath][adapter]={{QStringLiteral("Powered"),true}};
    changed(adapter,adapterPath,{{QStringLiteral("Powered"),true}});
    state("present"); icon("smartbar-bluetooth-on");
    for (auto mode : {FakeBluez::WrongSignature,FakeBluez::Denied,FakeBluez::NoReply}) {
        fake.mode=mode;
        changed(adapter,adapterPath,{{QStringLiteral("Powered"),true}});
        state("detection_error");
        fake.mode=FakeBluez::Valid;
        changed(adapter,adapterPath,{{QStringLiteral("Powered"),true}});
        state("present");
    }
    // Reconsulta manual real sin señal externa de recuperación.
    check(!indicator.requestRecovery(),"rechazar proveedor sano");
    fake.mode=FakeBluez::Denied;
    changed(adapter,adapterPath,{{QStringLiteral("Powered"),true}});
    state("detection_error");
    fake.mode=FakeBluez::Valid;
    const int manualBefore=fake.requests;
    check(indicator.requestRecovery(),"aceptar reconsulta de error");
    check(!indicator.requestRecovery(),"rechazar solicitud simultánea");
    state("present");
    check(fake.requests==manualBefore+1,"una sola reconsulta manual");
    fake.mode=FakeBluez::Denied;
    changed(adapter,adapterPath,{{QStringLiteral("Powered"),true}});
    state("detection_error");
    check(!indicator.requestRecovery(),"rechazar reconsulta durante enfriamiento");
    fake.mode=FakeBluez::Valid;
    changed(adapter,adapterPath,{{QStringLiteral("Powered"),true}});
    state("present");
    qInfo()<<"Reconsulta manual: error, recuperación sin señal, simultaneidad y enfriamiento aprobados.";
    // Perder el dueño durante una solicitud pendiente y recuperarlo.
    fake.mode=FakeBluez::NoReply;
    const int before=fake.requests;
    changed(adapter,adapterPath,{{QStringLiteral("Powered"),true}});
    until([&]{return fake.requests>before;},"solicitud pendiente observada");
    check(bus.unregisterService(service),"perder nombre");
    state("service_unavailable");
    fake.mode=FakeBluez::Valid;
    fake.objects.clear();
    check(bus.registerService(service),"recuperar nombre");
    state("absent");
    check(bus.unregisterService(service),"liberar nombre");
    state("service_unavailable");
    qInfo()<<"BlueZ sintético: inventario, señales, errores, timeout y recuperación aprobados en D-Bus privado.";
}
