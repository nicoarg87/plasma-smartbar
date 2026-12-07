// SPDX-License-Identifier: MIT
#include "../task_audio.h"
#include <QCoreApplication>
#include <QTemporaryDir>
#include <QLocalServer>
#include <QLocalSocket>
#include <QThread>
#include <QStringList>
static QStringList messages;
static void record(QtMsgType,const QMessageLogContext &,const QString &msg) { messages.append(msg); }
static void check(bool ok,const char *why) { if(!ok) { qInstallMessageHandler(nullptr); qFatal("%s",why); } }
static bool saw(const QString &needle) {
    for(const auto &msg:messages) if(msg.contains(needle)) return true;
    return false;
}
template<class F> static void until(F condition,int timeout,const char *why) {
    QElapsedTimer timer; timer.start();
    while(timer.elapsed()<timeout) {
        QCoreApplication::processEvents();
        if(condition()) return;
        QThread::msleep(10);
    }
    check(condition(),why);
}
int main(int argc,char **argv) {
    QCoreApplication app(argc,argv);
    QTemporaryDir tmp; check(tmp.isValid(),"private root");
    const auto socket=tmp.filePath("pulse");
    qputenv("PULSE_SERVER",("unix:"+socket).toUtf8());
    qputenv("PULSE_COOKIE",tmp.filePath("cookie").toUtf8());
    qInstallMessageHandler(record);
    {
        TaskAudio disabled(false);
        check(disabled.streams().isEmpty() && messages.isEmpty(),"disabled is silent");
        disabled.setMuted({"unknown"},true); disabled.setVolume({"unknown"},80);
    }
#ifdef SMARTBAR_HAS_PULSE
    QLocalServer server; check(server.listen(socket),"private listening socket");
    int accepted=0;
    QObject::connect(&server,&QLocalServer::newConnection,&server,[&] {
        while(server.hasPendingConnections()) {
            auto *peer=server.nextPendingConnection();
            ++accepted;
            QObject::connect(peer,&QLocalSocket::readyRead,peer,[peer]{peer->readAll();});
            QObject::connect(peer,&QLocalSocket::disconnected,peer,&QObject::deleteLater);
        }
    });
    {
        TaskAudio audio(true);
        until([&]{return accepted>=1;},3000,"first private connection");
        until([&]{return saw("connection_timeout");},7000,"unresponsive server timeout");
        check(audio.streams().isEmpty(),"no synthetic playback rows");
        audio.setMuted({"unknown"},true); audio.setVolume({"unknown"},80);
        until([&]{return accepted>=2;},4000,"reconnect after timeout");
        check(audio.streams().isEmpty(),"no replay of old requests");
    }
    server.close();
    QLocalServer::removeServer(socket);
    messages.clear();
    {
        TaskAudio absent(true);
        until([&]{return saw("service_unavailable")||saw("detection_error");},4000,"missing endpoint classified");
        check(absent.streams().isEmpty(),"missing endpoint has no controls");
    }
#else
    TaskAudio audio(true);
    check(saw("dependency_missing") && audio.streams().isEmpty(),"no libpulse fallback");
    audio.setVolume({"unknown"},80); audio.setMuted({"unknown"},true);
#endif
    qInstallMessageHandler(nullptr);
    qInfo()<<"Audio recovery fixture passed; no real audio service contacted.";
}
