// SPDX-License-Identifier: MIT
// Exercise the real detached launcher with harmless executables in an isolated PATH.
#include "../native_applet_access.h"
#include <QGuiApplication>
#include <QTemporaryDir>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QElapsedTimer>
#include <QThread>
#include <QVariantMap>
#include <QDebug>
static void check(bool ok,const char *why) { if(!ok) qFatal("%s",why); }
static void write(const QString &path,const QByteArray &bytes) {
    check(QDir().mkpath(QFileInfo(path).absolutePath()),"mkdir fixture");
    QFile f(path); check(f.open(QIODevice::WriteOnly|QIODevice::Truncate),"write fixture");
    check(f.write(bytes)==bytes.size(),"write bytes");
}
static void executable(const QString &path) {
    write(path,"#!/bin/sh\nprintf '%s\\n' \"$#\" \"$@\" > \"$SMARTBAR_TEST_MARKER\"\n");
    check(QFile::setPermissions(path,QFileDevice::ReadOwner|QFileDevice::WriteOwner|QFileDevice::ExeOwner),"executable fixture");
}
static bool contains(const NativeAppletAccess &access,const QString &id) {
    for(const auto &entry: access.entries()) if(entry.toMap().value("itemId").toString()==id) return true;
    return false;
}
static void expectMarker(const QString &path,const QByteArray &expected) {
    QElapsedTimer timer; timer.start();
    while(timer.elapsed()<3000) {
        QFile f(path);
        if(f.open(QIODevice::ReadOnly) && f.readAll()==expected) return;
        QThread::msleep(10);
    }
    qFatal("missing or incorrect fixture arguments");
}
int main(int argc,char **argv) {
    QTemporaryDir tmp; check(tmp.isValid(),"temporary root");
    const auto config=tmp.filePath("config"), data=tmp.filePath("data"), bin=tmp.filePath("bin");
    const auto marker=tmp.filePath("marker");
    check(QDir().mkpath(bin),"bin directory");
    qputenv("XDG_CONFIG_HOME",config.toUtf8()); qputenv("XDG_DATA_HOME",data.toUtf8());
    qputenv("XDG_DATA_DIRS",tmp.filePath("empty").toUtf8()); qputenv("PATH",bin.toUtf8());
    qputenv("SMARTBAR_TEST_MARKER",marker.toUtf8()); qputenv("QT_QPA_PLATFORM","offscreen");
    QGuiApplication app(argc,argv);
    const QString vault="org.kde.plasma.vault", notifications="org.kde.plasma.notifications", contacts="org.kde.merkuro.contact.applet";
    const auto cfg=QDir(config).filePath("plasma-org.kde.plasma.desktop-appletsrc");
    write(cfg,("extraItems="+vault+","+notifications+","+contacts+"\n").toUtf8());
    for(const auto &id: {vault,notifications,contacts}) {
        write(QDir(data).filePath("plasma/plasmoids/"+id+"/metadata.json"),
              ("{\"KPlugin\":{\"Id\":\""+id+"\"}}").toUtf8());
    }
    const auto windowed=QDir(bin).filePath("plasmawindowed"), kcm=QDir(bin).filePath("kcmshell6"), merkuro=QDir(bin).filePath("merkuro-contact");
    executable(windowed);
    NativeAppletAccess fallback(true);
    check(fallback.entries().size()==2 && !contains(fallback,notifications),"notifications must not fall back to plasmawindowed");
    check(!QFileInfo::exists(marker),"no automatic launch");
    check(!fallback.open(notifications) && !fallback.open("unknown"),"reject unavailable and unknown IDs");
    check(fallback.open(contacts),"contacts fallback start");
    expectMarker(marker,"1\norg.kde.merkuro.contact.applet\n"); check(QFile::remove(marker),"clear marker");
    executable(kcm); executable(merkuro);
    // Distinct marker content identifies each executable as well as its arguments.
    write(kcm,"#!/bin/sh\nprintf 'kcm:%s\\n' \"$#\" \"$@\" > \"$SMARTBAR_TEST_MARKER\"\n");
    write(merkuro,"#!/bin/sh\nprintf 'merkuro:%s\\n' \"$#\" > \"$SMARTBAR_TEST_MARKER\"\n");
    NativeAppletAccess full(true);
    check(full.entries().size()==3 && !QFileInfo::exists(marker),"all routes available without auto launch");
    check(full.open(notifications),"notification settings start");
    expectMarker(marker,"kcm:1\nkcm:kcm_notifications\n"); check(QFile::remove(marker),"clear marker");
    check(full.open(contacts),"contacts executable start");
    expectMarker(marker,"merkuro:0\n"); check(QFile::remove(marker),"clear marker");
    check(full.open(vault),"generic applet start");
    expectMarker(marker,"1\norg.kde.plasma.vault\n"); check(QFile::remove(marker),"clear marker");
    check(QFile::remove(windowed),"remove cached executable");
    check(!full.open(vault) && !QFileInfo::exists(marker),"detached start failure is reported");
    // A separate global-volume access, not a test of audio hardware health.
    const QString volume = "org.kde.plasma.volume";
    const auto volumeMeta = QDir(data).filePath("plasma/plasmoids/"+volume+"/metadata.json");
    write(cfg, ("extraItems="+vault+","+volume+"\n").toUtf8());
    write(volumeMeta, "{invalid");
    executable(windowed);
    NativeAppletAccess invalid(true);
    check(invalid.volumeDetectionState()=="detection_error" && !contains(invalid,volume), "invalid volume metadata");
    check(contains(invalid,vault), "other access preserved");
    write(volumeMeta, R"({"KPlugin":{"Id":"org.kde.plasma.volume"}})");
    check(invalid.requestVolumeRecovery() && !invalid.requestVolumeRecovery(), "one recovery only");
    QCoreApplication::processEvents();
    check(invalid.volumeDetectionState()=="present" && contains(invalid,volume) && contains(invalid,vault), "recover volume access only");
    check(!QFileInfo::exists(marker), "recovery must not launch applet");
    check(!invalid.requestVolumeRecovery(), "reject healthy recovery");
    check(QFile::remove(windowed), "remove volume executable");
    check(!invalid.open(volume) && invalid.volumeDetectionState()=="detection_error" && !contains(invalid,volume), "failed launch classified");
    check(!invalid.requestVolumeRecovery(), "cooldown retained");
    executable(windowed);
    NativeAppletAccess retry(true);
    check(QFile::remove(windowed), "remove second executable");
    check(!retry.open(volume), "failed volume launch");
    executable(windowed);
    check(retry.requestVolumeRecovery(), "manual recovery after launch failure");
    QCoreApplication::processEvents();
    check(contains(retry,volume) && retry.volumeDetectionState()=="present" && !QFileInfo::exists(marker), "access restored without launch");
    check(retry.open(volume), "normal explicit volume launch");
    expectMarker(marker,"1\norg.kde.plasma.volume\n"); check(QFile::remove(marker),"clear volume marker");
    write(cfg,("extraItems="+vault+"\n").toUtf8());
    NativeAppletAccess unconfigured(true);
    check(unconfigured.volumeDetectionState()=="present" && contains(unconfigured,volume) && !unconfigured.requestVolumeRecovery(), "installed volume independent of KDE panel");
    check(unconfigured.openVolume(),"direct native volume launch");
    expectMarker(marker,"1\norg.kde.plasma.volume\n"); check(QFile::remove(marker),"clear marker");
    check(QFile::remove(volumeMeta),"remove volume fixture");
    const auto mixer=QDir(bin).filePath("pavucontrol-qt");
    executable(mixer);
    NativeAppletAccess alternative(true);
    check(contains(alternative,"smartbar.audio.mixer"),"installed alternative listed");
    check(alternative.openVolume(),"direct alternative mixer");
    expectMarker(marker,"0\n"); check(QFile::remove(marker),"clear marker");
    check(QFile::remove(mixer),"remove alternate fixture");
    NativeAppletAccess noMixer(true);
    check(!noMixer.openVolume() && !QFileInfo::exists(marker),"no invented mixer");

    NativeAppletAccess disabled(false);
    check(!disabled.openVolume(),"disabled volume access");
    check(!disabled.open(contacts),"disabled provider cannot launch");
    check(!disabled.requestVolumeRecovery() && disabled.volumeDetectionState()=="disabled","disabled volume recovery");
    qInfo()<<"Applet routes, arguments and start failure passed; no real applet launched.";
}
