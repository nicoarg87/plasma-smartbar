// SPDX-License-Identifier: MIT
// Real Qt D-Bus consumer, synthetic NetworkManager, isolated private bus only.
#include "../native_network_indicator.h"
#include <QCoreApplication>
#include <QDBusConnection>
#include <QDBusMessage>
#include <QDBusVirtualObject>
#include <QElapsedTimer>
#include <QThread>
#include <QDebug>
#include <functional>

static const QString service=QStringLiteral("org.freedesktop.NetworkManager");
static const QString path=QStringLiteral("/org/freedesktop/NetworkManager");
static const QString properties=QStringLiteral("org.freedesktop.DBus.Properties");
static void check(bool ok,const char *message) { if (!ok) qFatal("%s",message); }
static void until(const std::function<bool()> &condition,const char *message) {
    QElapsedTimer elapsed; elapsed.start();
    while (!condition() && elapsed.elapsed()<5000) {
        QCoreApplication::processEvents(QEventLoop::AllEvents,20);
        QThread::msleep(5);
    }
    check(condition(),message);
}
class FakeNetwork final : public QDBusVirtualObject {
public:
    QVariantMap data;
    enum Mode { Valid, WrongSignature, Denied, NoReply } mode=Valid;
    int requests=0;
    QString introspect(const QString &) const override { return {}; }
    bool handleMessage(const QDBusMessage &msg,const QDBusConnection &bus) override {
        if (msg.interface()!=properties || msg.member()!=QStringLiteral("GetAll")) return false;
        check(msg.arguments().size()==1 && msg.arguments().first().toString()==service,"GetAll de interfaz esperada");
        ++requests;
        if (mode==NoReply) return true;
        if (mode==Denied) return bus.send(msg.createErrorReply(QStringLiteral("org.freedesktop.DBus.Error.AccessDenied"),QStringLiteral("synthetic")));
        if (mode==WrongSignature) return bus.send(msg.createReply(QVariantList{QStringLiteral("invalid")}));
        return bus.send(msg.createReply(QVariantList{data}));
    }
};
int main(int argc,char **argv) {
    QCoreApplication app(argc,argv);
    const auto address=qgetenv("DBUS_SESSION_BUS_ADDRESS");
    check(qgetenv("SMARTBAR_PRIVATE_DBUS_TEST")=="1" && !address.isEmpty() &&
          address==qgetenv("DBUS_SYSTEM_BUS_ADDRESS"),"solo ejecutar con wrapper de bus privado");
    auto bus=QDBusConnection::connectToBus(QString::fromUtf8(address),QStringLiteral("smartbar-test-network"));
    check(bus.isConnected() && QDBusConnection::systemBus().isConnected() &&
          bus.baseService()!=QDBusConnection::systemBus().baseService(),"conexiones independientes");
    FakeNetwork fake;
    check(bus.registerVirtualObject(path,&fake,QDBusConnection::SingleNode),"registrar objeto sintético");
    NativeNetworkIndicator disabled(false);
    check(!disabled.requestRecovery(),"rechazar recuperación deshabilitada");
    NativeNetworkIndicator indicator(true);
    auto state=[&](const char *expected) {
        until([&]{return indicator.detectionState()==QString::fromLatin1(expected) &&
            (QString::fromLatin1(expected)==QStringLiteral("present") ? indicator.entries().size()==1 : indicator.entries().isEmpty());},expected);
    };
    auto icon=[&](const char *expected) {
        until([&]{return indicator.entries().size()==1 &&
            indicator.entries().first().toMap().value(QStringLiteral("iconName")).toString()==QString::fromLatin1(expected);},expected);
        check(indicator.entries().first().toMap().value(QStringLiteral("provider")).toString()==QStringLiteral("native-network"),"identidad de proveedor");
    };
    auto changed=[&](const QVariantMap &props=QVariantMap{},const QStringList &invalidated=QStringList{}) {
        auto msg=QDBusMessage::createSignal(path,properties,QStringLiteral("PropertiesChanged"));
        msg.setArguments({service,props,invalidated});
        check(bus.send(msg),"enviar señal sintética");
    };
    auto set=[&](uint n,const QString &type) {
        fake.data={{QStringLiteral("State"),n},{QStringLiteral("PrimaryConnectionType"),type}};
        changed(fake.data);
    };
    state("service_unavailable");
    check(!indicator.requestRecovery(),"rechazar servicio ausente");
    fake.data={{"State",20u},{"PrimaryConnectionType",QString("")}};
    check(bus.registerService(service),"adquirir nombre");
    state("present"); icon("network-disconnect");
    set(70,"802-11-wireless"); icon("network-wireless");
    set(60,"802-3-ethernet"); icon("network-wired");
    set(50,"vpn"); icon("network-transmit-receive");
    fake.data["State"]=20u;
    changed({},{"State"}); icon("network-disconnect");
    fake.data.remove("PrimaryConnectionType"); changed({},{"PrimaryConnectionType"});
    state("detection_error");
    set(70,"802-11-wireless"); state("present"); icon("network-wireless");
    fake.data["State"]=QString("70"); changed(fake.data); state("detection_error");
    set(70,"802-11-wireless"); state("present");
    set(0,""); state("detection_error");
    set(70,"802-11-wireless"); state("present");
    for (auto mode : {FakeNetwork::WrongSignature,FakeNetwork::Denied,FakeNetwork::NoReply}) {
        fake.mode=mode; changed(); state("detection_error");
        fake.mode=FakeNetwork::Valid; changed(); state("present"); icon("network-wireless");
    }
    // Reconsulta manual real sin señal externa de recuperación.
    check(!indicator.requestRecovery(),"rechazar proveedor sano");
    fake.mode=FakeNetwork::Denied;
    changed();
    state("detection_error");
    fake.mode=FakeNetwork::Valid;
    const int manualBefore=fake.requests;
    check(indicator.requestRecovery(),"aceptar reconsulta de error");
    check(!indicator.requestRecovery(),"rechazar solicitud simultánea");
    state("present");
    check(fake.requests==manualBefore+1,"una sola reconsulta manual");
    fake.mode=FakeNetwork::Denied;
    changed();
    state("detection_error");
    check(!indicator.requestRecovery(),"rechazar reconsulta durante enfriamiento");
    fake.mode=FakeNetwork::Valid;
    changed();
    state("present");
    qInfo()<<"Reconsulta manual: error, recuperación sin señal, simultaneidad y enfriamiento aprobados.";
    fake.mode=FakeNetwork::NoReply;
    const int before=fake.requests;
    changed();
    until([&]{return fake.requests>before;},"solicitud pendiente observada");
    check(bus.unregisterService(service),"perder nombre");
    state("service_unavailable");
    fake.mode=FakeNetwork::Valid;
    fake.data={{"State",20u},{"PrimaryConnectionType",QString("")}};
    check(bus.registerService(service),"recuperar nombre");
    state("present"); icon("network-disconnect");
    check(bus.unregisterService(service),"liberar nombre");
    state("service_unavailable");
    qInfo()<<"NetworkManager sintético: señales, desconexión, tipos, errores, timeout y recuperación aprobados en D-Bus privado.";
}
