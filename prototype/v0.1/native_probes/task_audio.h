// SPDX-License-Identifier: MIT
#pragma once
#include <QObject>
#include <QVariantList>
#include <QVariantMap>
#include <QTimer>
#include <QElapsedTimer>
#include <QDebug>
#include <QHash>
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
        if (!loop) { qWarning()<<"SmartBar audio: detection_error (mainloop)"; return; }
        connect(&pump, &QTimer::timeout, this, &TaskAudio::tick);
        pump.start(80);
        start();
#else
        if (enabled) qWarning()<<"SmartBar audio: dependency_missing; compilado sin libpulse; controles no disponibles";
#endif
    }
    ~TaskAudio() override {
#ifdef SMARTBAR_HAS_PULSE
        pump.stop();
        discardConnection();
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
    static constexpr qint64 timeoutMs=5000;
    QElapsedTimer connectionAge, readAge;
    QString lastHealth;
    bool hadReady=false;
    quint64 generation=0;
    QHash<uint32_t,QVariantMap> clients;
    struct Write {
        TaskAudio *self; QString key; int mute; int volume;
        uint32_t index; uint32_t client;
        QVariantMap clientIdentity;
        bool clientSeen=false;
        bool streamDone=false;
        bool actionPending=false;
        bool accepted=false;
        QElapsedTimer age;
    };
    QList<Write*> writes;
    QHash<QString,int> queuedVolumes;
    static QString prop(pa_proplist *p, const char *name) {
        const char *s=p ? pa_proplist_gets(p,name) : nullptr;
        return s ? QString::fromUtf8(s) : QString();
    }
    static QVariantMap identity(pa_proplist *p) {
        return {{"appId",prop(p,PA_PROP_APPLICATION_ID)},
                {"pid",prop(p,PA_PROP_APPLICATION_PROCESS_ID)},
                {"binary",prop(p,PA_PROP_APPLICATION_PROCESS_BINARY)},
                {"iconName",prop(p,PA_PROP_APPLICATION_ICON_NAME)},
                {"portalAppId",prop(p,"pipewire.access.portal.app_id")}};
    }
    static QString identityKey(const QVariantMap &id) {
        QString result;
        for (const auto &name : {"appId","pid","binary","iconName","portalAppId"}) {
            const QString value=id.value(name).toString();
            result+=QString::number(value.size())+":"+value;
        }
        const QString start=TaskAudioProcessIdentity::processStart(id.value("pid").toString());
        return result+":"+start;
    }
    QString key(const pa_sink_input_info *i, const QVariantMap &clientIdentity) const {
        return QString::number(generation)+":"+QString::number(i->index)+":"+
            QString::number(i->client)+":"+identityKey(identity(i->proplist))+":"+
            identityKey(clientIdentity);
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
    void health(const QString &state) {
        if (lastHealth==state) return;
        lastHealth=state;
        if (state==QStringLiteral("ready")) qInfo()<<"SmartBar audio: proveedor de reproducción conectado";
        else qWarning()<<"SmartBar audio: estado="<<state;
    }
    void discardConnection() {
        // Cancel the context and its callbacks before freeing write userdata.
        if (ctx) {
            pa_context_set_state_callback(ctx,nullptr,nullptr);
            pa_context_set_subscribe_callback(ctx,nullptr,nullptr);
            pa_context_disconnect(ctx); pa_context_unref(ctx); ctx=nullptr;
        }
        qDeleteAll(writes); writes.clear(); queuedVolumes.clear();
        connectionAge.invalidate(); readAge.invalidate();
        reading=false; dirty=true; clients.clear(); pending.clear();
    }
    void unavailable(const QString &state) {
        health(state); discardConnection();
        retry=0; publish({});
    }
    QString failureState() const {
        if (hadReady) return QStringLiteral("service_lost");
        if (ctx && pa_context_errno(ctx)==PA_ERR_CONNECTIONREFUSED)
            return QStringLiteral("service_unavailable");
        return QStringLiteral("detection_error");
    }
    void start() {
        discardConnection();
        ++generation; hadReady=false; idleTicks=0; publish({});
        ctx=pa_context_new(pa_mainloop_get_api(loop),"Plasma SmartBar");
        if (!ctx) { health(QStringLiteral("detection_error")); return; }
        connectionAge.start();
        pa_context_set_state_callback(ctx, [](pa_context *c, void *data) {
            auto *s=static_cast<TaskAudio*>(data);
            if (pa_context_get_state(c)==PA_CONTEXT_READY) {
                pa_context_set_subscribe_callback(c, [](pa_context*,pa_subscription_event_type_t,uint32_t,void *d){
                    static_cast<TaskAudio*>(d)->dirty=true;
                },s);
                if (auto *op=pa_context_subscribe(c, pa_subscription_mask_t(PA_SUBSCRIPTION_MASK_SINK_INPUT | PA_SUBSCRIPTION_MASK_CLIENT), nullptr,nullptr))
                    pa_operation_unref(op);
                s->dirty=true;
                s->hadReady=true;
                s->connectionAge.invalidate();
                s->health(QStringLiteral("ready"));
            }
        },this);
        if (pa_context_connect(ctx,nullptr,PA_CONTEXT_NOAUTOSPAWN,nullptr)<0) {
            unavailable(failureState());
        }
    }
    void tick() {
        for (int i=0;i<32;++i) {
            const int result=pa_mainloop_iterate(loop,0,nullptr);
            if (result<0) { unavailable(QStringLiteral("detection_error")); return; }
            if (result==0) break;
        }
        if (!ctx) {
            if (++retry>=25) { retry=0; start(); }
            return;
        }
        if (!PA_CONTEXT_IS_GOOD(pa_context_get_state(ctx))) { unavailable(failureState()); return; }
        if (connectionAge.isValid() && connectionAge.elapsed()>=timeoutMs) {
            unavailable(QStringLiteral("connection_timeout")); return;
        }
        if (reading && readAge.isValid() && readAge.elapsed()>=timeoutMs) {
            unavailable(QStringLiteral("read_timeout")); return;
        }
        if (std::any_of(writes.cbegin(),writes.cend(),[](const Write *w){ return w->age.elapsed()>=timeoutMs; })) {
            unavailable(QStringLiteral("write_timeout")); return;
        }
        retry=0;
        // Recover from missed subscriptions with a low-frequency refresh.
        if (++idleTicks>=63) { idleTicks=0; dirty=true; }
        if (pa_context_get_state(ctx)!=PA_CONTEXT_READY || reading || !dirty) return;
        dirty=false; reading=true; readAge.start(); pending.clear(); clients.clear();
        // Query client identity first, then the playback streams that reference it.
        auto *op=pa_context_get_client_info_list(ctx,[](pa_context*,const pa_client_info *i,int eol,void *d) {
            auto *s=static_cast<TaskAudio*>(d);
            if (eol) {
                if (eol<0) { s->readFailed(); return; }
                s->readStreams();
                return;
            }
            if (i && s->clients.size()<4096) s->clients.insert(i->index,identity(i->proplist));
        },this);
        if (op) pa_operation_unref(op); else readFailed();
    }
    void readFailed() {
        reading=false; readAge.invalidate(); clients.clear(); pending.clear();
        health(QStringLiteral("detection_error")); publish({});
    }
    void readStreams() {
        auto *op=pa_context_get_sink_input_info_list(ctx,[](pa_context*,const pa_sink_input_info *i,int eol,void *d) {
            auto *s=static_cast<TaskAudio*>(d);
            if (eol) {
                if (eol<0) { s->readFailed(); return; }
                s->reading=false; s->readAge.invalidate(); s->health(QStringLiteral("ready"));
                s->publish(s->pending); return;
            }
            if (!i || !i->proplist || s->pending.size()>=256) return;
            const auto stream=identity(i->proplist);
            const auto client=s->clients.value(i->client);
            const QString pid=client.value("pid").toString().isEmpty()
                ? stream.value("pid").toString() : client.value("pid").toString();
            const auto ancestors=TaskAudioProcessIdentity::sameExecutableAncestors(pid);
            // Keep identities separate: portal IDs take precedence in policy.
            s->pending.append(QVariantMap{
                {"key",s->key(i,client)}, {"index",i->index}, {"clientIndex",i->client},
                {"appId",stream.value("appId")}, {"pid",pid},
                {"ancestorPids",ancestors}, {"binary",stream.value("binary")},
                {"iconName",stream.value("iconName")},
                {"portalAppId",stream.value("portalAppId")},
                {"clientIdentity",client},
                {"muted",bool(i->mute)}, {"playing",!i->corked},
                {"writable",bool(i->has_volume && i->volume_writable)},
                {"volume",i->has_volume ? int(qRound(100.0*pa_cvolume_max(&i->volume)/PA_VOLUME_NORM)):0}
            });
        },this);
        if (op) pa_operation_unref(op); else readFailed();
    }
    static void writeFinished(pa_context*,int success,void *data) {
        auto *w=static_cast<Write*>(data);
        auto *s=w->self;
        w->actionPending=false;
        w->accepted=success!=0;
        if (success && w->volume>=0)
            qInfo()<<"SmartBar audio: volumen de reproducción confirmado="<<w->volume;
        else if (success)
            qInfo()<<"SmartBar audio: cambio de reproducción confirmado por servidor";
        else qWarning()<<"SmartBar audio: servidor rechazó cambio de reproducción";
        if (w->streamDone) s->finishWrite(w);
    }
    void finishWrite(Write *w) {
        const QString key=w->key;
        const bool accepted=w->accepted;
        const bool isVolume=w->volume>=0;
        const bool hasNext=isVolume && queuedVolumes.contains(key);
        const int next=hasNext ? queuedVolumes.take(key) : -1;
        writes.removeOne(w); delete w; dirty=true;
        if (!accepted)
            qWarning()<<"SmartBar audio: solicitud no aplicada; identidad o flujo no disponible";
        // Only the latest queued value survives. A write is serialized through
        // both the stream-list terminator and the server's acknowledgement.
        if (accepted && hasNext)
            dispatch(QVariantList{QVariant(key)},-1,next);
    }
    void validateStreamAndWrite(Write *w) {
        auto *op=pa_context_get_sink_input_info(ctx,w->index,
            [](pa_context *c,const pa_sink_input_info *i,int eol,void *d) {
                auto *w=static_cast<Write*>(d); auto *s=w->self;
                if (eol) {
                    w->streamDone=true;
                    if (!w->actionPending) s->finishWrite(w);
                    return;
                }
                if (!i || s->key(i,w->clientIdentity)!=w->key) return;
                pa_operation *action=nullptr;
                if (w->mute>=0) action=pa_context_set_sink_input_mute(c,i->index,w->mute,&TaskAudio::writeFinished,w);
                else if (i->has_volume && i->volume_writable && pa_cvolume_valid(&i->volume)) {
                    pa_cvolume v=i->volume;
                    pa_cvolume_scale(&v,pa_volume_t(PA_VOLUME_NORM*double(w->volume)/100.0));
                    action=pa_context_set_sink_input_volume(c,i->index,&v,&TaskAudio::writeFinished,w);
                }
                if (action) { w->actionPending=true; pa_operation_unref(action); }
            },w);
        if (op) pa_operation_unref(op); else finishWrite(w);
    }
    void dispatch(const QVariantList &keys,int mute,int volume) {
        if (!ctx || pa_context_get_state(ctx)!=PA_CONTEXT_READY || keys.size()>256) return;
        for (const auto &entry:rows) {
            const auto row=entry.toMap();
            const auto k=row.value("key").toString();
            if (!keys.contains(QVariant(k))) continue;
            if (volume>=0 && std::any_of(writes.cbegin(),writes.cend(),[&k](const Write *w){ return w->key==k && w->volume>=0; })) {
                queuedVolumes.insert(k,volume);
                continue;
            }
            if (writes.size()>=256) continue;
            auto *w=new Write{this,k,mute,volume,row.value("index").toUInt(),
                row.value("clientIndex").toUInt(),{},false};
            w->age.start();
            writes.append(w);
            if (w->client==PA_INVALID_INDEX) { validateStreamAndWrite(w); continue; }
            // Refresh the owning client before every write; a stale UI key
            // must not control a new client even if a stream index is reused.
            auto *op=pa_context_get_client_info(ctx,w->client,
                [](pa_context*,const pa_client_info *i,int eol,void *d) {
                    auto *w=static_cast<Write*>(d); auto *s=w->self;
                    if (eol) {
                        if (eol>0 && w->clientSeen) s->validateStreamAndWrite(w);
                        else s->finishWrite(w);
                        return;
                    }
                    if (i && i->index==w->client) {
                        w->clientIdentity=identity(i->proplist);
                        w->clientSeen=true;
                    }
                },w);
            if (op) pa_operation_unref(op); else finishWrite(w);
        }
    }
#endif
};
