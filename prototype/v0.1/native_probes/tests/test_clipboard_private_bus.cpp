// SPDX-License-Identifier: MIT
// Real consumer, synthetic Klipper; never use the desktop bus.
#include "../native_clipboard_indicator.h"
#include <QCoreApplication>
#include <QDBusConnection>
#include <QDBusMessage>
#include <QDBusVirtualObject>
#include <QElapsedTimer>
#include <QEventLoop>
#include <QThread>
#include <QDebug>
#include <functional>
static const QString service=QStringLiteral("org.kde.klipper");
static const QString path=QStringLiteral("/klipper");
static void check(bool ok,const char *why) { if (!ok) qFatal("%s",why); }
static void until(const std::function<bool()> &condition,const char *why) {
    QElapsedTimer t; t.start();
    while (t.elapsed()<5000) {
        if (condition()) return;
        QCoreApplication::processEvents(QEventLoop::AllEvents,20);
        QThread::msleep(5);
    }
    check(condition(),why);
}
static void pump(int ms) {
    QElapsedTimer t; t.start();
    while(t.elapsed()<ms) { QCoreApplication::processEvents(QEventLoop::AllEvents,20); QThread::msleep(5); }
}
class FakeKlipper final : public QDBusVirtualObject {
public:
    enum Mode { Hold, Denied, Success } mode=Hold;
    int calls=0;
    QDBusMessage held;
    QString introspect(const QString &) const override { return {}; }
    bool handleMessage(const QDBusMessage &msg,const QDBusConnection &bus) override {
        check(msg.interface()==QStringLiteral("org.kde.klipper.klipper") &&
              msg.member()==QStringLiteral("showKlipperPopupMenu") &&
              msg.arguments().isEmpty(),"unexpected method or private content access");
        ++calls;
        if(mode==Hold) { held=msg; return true; }
        if(mode==Denied) return bus.send(msg.createErrorReply(QStringLiteral("org.freedesktop.DBus.Error.AccessDenied"),QStringLiteral("synthetic")));
        return bus.send(msg.createReply());
    }
};
int main(int argc,char **argv) {
    QCoreApplication app(argc,argv);
    const auto address=qgetenv("DBUS_SESSION_BUS_ADDRESS");
    check(qgetenv("SMARTBAR_PRIVATE_DBUS_TEST")=="1" && !address.isEmpty() &&
          address==qgetenv("DBUS_SYSTEM_BUS_ADDRESS"),"private bus wrapper required");
    auto a=QDBusConnection::connectToBus(QString::fromUtf8(address),QStringLiteral("smartbar-klipper-a"));
    auto b=QDBusConnection::connectToBus(QString::fromUtf8(address),QStringLiteral("smartbar-klipper-b"));
    check(a.isConnected() && b.isConnected() && a.baseService()!=b.baseService() &&
          a.baseService()!=QDBusConnection::sessionBus().baseService(),"independent connections");
    FakeKlipper first, second;
    check(a.registerVirtualObject(path,&first,QDBusConnection::SingleNode),"register first");
    check(b.registerVirtualObject(path,&second,QDBusConnection::SingleNode),"register second");
    NativeClipboardIndicator indicator(true), disabled(false);
    auto state=[&](const char *s) {
        until([&]{return indicator.detectionState()==QString::fromLatin1(s) &&
          (QString::fromLatin1(s)==QStringLiteral("present") ? indicator.entries().size()==1 : indicator.entries().isEmpty());},s);
    };
    state("service_unavailable");
    check(!indicator.openPopup() && !disabled.openPopup(),"no popup without service or when disabled");
    check(a.registerService(service),"acquire first owner");
    state("present");
    check(indicator.entries().first().toMap().value("provider").toString()=="native-clipboard","provider identity");
    check(first.calls==0 && second.calls==0,"no automatic popup");
    check(indicator.openPopup() && !indicator.openPopup(),"single outstanding request");
    until([&]{return first.calls==1;},"first request");
    check(a.unregisterService(service),"lose owner"); state("service_unavailable");
    check(b.registerService(service),"acquire replacement"); state("present");
    check(indicator.openPopup(),"replacement not blocked by old request");
    until([&]{return second.calls==1;},"replacement request");
    check(a.send(first.held.createReply()),"late old response");
    pump(100);
    check(!indicator.openPopup(),"old response must not unlock replacement");
    check(b.send(second.held.createErrorReply(QStringLiteral("org.freedesktop.DBus.Error.AccessDenied"),QStringLiteral("synthetic"))),"deny replacement");
    second.mode=FakeKlipper::Hold;
    until([&]{return indicator.openPopup();},"retry after denial");
    until([&]{return second.calls==2;},"timeout request");
    until([&]{return indicator.openPopup();},"retry after timeout");
    until([&]{return second.calls==3;},"recovery request");
    check(b.send(second.held.createReply()),"successful response");
    second.mode=FakeKlipper::Success;
    until([&]{return indicator.openPopup();},"retry after success");
    until([&]{return second.calls==4;},"final request");
    check(b.unregisterService(service),"release replacement"); state("service_unavailable");
    check(!indicator.openPopup() && disabled.entries().isEmpty(),"safe absence");
    qInfo()<<"Klipper synthetic private bus: absence, explicit popup, denial, timeout, stale reply and recovery passed.";
}
