// SPDX-License-Identifier: MIT
#include "../task_audio.h"
#include <QCoreApplication>
#include <QThread>
#include <QStringList>
#include <csignal>
#include <unistd.h>

static QStringList messages;
static void record(QtMsgType,const QMessageLogContext &,const QString &msg) { messages.append(msg); }
static void check(bool ok,const char *why) {
    if(!ok) {
        qInstallMessageHandler(nullptr);
        for(const auto &msg:messages) qInfo().noquote()<<msg;
        qFatal("%s",why);
    }
}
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
    bool ok=false;
    const int pid=qEnvironmentVariableIntValue("SMARTBAR_TEST_PULSE_PID",&ok);
    check(ok && pid>1 && qgetenv("PULSE_SERVER").startsWith("unix:") &&
          qgetenv("PULSE_SERVER").endsWith("/pulse.sock"),"private server required");
    qInstallMessageHandler(record);
    TaskAudio audio(true);
    auto row=[&] { return audio.streams().size()==1 ? audio.streams().first().toMap() : QVariantMap{}; };
    auto key=[&] { return row().value("key").toString(); };
    until([&]{return !key().isEmpty() && row().value("writable").toBool();},8000,"private playback stream");
    const auto original=key();
    audio.setVolume({original},40);
    until([&]{return row().value("volume").toInt()==40;},5000,"volume confirmed");
    audio.setMuted({original},true);
    until([&]{return row().value("muted").toBool();},5000,"mute confirmed");
    audio.setMuted({original},false);
    until([&]{return !row().isEmpty() && !row().value("muted").toBool();},5000,"unmute confirmed");

    messages.clear();
    check(::kill(pid,SIGSTOP)==0,"pause private server for write");
    audio.setVolume({original},75);
    audio.setVolume({original},90);
    until([&]{return saw("write_timeout");},7000,"pending write expires");
    check(audio.streams().isEmpty(),"old rows invalidated on write timeout");
    check(::kill(pid,SIGCONT)==0,"resume private server");
    until([&]{return !key().isEmpty() && key()!=original;},8000,"new generation after write timeout");
    check(row().value("volume").toInt()==40,"unacknowledged values not replayed");
    const auto recovered=key();
    audio.setVolume({original},95);
    audio.setVolume({recovered},45);
    until([&]{return row().value("volume").toInt()==45;},5000,"fresh key works");

    messages.clear();
    check(::kill(pid,SIGSTOP)==0,"pause private server for read");
    until([&]{return saw("read_timeout");},13000,"pending inventory expires");
    check(audio.streams().isEmpty(),"old rows invalidated on read timeout");
    check(::kill(pid,SIGCONT)==0,"resume private server again");
    until([&]{return !key().isEmpty() && key()!=recovered;},8000,"new generation after read timeout");
    check(row().value("volume").toInt()==45,"confirmed state recovered");
    messages.clear();
    check(::kill(pid,SIGTERM)==0,"terminate private server");
    until([&]{return saw("service_lost") && audio.streams().isEmpty();},5000,"service loss invalidates controls");
    qInstallMessageHandler(nullptr);
    qInfo()<<"Private PulseAudio: volume/mute, read/write deadlines, fresh keys and service loss passed.";
}
