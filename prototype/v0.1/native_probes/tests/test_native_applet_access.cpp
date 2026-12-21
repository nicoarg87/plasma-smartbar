// SPDX-License-Identifier: MIT
#include "../native_applet_access.h"
#include <QGuiApplication>
#include <QTemporaryDir>
#include <QDir>
#include <QFile>
#include <QFileInfo>
#include <QLibraryInfo>
#include <QVariantMap>
#include <QDebug>
#include <QCoreApplication>
static void check(bool ok,const char *why) { if(!ok) qFatal("%s",why); }
static void write(const QString &path,const QByteArray &bytes) {
    check(QDir().mkpath(QFileInfo(path).absolutePath()),"mkdir");
    QFile f(path); check(f.open(QIODevice::WriteOnly|QIODevice::Truncate),"write fixture");
    check(f.write(bytes)==bytes.size(),"write bytes");
}
int main(int argc,char **argv) {
    QTemporaryDir tmp; check(tmp.isValid(),"temporary root");
    const auto config=tmp.filePath("config"), data=tmp.filePath("data"), bin=tmp.filePath("bin");
    check(QDir().mkpath(bin),"bin directory");
    qputenv("XDG_CONFIG_HOME",config.toUtf8()); qputenv("XDG_DATA_HOME",data.toUtf8());
    qputenv("XDG_DATA_DIRS",tmp.filePath("empty").toUtf8()); qputenv("PATH",bin.toUtf8());
    qputenv("QT_QPA_PLATFORM","offscreen");
    QGuiApplication app(argc,argv);
    const QString id="org.kde.plasma.vault";
    const QString native=QDir(QLibraryInfo::path(QLibraryInfo::PluginsPath)).filePath("plasma/applets/"+id+".so");
    check(!QFileInfo::exists(native),"isolated runner without real vault plugin required");
    const auto cfg=QDir(config).filePath("plasma-org.kde.plasma.desktop-appletsrc");
    const auto meta=QDir(data).filePath("plasma/plasmoids/"+id+"/metadata.json");
    NativeAppletAccess missing(true); check(missing.entries().isEmpty(),"missing config");
    write(cfg,QByteArray(8*1024*1024+1,'x'));
    NativeAppletAccess oversized(true); check(oversized.entries().isEmpty(),"oversized config");
    write(cfg,"extraItems=org.kde.plasma.vault\n");
    NativeAppletAccess absent(true); check(absent.entries().isEmpty(),"missing metadata");
    write(meta,R"({"KPlugin":{"Id":"org.kde.plasma.vault"}})");
    NativeAppletAccess noExecutable(true); check(noExecutable.entries().isEmpty(),"missing executable");
    const auto exe=QDir(bin).filePath("plasmawindowed");
    write(exe,"#!/bin/sh\nexit 99\n");
    check(QFile::setPermissions(exe,QFileDevice::ReadOwner|QFileDevice::WriteOwner|QFileDevice::ExeOwner),"fixture executable mode");
    NativeAppletAccess available(true);
    check(available.entries().size()==1 && available.entries().first().toMap().value("itemId").toString()==id,"available configured entry");
    check(!available.entries().first().toMap().value("catalogOnly").toBool(),"configured entry retains placement");
    write(cfg,"extraItems=\n");
    NativeAppletAccess unlisted(true);
    check(unlisted.entries().size()==1 && unlisted.entries().first().toMap().value("catalogOnly").toBool(),"installed unlisted applet available for selection");
    check(QFile::remove(cfg),"remove KDE config fixture");
    NativeAppletAccess independent(true);
    check(independent.entries().size()==1 && independent.entries().first().toMap().value("catalogOnly").toBool(),"catalog independent of KDE panel");
    write(cfg,"extraItems=org.kde.plasma.vault\n");
    check(!available.open("not-in-catalog"),"reject unknown request");
    write(meta,R"({"KPlugin":{"Id":"wrong-id"}})");
    NativeAppletAccess wrong(true); check(wrong.entries().isEmpty() && !wrong.open(id),"reject mismatched metadata");
    write(meta,"{invalid json");
    NativeAppletAccess malformed(true); check(malformed.entries().isEmpty(),"reject invalid json");
    // Actual Qt module fixtures, not fabricated metadata envelopes.
    check(argc == 3,"compiled fixtures arguments");
    const auto pluginRoot = tmp.filePath("plugins");
    const auto compiled = QDir(pluginRoot).filePath("plasma/applets/"+id+".so");
    check(QDir().mkpath(QFileInfo(compiled).absolutePath()),"compiled fixture directory");
    check(QFile::remove(meta),"remove package fixture");
    QCoreApplication::addLibraryPath(pluginRoot);
    write(compiled,"not a Qt plugin");
    NativeAppletAccess fake(true);
    check(fake.entries().isEmpty() && !fake.open(id),"reject arbitrary file at expected path");
    check(QFile::remove(compiled),"remove fake");
    check(QFile::copy(QString::fromLocal8Bit(argv[2]),compiled),"copy conflicting ID plugin");
    NativeAppletAccess conflicting(true);
    check(conflicting.entries().isEmpty() && !conflicting.open(id),"reject conflicting compiled ID");
    check(QFile::remove(compiled),"remove conflicting fixture");
    check(QFile::copy(QString::fromLocal8Bit(argv[1]),compiled),"copy valid KF6 plugin");
    NativeAppletAccess modern(true);
    check(modern.entries().size()==1 && modern.entries().first().toMap().value("itemId").toString()==id,
          "accept filename identity of compiled KDE plugin with no explicit Id");
    // Distinct compiled applet name, no change to preferences/identity.
    const QString volume="org.kde.plasma.volume";
    const auto vol=QDir(pluginRoot).filePath("plasma/applets/"+volume+".so");
    check(QFile::copy(QString::fromLocal8Bit(argv[1]),vol),"copy volume fixture");
    write(cfg,("extraItems="+id+","+volume+"\n").toUtf8());
    NativeAppletAccess two(true);
    check(two.entries().size()==2,"recover both compiled applets");
    qInfo()<<"APPLET_METADATA filename_identity=pass conflicting_id_rejected=pass arbitrary_file_rejected=pass";
    NativeAppletAccess disabled(false); check(disabled.entries().isEmpty(),"disabled");
    qInfo()<<"Applet access fixtures passed; no real applet launched.";
}
