// SPDX-License-Identifier: MIT
// Real Qt consumer; synthetic UPower is confined to an isolated private bus.
#include "../native_battery_indicator.h"
#include <QGuiApplication>
#include <QElapsedTimer>
#include <QThread>
#include <QDebug>
#include <QMutex>
#include <QMutexLocker>
#include <functional>
#include <cstdio>
#ifdef SMARTBAR_HAS_DBUS
#include <QDBusConnection>
#include <QDBusMessage>
#include <QDBusVirtualObject>
#endif

static QMutex lock;
static QString lastState;
static void record(QtMsgType type,const QMessageLogContext &,const QString &msg) {
    if (msg.startsWith(QStringLiteral("SmartBar bateria: deteccion="))) {
        QMutexLocker guard(&lock);
        lastState=msg.section(QLatin1Char('='),1).trimmed().remove(QLatin1Char('"'));
    }
    if (type==QtFatalMsg) fprintf(stderr,"%s\n",qPrintable(msg));
}
static QString state() { QMutexLocker guard(&lock); return lastState; }
static void check(bool ok,const char *why) {
    if (!ok) { qInstallMessageHandler(nullptr); qFatal("%s",why); }
}
static void until(const std::function<bool()> &condition,const char *why) {
    QElapsedTimer timer; timer.start();
    while (!condition() && timer.elapsed()<6500) {
        QCoreApplication::processEvents(QEventLoop::AllEvents,20);
        QThread::msleep(5);
    }
    check(condition(),why);
}

#ifdef SMARTBAR_HAS_DBUS
static const QString service=QStringLiteral("org.freedesktop.UPower");
static const QString path=QStringLiteral("/org/freedesktop/UPower/devices/DisplayDevice");
static const QString device=QStringLiteral("org.freedesktop.UPower.Device");
static const QString properties=QStringLiteral("org.freedesktop.DBus.Properties");
class FakeUPower final : public QDBusVirtualObject {
public:
    QVariantMap values;
    enum Mode { Valid, Denied, WrongSignature, NoReply } mode=Valid;
    int requests=0;
    QString introspect(const QString &) const override { return {}; }
    bool handleMessage(const QDBusMessage &msg,const QDBusConnection &bus) override {
        if (msg.interface()!=properties || msg.member()!=QStringLiteral("GetAll")) return false;
        check(msg.arguments().size()==1 && msg.arguments().first().toString()==device,"expected UPower device interface");
        ++requests;
        if (mode==NoReply) return true;
        if (mode==Denied) return bus.send(msg.createErrorReply(QStringLiteral("org.freedesktop.DBus.Error.AccessDenied"),QStringLiteral("synthetic")));
        if (mode==WrongSignature) return bus.send(msg.createReply(QVariantList{QStringLiteral("invalid")}));
        return bus.send(msg.createReply(QVariantList{values}));
    }
};
#endif

int main(int argc,char **argv) {
    QGuiApplication app(argc,argv);
#ifdef SMARTBAR_HAS_DBUS
    const auto address=qgetenv("DBUS_SESSION_BUS_ADDRESS");
    check(qgetenv("SMARTBAR_PRIVATE_DBUS_TEST")=="1" && !address.isEmpty() &&
        address==qgetenv("DBUS_SYSTEM_BUS_ADDRESS"),"only private bus is allowed");
#endif
    qInstallMessageHandler(record);
    NativeBatteryIndicator disabled(false);
    check(state()=="disabled" && disabled.entries().isEmpty() && !disabled.openSettings(),"disabled provider must not expose actions");
    NativeBatteryIndicator battery(true);
#ifndef SMARTBAR_HAS_DBUS
    check(state()=="dependency_missing" && battery.entries().isEmpty() && !battery.openSettings(),"without Qt DBus no synthetic battery");
#else
    auto bus=QDBusConnection::connectToBus(QString::fromUtf8(address),QStringLiteral("smartbar-test-battery"));
    check(bus.isConnected() && QDBusConnection::systemBus().isConnected() &&
          bus.baseService()!=QDBusConnection::systemBus().baseService(),"independent connections");
    FakeUPower fake;
    check(bus.registerVirtualObject(path,&fake,QDBusConnection::SingleNode),"register synthetic object");
    auto expect=[&](const char *expected) {
        until([&]{return state()==QString::fromLatin1(expected) &&
            (QString::fromLatin1(expected)=="present" ? battery.entries().size()==1 : battery.entries().isEmpty());},expected);
        if (QString::fromLatin1(expected)!="present") check(!battery.openSettings(),"missing provider must not launch settings");
    };
    auto notify=[&]{
        auto msg=QDBusMessage::createSignal(path,properties,QStringLiteral("PropertiesChanged"));
        msg.setArguments({device,QVariantMap{},QStringList{}});
        check(bus.send(msg),"private property signal");
    };
    auto present=[&](double percent,uint type=2u) {
        fake.mode=FakeUPower::Valid;
        fake.values={{"IsPresent",true},{"Type",type},{"Percentage",percent},{"State",1u}};
        notify();
    };
    expect("service_unavailable");
    check(fake.requests==0,"no activation of missing provider");
    fake.values={{"IsPresent",false}};
    check(bus.registerService(service),"claim synthetic service");
    expect("absent");
    present(57.0); expect("present");
    check(battery.entries().first().toMap().value("title").toString().contains("57 %"),"real percentage is propagated");
    check(battery.entries().first().toMap().value("itemId").toString()=="org.kde.plasma.battery","preserve existing identity");
    present(70.0,3u); expect("not_battery");
    present(101.0); expect("detection_error");
    present(22.0); expect("present");
    fake.values.remove("IsPresent"); notify(); expect("detection_error");
    present(50.0); expect("present");
    fake.mode=FakeUPower::Denied; notify(); expect("detection_error");
    present(50.0); expect("present");
    fake.mode=FakeUPower::WrongSignature; notify(); expect("detection_error");
    present(50.0); expect("present");
    fake.mode=FakeUPower::NoReply; notify(); expect("detection_error");
    present(50.0); expect("present");
    check(bus.unregisterService(service),"release provider"); expect("service_unavailable");
    fake.values={{"IsPresent",false}};
    check(bus.registerService(service),"restore synthetic provider"); expect("absent");
    check(bus.unregisterService(service),"clean private service"); expect("service_unavailable");
#endif
    qInstallMessageHandler(nullptr);
    qInfo()<<"BATTERY_COMPATIBILITY: disabled, optional dependency/service, hardware absence, malformed/error and recovery (DBus cases when enabled) verified.";
}
