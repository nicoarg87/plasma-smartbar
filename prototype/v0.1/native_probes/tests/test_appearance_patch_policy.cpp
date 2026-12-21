// SPDX-License-Identifier: MIT
#include "../appearance_profile_store.h"
#include <QTemporaryDir>
#include <QCoreApplication>
#include <QFile>
#include <QJsonDocument>
#include <QJsonArray>
#include <QRegularExpression>
#include <QSet>
#include <QDebug>

static QString read(const QString &path) {
    QFile f(path);
    return f.open(QIODevice::ReadOnly) ? QString::fromUtf8(f.readAll()) : QString{};
}
static int fail(const QString &key) { qCritical() << "APPEARANCE_PATCH_POLICY failed:" << key; return 1; }

int main(int argc,char **argv) {
    QCoreApplication app(argc,argv);
    if(argc!=4) return 2;
    const QString runtime=read(QString::fromLocal8Bit(argv[1]));
    const QString host=read(QString::fromLocal8Bit(argv[2]));
    const QString policy=read(QString::fromLocal8Bit(argv[3]));
    const auto keyBlock=QRegularExpression("var visualKeys = (\\[[\\s\\S]*?\\n\\])").match(runtime);
    if(!keyBlock.hasMatch()) return fail("producer list");
    QString list=keyBlock.captured(1);
    list.remove(QRegularExpression("//[^\\n]*"));
    const QJsonArray names=QJsonDocument::fromJson(list.toUtf8()).array();
    QSet<QString> expected,actual;
    QJsonObject defaults;
    for(const auto &entry:names) {
        const QString name=entry.toString();
        if(name.isEmpty())return fail("empty producer name");
        QString key="demo"+name.left(1).toUpper()+name.mid(1);
        if(expected.contains(key))return fail(key);
        expected.insert(key);
        const auto prop=QRegularExpression("(?m)^\\s*property \\w+ "+QRegularExpression::escape(name)+": ([^\\n]+)").match(host);
        if(!prop.hasMatch())return fail(key+" missing property");
        QString literal=prop.captured(1).section(" //",0,0).trimmed();
        if(literal.startsWith("(")&&literal.endsWith(")"))literal=literal.mid(1,literal.size()-2);
        const QJsonArray parsed=QJsonDocument::fromJson(("["+literal+"]").toUtf8()).array();
        if(parsed.size()!=1)return fail(key+" default is not literal");
        const QJsonValue value=parsed.at(0);
        if(!AppearancePatch::validValue(key,value))return fail(key+" valid default");
        if(AppearancePatch::validValue(key,QJsonValue(QJsonValue::Null)))return fail(key+" null");
        if(AppearancePatch::validValue(key,QJsonArray{1,2}))return fail(key+" array");
        if(!value.isBool()&&AppearancePatch::validValue(key,true))return fail(key+" boolean");
        if(!value.isDouble()&&AppearancePatch::validValue(key,12))return fail(key+" number");
        if(!value.isString()&&AppearancePatch::validValue(key,QStringLiteral("false")))return fail(key+" string");
        defaults.insert(key,value);
    }
    auto matches=QRegularExpression("if \\(key == QLatin1String\\(\\\"(demo[A-Za-z0-9]+)\\\"\\)\\)").globalMatch(policy);
    while(matches.hasNext()) {
        const QString key=matches.next().captured(1);
        if(actual.contains(key))return fail(key+" duplicate rule");
        actual.insert(key);
    }
    if(expected.isEmpty()||expected!=actual||!AppearancePatch::validPatch(defaults))return fail("complete producer patch");
    for(const QString &key: {QString("demoUnknown"),QString("demoMalvinaAllowChatGpt"),QString("demoWallpaperPath"),QString("demoPositionProfiles")}) {
        QJsonObject mixed=defaults;
        mixed.insert(key,true);
        if(AppearancePatch::validValue(key,true)||AppearancePatch::validPatch(mixed))return fail(key);
    }
    if(AppearancePatch::validPatch({}))return fail("empty patch");
    struct Case { const char *key; QJsonValue value; bool valid; };
    const Case cases[]={
        {"demoPanelHeight",40,true},{"demoPanelHeight",120,true},{"demoPanelHeight",39,false},{"demoPanelHeight",121,false},
        {"demoSoledadHeight",116,true},{"demoSoledadHeight",117,false},{"demoSoledadRadius",-1,false},
        {"demoSoledadShape","leftRoundRightSquare",true},{"demoSoledadShape","unknown",false},
        {"demoMalvinaShape","capsule",true},{"demoSoledadGradientColorCount",2.5,false},{"demoSoledadGradientColorCount",3,true},
        {"demoSoledadOpacity",0,true},{"demoSoledadOpacity",1,true},{"demoSoledadOpacity",1.001,false},
        {"demoSoledadColor","#804e8499",true},{"demoSoledadColor","not-a-color",false},
        {"demoAutoCollapseSO","false",false},{"demoAutoCollapseSO",false,true},
        {"demoSoLogoZoom",4,true},{"demoSoLogoZoom",4.1,false},{"demoSoLogoPanX",-1,true},{"demoSoLogoPanY",-1.1,false},
        {"demoSoLogoRotation",-180,true},{"demoSoLogoRotation",181,false},
        {"demoSoTextLabel",QString(24,'a'),true},{"demoSoTextLabel",QString(25,'a'),false},
        {"demoSoLogoPath","file:///home/example/imagen con espacio.gif",true},{"demoSoLogoPath","",true},
        {"demoSoActivityTrailPercent",85,true},{"demoSoActivityTrailPercent",86,false},
        {"demoLauncherListMotion",false,true},{"demoLauncherListMotion","false",false},
        {"demoLauncherCarouselMotion",true,true},{"demoLauncherCarouselMotion",0,false},
        {"demoTrayIconMotion",false,true},{"demoTrayIconMotion","true",false},
        {"demoLauncherMaxSlots",20,true},{"demoLauncherMaxSlots",21,false}
    };
    for(const auto &c:cases)if(AppearancePatch::validValue(QLatin1String(c.key),c.value)!=c.valid)return fail(QLatin1String(c.key));
    // Both Qt API spellings must retain the accepted formats and reject
    // empty, invalid, overlong, or non-string colors before persisting.
    const Case colors[]={
        {"demoSoledadColor","#abc",true},{"demoSoledadColor","#aabbcc",true},
        {"demoSoledadColor","#80aabbcc",true},{"demoSoledadColor","red",true},
        {"demoSoledadColor","transparent",true},{"demoSoledadColor","",false},
        {"demoSoledadColor","#12",false},{"demoSoledadColor","#xyz",false},
        {"demoSoledadColor",QString(65,'a'),false},{"demoSoledadColor",42,false}
    };
    for (const auto &c:colors)
        if (AppearancePatch::validColor(c.value)!=c.valid) return fail("color format/length");
    auto outline=defaults.value("demoOutlineConfig").toObject();
    outline.remove("grip");
    if(AppearancePatch::validValue("demoOutlineConfig",outline))return fail("missing outline");
    outline=defaults.value("demoOutlineConfig").toObject();
    auto record=outline.value("grip").toObject();
    record.insert("width",999);
    outline.insert("grip",record);
    if(AppearancePatch::validValue("demoOutlineConfig",outline))return fail("outline range");
    // Use the same disk transaction as the production bridge, never a live profile.
    QTemporaryDir temp;
    if(!temp.isValid())return fail("temp profile");
    const QString path=temp.filePath("appearance.json");
    auto encode=[](const QJsonObject &obj){return QString::fromUtf8(QJsonDocument(obj).toJson(QJsonDocument::Compact));};
    auto put=[&](const QString &raw){QFile f(path);const QByteArray b=raw.toUtf8();
        return f.open(QIODevice::WriteOnly|QIODevice::Truncate)&&f.write(b)==b.size();};
    if(!saveAppearanceProfilePatch(path,encode(defaults)))return fail("full valid write");
    if(QJsonDocument::fromJson(read(path).toUtf8()).object()!=defaults)return fail("full roundtrip");
    QJsonObject legacy=defaults;
    legacy.insert("legacyUnmapped",QJsonObject{{"value",42}});
    if(!put(encode(legacy)))return fail("legacy setup");
    const QJsonObject partial{{"demoSoledadOpacity",0.6},{"demoAutoCollapseSO",false}};
    if(!saveAppearanceProfilePatch(path,encode(partial)))return fail("partial save");
    for(auto it=partial.begin();it!=partial.end();++it)legacy.insert(it.key(),it.value());
    if(QJsonDocument::fromJson(read(path).toUtf8()).object()!=legacy)return fail("merge preservation");
    const QString previous=read(path);
    QJsonObject invalid=partial;invalid.insert("demoMalvinaAllowChatGpt",true);
    if(saveAppearanceProfilePatch(path,encode(invalid))||read(path)!=previous)return fail("unknown mixed patch");
    invalid=partial;invalid.insert("demoSoledadRadius",-2);
    if(saveAppearanceProfilePatch(path,encode(invalid))||read(path)!=previous)return fail("range mixed patch");
    if(saveAppearanceProfilePatch(path,"{broken")||read(path)!=previous)return fail("invalid patch JSON");
    if(saveAppearanceProfilePatch(path,QString(40001,'x'))||read(path)!=previous)return fail("patch byte limit");
    {
        QLockFile held(path+".lock");
        if(!held.tryLock(0))return fail("lock setup");
        if(saveAppearanceProfilePatch(path,encode(partial))||read(path)!=previous)return fail("locked profile unchanged");
    }
    for(const QString &bad: {QString{},QString("{broken"),QString("[]"),QString(200001,'x')}) {
        if(!put(bad)||saveAppearanceProfilePatch(path,encode(partial))||read(path)!=bad)return fail("corrupt profile unchanged");
    }
    const QString huge=encode(QJsonObject{{"legacyLarge",QString(199975,'x')}});
    if(huge.toUtf8().size()>200000||!put(huge)||
       saveAppearanceProfilePatch(path,encode(partial))||read(path)!=huge)return fail("merged byte limit");
    qInfo()<<"APPEARANCE_PROFILE_STORE: full and partial roundtrip, legacy preservation, rejected changes, lock and size limits passed";
    qInfo()<<"APPEARANCE_PATCH_POLICY: producer keys and defaults="<<expected.size()<<"complete patch, unknown fields, types, ranges and outline passed";
    return 0;
}
