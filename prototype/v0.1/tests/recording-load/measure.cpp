// SPDX-License-Identifier: MIT
#include "../../native_probes/task_audio.h"
#include <QCoreApplication>
#include <QEventLoop>
#include <QFileInfo>
#include <cstdio>
#include <ctime>

int main(int argc, char **argv) {
    QCoreApplication app(argc, argv);
    const auto runtime=qgetenv("XDG_RUNTIME_DIR");
    if (argc!=2 || runtime.isEmpty() || qgetenv("PULSE_SERVER")!="unix:"+runtime+"/pulse/native" ||
        !QFileInfo::exists(QString::fromUtf8(runtime)+"/pulse/native")) return 2;
    const QByteArray mode(argv[1]);
    if (mode!="on" && mode!="off") return 2;
    const bool enabled=mode=="on";
    TaskAudio audio(enabled);
    QElapsedTimer ready; ready.start();
    while (enabled && audio.streams().size()!=1 && ready.elapsed()<8000) {
        QEventLoop wait;
        QTimer::singleShot(30,&wait,&QEventLoop::quit);
        wait.exec();
    }
    if (audio.streams().size()!=(enabled?1:0)) return 3;
    QElapsedTimer wall; wall.start();
    const auto cpu=std::clock();
    if (cpu==std::clock_t(-1)) return 4;
    std::puts("READY"); std::fflush(stdout);
    // Both modes use an identical event loop; only the production audio
    // observer is enabled/disabled. No calls to volume or mute.
    QTimer::singleShot(13000,Qt::PreciseTimer,&app,&QCoreApplication::quit);
    app.exec();
    const auto end=std::clock();
    if (end<cpu || wall.elapsed()<12900 || audio.streams().size()!=(enabled?1:0)) {
        qCritical()<<"invalid sample"<<"wallMs"<<wall.elapsed()<<"cpuClockValid"<<(end>=cpu)<<"streams"<<audio.streams().size()<<"expected"<<(enabled?1:0);
        return 5;
    }
    std::printf("CPU_PERCENT %.6f\n",100000.0*double(end-cpu)/CLOCKS_PER_SEC/wall.elapsed());
    return 0;
}
