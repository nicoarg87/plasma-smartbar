// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QVariantList>
#include <QVariantMap>
#include <QTimer>
#include <QDebug>
#include <algorithm>
#include <QtMath>
#include <QtAlgorithms>
#include <utility>
#ifdef SMARTBAR_HAS_PULSE
#include <pulse/pulseaudio.h>
#include "task_audio_process_identity.h"
#endif

// Playback only. No sinks, sources, microphone, defaults or server settings.
class TaskAudio : public QObject {
    Q_OBJECT
    Q_PROPERTY(QVariantList streams READ streams NOTIFY changed)
public:
    explicit TaskAudio(bool enabled, QObject *parent=nullptr) : QObject(parent) {
#ifdef SMARTBAR_HAS_PULSE
        if (!enabled) return;
        loop = pa_mainloop_new();
        if (!loop) { qWarning()<<"SmartBar audio: no se pudo crear bucle de audio"; return; }
        connect(&pump, &QTimer::timeout, this, &TaskAudio::tick);
        pump.start(80);
        start();
#else
        if (enabled) qWarning()<<"SmartBar audio: compilado sin libpulse; controles no disponibles";
#endif
    }
    ~TaskAudio() override {
#ifdef SMARTBAR_HAS_PULSE
        pump.stop();
        if (ctx) { pa_context_disconnect(ctx); pa_context_unref(ctx); }
        qDeleteAll(writes); writes.clear();
        if (loop) pa_mainloop_free(loop);
#endif
    }
    QVariantList streams() const { return rows; }
    Q_INVOKABLE void setMuted(const QVariantList &keys, bool muted) {
#ifdef SMARTBAR_HAS_PULSE
        dispatch(keys, muted ? 1 : 0, -1);
#else
        Q_UNUSED(keys); Q_UNUSED(muted);
#endif
    }
    Q_INVOKABLE void setVolume(const QVariantList &keys, int percent) {
#ifdef SMARTBAR_HAS_PULSE
        if (percent < 0 || percent > 100) return;
        dispatch(keys, -1, percent);
#else
        Q_UNUSED(keys); Q_UNUSED(percent);
#endif
    }
signals:
    void changed();
private:
    QVariantList rows;
#ifdef SMARTBAR_HAS_PULSE
    pa_mainloop *loop=nullptr;
    pa_context *ctx=nullptr;
    QTimer pump;
    QVariantList pending;
    bool dirty=true, reading=false;
    int retry=0, idleTicks=0;
    int lastCount=-1, lastWritable=-1, lastAncestors=-1;
    bool warnedDisconnected=false;
    quint64 generation=0;
    struct Write { TaskAudio *self; QString key; int mute; int volume; };
    QList<Write*> writes;
    static QString prop(pa_proplist *p, const char *name) {
        const char *s=p ? pa_proplist_gets(p,name) : nullptr;
        return s ? QString::fromUtf8(s) : QString();
    }
    QString key(const pa_sink_input_info *i) const {
        return QString::number(generation)+":"+QString::number(i->index)+":"+
            QString::number(i->client)+":"+prop(i->proplist,PA_PROP_APPLICATION_PROCESS_ID)+":"+
            prop(i->proplist,PA_PROP_APPLICATION_ID)+":"+
            prop(i->proplist,PA_PROP_APPLICATION_PROCESS_BINARY)+":"+
            prop(i->proplist,PA_PROP_APPLICATION_ICON_NAME)+":"+
            TaskAudioProcessIdentity::processStart(prop(i->proplist,PA_PROP_APPLICATION_PROCESS_ID));
    }
    void publish(QVariantList next) {
        int writable=0, ancestry=0;
        for (const auto &item:next) {
            const auto row=item.toMap();
            if (row.value("writable").toBool()) ++writable;
            if (!row.value("ancestorPids").toStringList().isEmpty()) ++ancestry;
        }
        if (next.size()!=lastCount || writable!=lastWritable || ancestry!=lastAncestors) {
            lastCount=next.size(); lastWritable=writable; lastAncestors=ancestry;
            qInfo()<<"SmartBar audio: sesiones="<<lastCount<<"volumen ajustable="<<writable
                   <<"con proceso padre del mismo ejecutable="<<ancestry;
        }
        if (rows == next) return;
        rows=std::move(next); emit changed();
    }
    void start() {
        if (ctx) { pa_context_disconnect(ctx); pa_context_unref(ctx); ctx=nullptr; }
        qDeleteAll(writes); writes.clear();
        ++generation; reading=false; dirty=true; pending.clear(); publish({});
        ctx=pa_context_new(pa_mainloop_get_api(loop),"Plasma SmartBar");
        if (!ctx) return;
        pa_context_set_state_callback(ctx, [](pa_context *c, void *data) {
            auto *s=static_cast<TaskAudio*>(data);
            if (pa_context_get_state(c)==PA_CONTEXT_READY) {
                pa_context_set_subscribe_callback(c, [](pa_context*,pa_subscription_event_type_t,uint32_t,void *d){
                    static_cast<TaskAudio*>(d)->dirty=true;
                },s);
                if (auto *op=pa_context_subscribe(c, PA_SUBSCRIPTION_MASK_SINK_INPUT, nullptr,nullptr))
                    pa_operation_unref(op);
                s->dirty=true;
                s->warnedDisconnected=false;
                qInfo()<<"SmartBar audio: proveedor de reproducción conectado";
            }
        },this);
        if (pa_context_connect(ctx,nullptr,PA_CONTEXT_NOAUTOSPAWN,nullptr)<0) {
            pa_context_unref(ctx); ctx=nullptr;
        }
    }
    void tick() {
        for (int i=0;i<32 && pa_mainloop_iterate(loop,0,nullptr)>0;++i) {}
        if (!ctx || !PA_CONTEXT_IS_GOOD(pa_context_get_state(ctx))) {
            publish({});
            if (!warnedDisconnected) { qWarning()<<"SmartBar audio: servidor de reproducción no disponible"; warnedDisconnected=true; }
            if (++retry>=25) { retry=0; start(); }
            return;
        }
        retry=0;
        // Recover from missed subscriptions with a low-frequency refresh.
        if (++idleTicks>=63) { idleTicks=0; dirty=true; }
        if (pa_context_get_state(ctx)!=PA_CONTEXT_READY || reading || !dirty) return;
        dirty=false; reading=true; pending.clear();
        auto *op=pa_context_get_sink_input_info_list(ctx,[](pa_context*,const pa_sink_input_info *i,int eol,void *d) {
            auto *s=static_cast<TaskAudio*>(d);
            if (eol) { s->reading=false; s->publish(eol>0?s->pending:QVariantList{}); return; }
            if (!i || !i->proplist || s->pending.size()>=256) return;
            const QString app=prop(i->proplist, PA_PROP_APPLICATION_ID);
            const QString pid=prop(i->proplist, PA_PROP_APPLICATION_PROCESS_ID);
            const QString binary=prop(i->proplist, PA_PROP_APPLICATION_PROCESS_BINARY);
            const QString icon=prop(i->proplist, PA_PROP_APPLICATION_ICON_NAME);
            if (app.isEmpty() && pid.isEmpty() && (binary.isEmpty() || icon.isEmpty())) return;
            const auto ancestors=TaskAudioProcessIdentity::sameExecutableAncestors(pid);
            s->pending.append(QVariantMap{
                {"key",s->key(i)}, {"index",i->index}, {"appId",app}, {"pid",pid},
                {"ancestorPids",ancestors},
                {"binary",binary}, {"iconName",icon},
                {"muted",bool(i->mute)}, {"playing",!i->corked},
                {"writable",bool(i->has_volume && i->volume_writable)},
                {"volume",i->has_volume ? int(qRound(100.0*pa_cvolume_max(&i->volume)/PA_VOLUME_NORM)):0}
            });
        },this);
        if (op) pa_operation_unref(op); else { reading=false; publish({}); }
    }
    static void writeFinished(pa_context*,int success,void *data) {
        auto *s=static_cast<TaskAudio*>(data);
        s->dirty=true;
        if (success) qInfo()<<"SmartBar audio: cambio de reproducción confirmado por servidor";
        else qWarning()<<"SmartBar audio: servidor rechazó cambio de reproducción";
    }
    void dispatch(const QVariantList &keys,int mute,int volume) {
        if (!ctx || pa_context_get_state(ctx)!=PA_CONTEXT_READY || keys.size()>256) return;
        for (const auto &entry:rows) {
            const auto row=entry.toMap();
            const auto k=row.value("key").toString();
            if (!keys.contains(QVariant(k)) || writes.size()>=256) continue;
            auto *w=new Write{this,k,mute,volume};
            writes.append(w);
            auto *op=pa_context_get_sink_input_info(ctx,row.value("index").toUInt(),
                [](pa_context *c,const pa_sink_input_info *i,int eol,void *d) {
                    auto *w=static_cast<Write*>(d); auto *s=w->self;
                    if (eol) { s->writes.removeOne(w); delete w; s->dirty=true; return; }
                    if (!i || s->key(i)!=w->key) return;
                    pa_operation *action=nullptr;
                    if (w->mute>=0) action=pa_context_set_sink_input_mute(c,i->index,w->mute,&TaskAudio::writeFinished,s);
                    else if (i->has_volume && i->volume_writable && pa_cvolume_valid(&i->volume)) {
                        pa_cvolume v=i->volume;
                        pa_cvolume_scale(&v,pa_volume_t(PA_VOLUME_NORM*double(w->volume)/100.0));
                        action=pa_context_set_sink_input_volume(c,i->index,&v,&TaskAudio::writeFinished,s);
                    }
                    if (action) pa_operation_unref(action);
                },w);
            if (op) pa_operation_unref(op); else { writes.removeOne(w); delete w; }
        }
    }
#endif
};
