// SPDX-License-Identifier: MIT
#include "../task_audio.h"
#include <QAbstractEventDispatcher>
#include <QCoreApplication>
#include <QEventLoop>
#include <QStringList>
#include <ctime>
#include <cstdio>

static QStringList messages;
static void record(QtMsgType,const QMessageLogContext &,const QString &msg) { messages.append(msg); }
static void check(bool ok,const char *why) {
    if (!ok) {
        qInstallMessageHandler(nullptr);
        for (const auto &msg:messages) qInfo().noquote()<<msg;
        qFatal("%s",why);
    }
}
static bool saw(const QString &part) {
    for (const auto &msg:messages) if (msg.contains(part)) return true;
    return false;
}
static qint64 threadNs() {
    timespec ts{};
    check(clock_gettime(CLOCK_THREAD_CPUTIME_ID,&ts)==0,"thread CPU clock");
    return qint64(ts.tv_sec)*1000000000LL+ts.tv_nsec;
}
static void waitForReady(TaskAudio &audio,int expected) {
    QElapsedTimer elapsed; elapsed.start();
    while (elapsed.elapsed()<8000) {
        if (saw("proveedor de reproducción conectado") &&
            saw("sesiones=") && audio.streams().size()==expected &&
            (expected==0 || audio.streams().first().toMap().value("writable").toBool())) return;
        QEventLoop pause;
        QTimer::singleShot(20,&pause,&QEventLoop::quit);
        pause.exec();
    }
    check(false,"private provider ready with expected streams");
}
static void measure(bool enabled,int expected,int trial) {
    messages.clear();
    TaskAudio audio(enabled);
    if (enabled) waitForReady(audio,expected);
    else check(audio.streams().isEmpty() && messages.isEmpty(),"disabled provider silent");
    // Let the initial subscription/inventory exchange settle outside the sample.
    if (enabled) {
        QEventLoop warmup;
        QTimer::singleShot(500,&warmup,&QEventLoop::quit);
        warmup.exec();
        check(audio.streams().size()==expected && !saw("estado="),"stable initial provider");
    }
    const auto initial=audio.streams();
    int awake=0, changes=0;
    auto *dispatcher=QAbstractEventDispatcher::instance();
    check(dispatcher!=nullptr,"Qt event dispatcher");
    QEventLoop sample;
    QObject::connect(dispatcher,&QAbstractEventDispatcher::awake,&sample,[&]{++awake;});
    QObject::connect(&audio,&TaskAudio::changed,&sample,[&]{++changes;});
    QTimer deadline; deadline.setSingleShot(true); deadline.setTimerType(Qt::PreciseTimer);
    QObject::connect(&deadline,&QTimer::timeout,&sample,&QEventLoop::quit);
    QElapsedTimer elapsed; elapsed.start();
    const auto startCpu=threadNs();
    deadline.start(6000);
    sample.exec();
    const auto cpu=threadNs()-startCpu;
    const auto wall=elapsed.nsecsElapsed();
    check(wall>=5900000000LL && cpu>=0,"valid sample clocks");
    check(audio.streams()==initial && changes==0,"stable inventory and identity during measurement");
    if (enabled) {
        check(awake>=60,"actual periodic dispatcher activity");
        check(!saw("estado="),"no provider health regression");
    } else check(awake>=1,"control event loop ran");
    // The dispatcher count is not a hardware wakeup or power measurement.
    fprintf(stdout,"TASK_AUDIO_IDLE expected_streams=%d trial=%d enabled=%d wall_ns=%lld thread_cpu_ns=%lld dispatcher_awake=%d changes=%d\n",
        expected,trial,int(enabled),static_cast<long long>(wall),static_cast<long long>(cpu),awake,changes);
    fflush(stdout);
}
int main(int argc,char **argv) {
    QCoreApplication app(argc,argv);
    bool valid=false;
    const int expected=qEnvironmentVariableIntValue("SMARTBAR_TEST_EXPECT_STREAM",&valid);
    check(valid && (expected==0 || expected==1) &&
          qEnvironmentVariableIntValue("SMARTBAR_TEST_PULSE_PID")>1 &&
          qgetenv("PULSE_SERVER").startsWith("unix:") &&
          qgetenv("PULSE_SERVER").endsWith("/pulse.sock"),"private test server required");
    qInstallMessageHandler(record);
    // Alternate the order of the two conditions. The private daemon is identical.
    for(int trial=1;trial<=3;++trial) {
        measure(trial%2==0,expected,trial);
        measure(trial%2!=0,expected,trial);
    }
    qInstallMessageHandler(nullptr);
}
