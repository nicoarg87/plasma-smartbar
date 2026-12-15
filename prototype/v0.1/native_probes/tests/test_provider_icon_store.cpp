// SPDX-License-Identifier: MIT
#include "../provider_icon_store.h"
#include <QCoreApplication>
#include <QDebug>
int main(int argc,char **argv) {
    QCoreApplication app(argc,argv);
    QTemporaryDir temp;
    if (!temp.isValid()) qFatal("temporary home failed");
    qputenv("XDG_DATA_HOME",temp.path().toUtf8());
    auto check=[](bool ok,const char *message){if(!ok) qFatal("%s",message);};
    ProviderIconStore store;
    const QString original=QDir(temp.path()).filePath("source.png");
    QImage image(100,60,QImage::Format_RGBA8888);
    image.fill(QColor("#baddff"));
    check(image.save(original,"PNG"),"source creation");
    QFile beforeFile(original);
    check(beforeFile.open(QIODevice::ReadOnly),"source read");
    const QByteArray before=beforeFile.readAll(); beforeFile.close();
    check(!store.stage(QUrl("https://example.com/brand.png")).value("ok").toBool(),"network refused");
    const auto result=store.stage(QUrl::fromLocalFile(original));
    check(result.value("ok").toBool(),"import");
    const QString key=result.value("key").toString();
    const QUrl preview=store.preview(key);
    check(preview.isLocalFile() && store.installed(key).isEmpty(),"staged only");
    check(store.commit(key),"commit");
    const QUrl installed=store.installed(key);
    check(installed.isLocalFile() && installed!=preview,"private installed file");
    const QFileInfo info(installed.toLocalFile());
    check(!(info.permissions() & (QFileDevice::ReadGroup|QFileDevice::ReadOther)),"private permissions");
    check(store.commit(key),"deduplication");
    store.discard();
    check(!QFileInfo::exists(preview.toLocalFile()),"staging removed");
    check(store.preview(key)==installed,"saved icon retained");
    // Nueva instancia, sin staging ni archivo de origen: equivale a recarga
    // del almacén privado al reiniciar el proceso.
    ProviderIconStore reopened;
    check(reopened.installed(key)==installed,"new store sees committed icon");
    check(reopened.commit(key),"new store can reuse committed key");
    check(store.installed("../source").isEmpty() && !store.commit("../source"),"traversal rejected");
    QFile afterFile(original);
    check(afterFile.open(QIODevice::ReadOnly) && afterFile.readAll()==before,"original unchanged");
    afterFile.close();
    check(QFile::remove(original),"remove test source");
    check(reopened.preview(key)==installed && !QImage(installed.toLocalFile()).isNull(),
          "saved pixels survive removal of original");
    const QString invalid=QDir(temp.path()).filePath("invalid.png");
    QFile bad(invalid); check(bad.open(QIODevice::WriteOnly),"bad fixture");bad.write("not an image");bad.close();
    check(!store.stage(QUrl::fromLocalFile(invalid)).value("ok").toBool(),"invalid content refused");
    qInfo()<<"PROVIDER_ICON_STORE: staging, private commit, dedup, invalid and remote rejection, original intact";
    return 0;
}
