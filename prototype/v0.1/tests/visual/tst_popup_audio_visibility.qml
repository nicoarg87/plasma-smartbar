// SPDX-License-Identifier: MIT
// Real QML dependency tracking using production expressions and audio policy;
// synthetic windows/streams, no LayerShell, no actions or audio server.
import QtQuick
import QtTest
import "current/TaskAudioPolicy.js" as AudioPolicy
Item {
    width: 10; height: 10
    QtObject {
        id: provider
        property var streams: []
    }
    component Resolver: QtObject {
        property var counts: ({calls:0})
        function audioForWindows(uuids) {
            counts.calls++
            const identities=[]
            for (const uuid of uuids) {
                if (uuid === "uuid-0") identities.push({appId:"org.app0",pid:100})
                if (uuid === "uuid-1") identities.push({appId:"org.app1",pid:101})
            }
            return AudioPolicy.stateForIdentities(provider.streams, identities)
        }
    }
    Resolver { id: probe }
    Resolver { id: baselineProbe }
    QtObject {
        id: taskThumbnail
        property bool visible: false
        property string windowUuid: ""
        property var audioState: taskThumbnail.visible ? probe.audioForWindows([windowUuid]) : AudioPolicy.stateForIdentities([], [])
    }
    QtObject {
        id: groupPicker
        property bool visible: false
        property var groupUuids: []
        property var audioState: groupPicker.visible ? probe.audioForWindows(groupUuids) : AudioPolicy.stateForIdentities([], [])
    }
    QtObject {
        id: referenceThumb
        property var audioState: baselineProbe.audioForWindows([taskThumbnail.windowUuid])
    }
    QtObject {
        id: referenceGroup
        property var audioState: baselineProbe.audioForWindows(groupPicker.groupUuids)
    }
    TestCase {
        name: "PopupAudioVisibility"
        when: windowShown
        function setStreams(volume) {
            provider.streams=[
                {key:"a",appId:"org.app0",pid:100,playing:true,muted:false,writable:true,volume:volume},
                {key:"b",appId:"org.app1",pid:101,playing:false,muted:true,writable:true,volume:20}
            ]
        }
        function equalState(a,b) { compare(JSON.stringify(a),JSON.stringify(b)) }
        function test_hidden_then_reveal() {
            const empty=AudioPolicy.stateForIdentities([],[])
            setStreams(1)
            for (const obj of [taskThumbnail,groupPicker,referenceThumb,referenceGroup])
                equalState(obj.audioState,empty)
            probe.counts.calls=0
            baselineProbe.counts.calls=0
            for (let i=0;i<120;++i) {
                setStreams(i%101)
                for (const obj of [taskThumbnail,groupPicker,referenceThumb,referenceGroup])
                    equalState(obj.audioState,empty)
            }
            compare(baselineProbe.counts.calls,240)
            compare(probe.counts.calls,0)
            taskThumbnail.windowUuid="uuid-0"
            groupPicker.groupUuids=["uuid-0","uuid-1"]
            compare(probe.counts.calls,0)
            taskThumbnail.visible=groupPicker.visible=true
            for (const volume of [0,42,100]) {
                setStreams(volume)
                equalState(taskThumbnail.audioState,referenceThumb.audioState)
                equalState(groupPicker.audioState,referenceGroup.audioState)
            }
            taskThumbnail.visible=groupPicker.visible=false
            probe.counts.calls=0
            setStreams(63)
            equalState(taskThumbnail.audioState,empty)
            equalState(groupPicker.audioState,empty)
            compare(probe.counts.calls,0)
            taskThumbnail.visible=groupPicker.visible=true
            equalState(taskThumbnail.audioState,referenceThumb.audioState)
            equalState(groupPicker.audioState,referenceGroup.audioState)
            compare(taskThumbnail.audioState.volume,63)
            compare(groupPicker.audioState.volume,63)
            console.log("POPUP_AUDIO_QT hidden_reference_calls=240 hidden_guarded_calls=0 visible_state_exact=true reopened_volume=63")
        }
    }
}
