// SPDX-License-Identifier: MIT
#include "../appearance_profile_read.h"
#include <QCoreApplication>
#include <QTemporaryDir>
#include <QDebug>
#include <QDir>
#include <sys/stat.h>
#include <unistd.h>
static bool put(const QString &path,const QByteArray &bytes) {
    QFile file(path);
    return file.open(QIODevice::WriteOnly|QIODevice::Truncate)&&file.write(bytes)==bytes.size();
}
static QByteArray get(const QString &path) {
    QFile file(path);
    return file.open(QIODevice::ReadOnly)?file.readAll():QByteArray{};
}
int main(int argc,char **argv) {
    QCoreApplication app(argc,argv);
    QTemporaryDir dir;
    if(!dir.isValid())return 1;
    const QString path=dir.filePath("profile.json");
    QJsonObject result{{"untouched",true}};
    if(!readAppearanceForMerge(path,result)||!result.isEmpty())return 2;
    if(!put(path,"{\"demoColor\":\"#abcdef\",\"demoHeight\":44}")||
       !readAppearanceForMerge(path,result)||result.value("demoHeight").toInt()!=44||
       result.value("demoColor").toString()!="#abcdef")return 3;
    const QJsonObject sentinel{{"untouched",true}};
    for(const QByteArray &bad: {QByteArray{},QByteArray("{broken"),QByteArray("[]"),
                               QByteArray(200001,'x')}) {
        if(!put(path,bad))return 4;
        result=sentinel;
        if(readAppearanceForMerge(path,result)||result!=sentinel||get(path)!=bad)return 5;
    }
    QByteArray boundary="{\"demoLarge\":\"";
    boundary.append(QByteArray(200000-boundary.size()-2,'x'));
    boundary.append("\"}");
    if(boundary.size()!=200000||!put(path,boundary)||!readAppearanceForMerge(path,result)||
        result.value("demoLarge").toString().size()!=200000-16)return 15;
    if(!put(path,boundary+" ")||readAppearanceForMerge(path,result)||get(path)!=boundary+" ")return 16;
    if(!put(path,"{}")||!readAppearanceForMerge(path,result)||!result.isEmpty())return 6;
    const QString link=dir.filePath("link.json");
    if(!QFile::link(path,link)||readAppearanceForMerge(link,result))return 7;
    if(!QFile::remove(path)||readAppearanceForMerge(link,result))return 8;
    const QString fifo=dir.filePath("fifo");
    if(::mkfifo(QFile::encodeName(fifo).constData(),0600)!=0||readAppearanceForMerge(fifo,result))return 9;
    if(readAppearanceForMerge(dir.path(),result)||readAppearanceForMerge(dir.filePath("missing/profile.json"),result))return 10;
    if(!put(path,"{\"demoHeight\":44}"))return 11;
    if(::geteuid()!=0){
        if(!QFile::setPermissions(path,QFileDevice::WriteOwner))return 12;
        result=sentinel;
        const bool rejected=!readAppearanceForMerge(path,result)&&result==sentinel;
        if(!QFile::setPermissions(path,QFileDevice::ReadOwner|QFileDevice::WriteOwner)||!rejected)return 13;
        if(get(path)!="{\"demoHeight\":44}")return 14;
    }
    qInfo()<<"APPEARANCE_PROFILE_READ: missing, valid, empty, invalid, oversized, symlink, FIFO and permissions cases passed";
    return 0;
}
