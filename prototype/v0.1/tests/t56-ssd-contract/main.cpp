// SPDX-License-Identifier: MIT
// Compile the exact private KWin selector against real Qt / embedded SO JS.
// The workspace/window doubles are intentionally not a native gesture test.
#include "ssd_selector.h"
#include <QCoreApplication>
#include <QDebug>
#include <QJsonDocument>
#include <initializer_list>

using namespace KWin;

int main(int argc, char **argv)
{
    QCoreApplication app(argc, argv);
    Window a(QStringLiteral("A"), QUuid(QStringLiteral("{00000000-0000-0000-0000-000000000001}")));
    Window b(QStringLiteral("B"), QUuid(QStringLiteral("{00000000-0000-0000-0000-000000000002}")));
    Window c(QStringLiteral("C"), QUuid(QStringLiteral("{00000000-0000-0000-0000-000000000003}")));
    Window d(QStringLiteral("C"), QUuid(QStringLiteral("{00000000-0000-0000-0000-000000000004}")));
    workspace()->windows = {&a, &b, &c, &d};
    SmartbarSsdSharedSelector selector;
    int count = 0;
    const auto check = [&](bool result, const char *what) {
        if (!result) { qCritical("FAIL %s", what); return false; }
        ++count; qInfo("PASS %s", what); return true;
    };
#define CHECK(test) do { if (!check(bool(test), #test)) return 1; } while (false)
    const auto group = [](std::initializer_list<Window *> ws) {
        QJsonArray ids;
        for (auto *w : ws) ids.append(w->internalId().toString());
        return QJsonObject{{QStringLiteral("ids"), ids}};
    };
    const auto row = [](Window *w, int r, bool braces = true) {
        return QJsonObject{{QStringLiteral("uuid"), w->internalId().toString(braces ? QUuid::WithBraces : QUuid::WithoutBraces)},
                           {QStringLiteral("row"), r}};
    };
    const QJsonObject ordered{
      {QStringLiteral("groups"), QJsonArray{group({&d, &c}), group({&b}), group({&a})}},
      {QStringLiteral("windows"), QJsonArray{row(&a,29),row(&b,17),row(&d,2),row(&c,8)}}
    };
    const auto next = [&](Window *w, int s, const QJsonObject &o) {
        return selector.selectOrdered(w,s,o).data();
    };
    CHECK(selector.ready());
    CHECK(next(&b,1,ordered)==&a);
    CHECK(next(&b,-1,ordered)==&d);
    CHECK(next(&a,1,ordered)==&c);
    CHECK(next(&c,1,ordered)==&d);
    CHECK(next(&b,4,ordered)==&b);
    CHECK(next(&b,0,ordered)==nullptr);
    CHECK(next(nullptr,1,ordered)==nullptr);
    CHECK(next(&b,1,QJsonObject{})==nullptr);
    // The exact data-only schema survives serialization: no app names, icons or
    // QObjects are required by the real QJSEngine.
    CHECK(next(&b,1,QJsonDocument::fromJson(QJsonDocument(ordered).toJson(QJsonDocument::Compact)).object())==&a);
    QJsonObject bad = ordered;
    bad[QStringLiteral("windows")] = QJsonArray{row(&a,29),row(&b,29),row(&c,8)};
    CHECK(next(&b,1,bad)==nullptr);
    bad[QStringLiteral("windows")] = QJsonArray{row(&a,29),row(&a,2,false),row(&b,17)};
    CHECK(next(&b,1,bad)==nullptr); // same canonical UUID even with different spelling
    bad[QStringLiteral("windows")] = QJsonArray{row(&a,29),row(&c,8)};
    CHECK(next(&b,1,bad)==nullptr);
    bad[QStringLiteral("windows")] = QJsonArray{row(&a,512),row(&b,17)};
    CHECK(next(&b,1,bad)==nullptr);
    auto fraction = row(&a,29); fraction[QStringLiteral("row")] = 0.5;
    bad[QStringLiteral("windows")] = QJsonArray{fraction,row(&b,17)};
    CHECK(next(&b,1,bad)==nullptr);
    auto bogus = row(&a,29); bogus[QStringLiteral("uuid")] = QStringLiteral("invalid");
    bad[QStringLiteral("windows")] = QJsonArray{bogus,row(&b,17)};
    CHECK(next(&b,1,bad)==nullptr);
    bad = ordered; bad[QStringLiteral("groups")] = QJsonArray{group({&a}),group({&c})};
    CHECK(next(&b,1,bad)==nullptr);
    bad = ordered; bad[QStringLiteral("extra")] = true;
    CHECK(next(&b,1,bad)==nullptr);
    auto metadata = group({&a}); metadata[QStringLiteral("name")] = QStringLiteral("not allowed");
    bad = ordered; bad[QStringLiteral("groups")] = QJsonArray{metadata,group({&b}),group({&c})};
    CHECK(next(&b,1,bad)==nullptr);
    QJsonArray oversized;
    for (int i=0;i<513;i++) oversized.append(b.internalId().toString());
    bad = ordered; bad[QStringLiteral("groups")] = QJsonArray{QJsonObject{{QStringLiteral("ids"),oversized}}};
    CHECK(next(&b,1,bad)==nullptr);
    a.skipped = true; CHECK(next(&b,1,ordered)==&c); a.skipped = false;
    a.desktop = false; CHECK(next(&b,1,ordered)==&c); a.desktop = true;
    a.activity = false; CHECK(next(&b,1,ordered)==&c); a.activity = true;
    a.fullscreen = true; CHECK(next(&b,1,ordered)==&c); a.fullscreen = false;
    a.requestedFullscreen = true; CHECK(next(&b,1,ordered)==&c); a.requestedFullscreen = false;
    a.deleted = true; CHECK(next(&b,1,ordered)==&c); a.deleted = false;
    a.input = false; CHECK(next(&b,1,ordered)==&c); a.input = true;
    a.special = true; CHECK(next(&b,1,ordered)==&c); a.special = false;
    a.client = false; CHECK(next(&b,1,ordered)==&c); a.client = true;
    workspace()->windows.removeAll(&a); CHECK(next(&b,1,ordered)==&c);
    workspace()->windows.append(&a);
    b.skipped = true; CHECK(next(&b,1,ordered)==nullptr); b.skipped = false;
    Window duplicate(QStringLiteral("duplicate"), a.internalId());
    workspace()->windows.append(&duplicate); CHECK(next(&b,1,ordered)==nullptr);
    workspace()->windows.removeAll(&duplicate);
    CHECK(next(&b,1,ordered)==&a);
    CHECK(selector.select(&b,1).data()==&c); // provisional selector's pre-existing order unchanged
    qInfo("T56_QT_ORDER_CONTRACT=%d/%d real_QJson_QJSEngine double_KWin_no_native_input", count,count);
    return 0;
}
