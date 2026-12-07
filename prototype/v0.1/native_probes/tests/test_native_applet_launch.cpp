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
    NativeAppletAccess disabled(false);
    check(!disabled.open(contacts),"disabled provider cannot launch");
    qInfo()<<"Applet routes, arguments and start failure passed; no real applet launched.";
}
