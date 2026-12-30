// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const read = p => fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const ui = "package/contents/ui/";
const policy = new Function(read(ui+"TaskAudioPolicy.js").replace(/^\.pragma library\s*$/m,"")+
    "\nreturn {matching,state,stateForIdentities,sameKeys};")();
const {state,stateForIdentities,sameKeys}=policy;
const streams=[
    {key:"a",appId:"org.browser",pid:"101",playing:true,muted:false,writable:true,volume:72},
    {key:"b",appId:"org.browser",pid:"102",playing:false,muted:true,writable:true,volume:40},
    {key:"c",appId:"org.steam",pid:"201",playing:true,muted:false,writable:true,volume:55},
    {key:"d",appId:"",pid:"103",playing:true,muted:false,writable:false,volume:0}
];
assert.deepEqual(state(streams,"org.browser.desktop",0).keys,["a","b"]);
assert.deepEqual(state(streams,"org.browser",101).volumeKeys,["a","b"]);
assert.equal(state(streams,"org.browser",101).volume,72);
assert.equal(state(streams,"org.browser",101).muted,false);
assert.equal(state(streams,"org.browser",101).playing,true);
assert.deepEqual(state(streams,"org.steam",201).keys,["c"]);
assert.deepEqual(state(streams,"org.browser.other",0).keys,[]);
assert.deepEqual(state(streams,"browser",0).keys,[]);
assert.deepEqual(state(streams,"",0).keys,[]);
assert.deepEqual(state(streams,"",103).keys,["d"]);
assert.deepEqual(state(streams,"",103).volumeKeys,[]);
assert.equal(state(streams.filter(s=>s.key==="b"),"org.browser",0).muted,true);
assert.equal(state(streams.filter(s=>s.key==="b"),"org.browser",0).playing,false);
assert.equal(state([],"org.browser",101).available,false);
assert.deepEqual(stateForIdentities(streams,[{appId:"org.browser",pid:101},{appId:"org.browser",pid:102},{appId:"org.browser",pid:103}]).keys,["a","b","d"]);
assert.deepEqual(stateForIdentities(streams,[]).keys,[]);
assert.equal(sameKeys(["a","b"],["b","a"]),true);
assert.equal(sameKeys(["a","b"],["a","c"]),false);
assert.equal(sameKeys(["a"],[]),false);
// Chromium utility process can differ from the PID of the window.
const chromium=[
    {key:"brave-audio",appId:"",pid:"3001",ancestorPids:["3000"],binary:"brave",iconName:"brave-browser",playing:true,muted:false,writable:true,volume:65},
    {key:"brave-beta",appId:"brave-browser-beta",pid:"4001",ancestorPids:["4000"],binary:"brave",iconName:"brave-browser-beta",playing:true,writable:true,volume:35},
    {key:"unrelated",appId:"org.other",pid:"5001",ancestorPids:[],binary:"other",iconName:"brave-browser",playing:true,writable:true,volume:22}
];
assert.deepEqual(state(chromium,"brave-browser",3000).keys,["brave-audio"]);
assert.deepEqual(state(chromium,"Brave-browser.desktop",0).keys,["brave-audio"]);
assert.deepEqual(state(chromium,"brave",0).volumeKeys,["brave-audio"]);
assert.deepEqual(state(chromium,"brave-browser-beta",4000).keys,["brave-beta"]);
assert.deepEqual(state(chromium,"com.brave.Browser",0).keys,[]);
assert.deepEqual(state(chromium,"brave-browser-nightly",0).keys,[]);
assert.deepEqual(state(chromium,"",3000).keys,["brave-audio"]);
assert.deepEqual(state(chromium,"",1).keys,[]);
assert.deepEqual(state(chromium,"",0).keys,[]);
assert.deepEqual(state([{...chromium[0],iconName:""}],"brave-browser",0).keys,[]);
assert.deepEqual(state([{...chromium[0],appId:"org.other"}],"brave-browser",0).keys,[]);
assert.deepEqual(state([{...chromium[0],binary:"other"}],"brave-browser",0).keys,[]);
// A playback stream may lack identity; the owning client supplies it.
const clients=[
    {key:"client-brave",appId:"",pid:"0",writable:true,volume:61,clientIdentity:{appId:"brave-browser",pid:"3000"}},
    {key:"client-pid",appId:"",pid:"0",writable:true,volume:41,clientIdentity:{pid:"3000"}},
    {key:"client-portal",appId:"",pid:"3000",writable:true,volume:21,clientIdentity:{pid:"3000",portalAppId:"com.brave.Browser"}},
    {key:"foreign-portal",appId:"brave-browser",pid:"3000",writable:true,clientIdentity:{pid:"3000",portalAppId:"org.other"}},
    {key:"conflict",portalAppId:"org.other",clientIdentity:{portalAppId:"com.brave.Browser"},writable:true},
    {key:"client-binary",appId:"",pid:"0",writable:true,clientIdentity:{binary:"brave",iconName:"brave-browser"}}
];
assert.deepEqual(state(clients,"brave-browser",3000).keys,["client-brave","client-pid","client-binary"]);
assert.deepEqual(state(clients,"com.brave.Browser",0).keys,["client-portal"]);
assert.deepEqual(state(clients,"org.other",0).keys,["foreign-portal"]);
assert.deepEqual(state(clients,"",3000).keys,["client-brave","client-pid"]);
assert.deepEqual(state(clients,"brave-browser-beta",0).keys,[]);
assert.deepEqual(state(clients,"brave-browser",0).volumeKeys,["client-brave","client-binary"]);
assert.equal(state(clients,"brave-browser",3000).volume,61);
assert.deepEqual(state([{key:"x",appId:"brave-browser",clientIdentity:{appId:"org.other"}}],"brave-browser",0).keys,[]);
const ancestry=read("native_probes/task_audio_process_identity.h");
assert.match(ancestry,/ownerId\(\)!=static_cast<uint>\(getuid\(\)\)/);
assert.match(ancestry,/executable\(parent\)!=origin/);
assert.match(ancestry,/depth<16/);
assert.match(ancestry,/raw.lastIndexOf\('\)'\)/);
assert.match(ancestry,/fields.at\(19\)/);
assert.doesNotMatch(ancestry,/\/cmdline|\/environ/);
const native = read("native_probes/task_audio.h");
assert.match(native,/TaskAudioProcessIdentity::sameExecutableAncestors\(pid\)/);
assert.match(native,/TaskAudioProcessIdentity::processStart/);
assert.match(native,/PA_PROP_APPLICATION_PROCESS_BINARY/);
assert.match(native,/PA_PROP_APPLICATION_ICON_NAME/);
assert.match(native,/compilado sin libpulse/);
assert.match(native,/PA_SUBSCRIPTION_MASK_SINK_INPUT/);
assert.match(native,/PA_CONTEXT_NOAUTOSPAWN/);
assert.match(native,/pa_mainloop_iterate\(loop,0,nullptr\)/);
assert.match(native,/pa_context_get_sink_input_info_list/);
assert.match(native,/pa_context_get_client_info_list/);
assert.match(native,/PA_SUBSCRIPTION_MASK_CLIENT/);
assert.match(native,/s->clients.value\(i->client\)/);
assert.match(native,/pa_context_get_client_info\(ctx,w->client/);
assert.match(native,/if \(eol>0 && w->clientSeen\) s->validateStreamAndWrite\(w\)/);
assert.match(native,/identityKey\(clientIdentity\)/);
assert.match(native,/pipewire\.access\.portal\.app_id/);
assert.match(native,/pa_context_get_sink_input_info\(ctx,w->index/);
assert.match(native,/s->key\(i,w->clientIdentity\)!=w->key/);
assert.match(native,/pa_context_set_sink_input_mute/);
assert.match(native,/pa_context_set_sink_input_volume/);
assert.match(native,/if \(percent < 0 \|\| percent > 100\) return/);
assert.match(native,/\+\+generation/);
assert.match(native,/void writeFinished/);
assert.doesNotMatch(native,/pa_context_set_(?:sink_(?!input_)|source_|default_)/);
assert.doesNotMatch(native,/QProcess|system\(/);
const cmake=read("native_probes/CMakeLists.txt");
assert.match(cmake,/pkg_check_modules\(SMARTBAR_PULSE QUIET IMPORTED_TARGET libpulse\)/);
assert.match(cmake,/if\(TARGET PkgConfig::SMARTBAR_PULSE\)/);
const host=read("preview_soledad_input_mask.qml");
assert.match(host,/function audioForWindows\(uuids\)/);
assert.match(host,/wanted.indexOf\(String\(row.windowUuids\[0\]\)\) >= 0/);
assert.match(host,/audioState: groupPicker\.visible \? probe\.audioForWindows\(groupUuids\) : AudioPolicy\.stateForIdentities\(\[\], \[\]\)/);
assert.match(host,/audioState: taskThumbnail\.visible \? probe\.audioForWindows\(\[windowUuid\]\) : AudioPolicy\.stateForIdentities\(\[\], \[\]\)/);
assert.match(host,/taskAudioResolver: function\(ids\)/);
const chip=read(ui+"SoledadRealTaskChip.qml");
assert.match(chip,/host.taskAudioResolver\(taskWindowIds\)/);
assert.match(chip,/onTaskAudioRequested:[\s\S]*?setMuted\(audioState.keys, !audioState.muted\)/);
assert.match(chip,/taskTrailingControlWidth: \(taskCloseVisible \? 30 : 0\) \+ \(taskAudioVisible \? 30 : 0\)/);
const controls=read(ui+"TaskAudioControls.qml");
assert.match(controls,/AudioPolicy.sameKeys\(pendingKeys, audioState.volumeKeys\)/);
assert.match(controls,/provider.setVolume\(pendingKeys, Math.round\(pendingVolume\)\)/);
assert.match(controls,/readonly property bool interacting: volume.pressed \|\| muteButton.pressed/);
assert.match(controls,/onMoved: control.queueVolume\(value, pressed \? control.dragKeys : control.audioState.volumeKeys\)/);
assert.match(controls,/if \(!sendTimer.running\) sendTimer.start\(\)/);
assert.match(controls,/interval: 100/);
assert.match(controls,/sendTimer.stop\(\)\s*control.sendPending\(\)/);
assert.match(controls,/value: control.awaitingVolume \? control.pendingVolume/);
assert.match(controls,/when: !volume.pressed/);
assert.match(controls,/to: 100/);
assert.match(controls,/Basic\.Slider \{[\s\S]*?stepSize: 1[\s\S]*?wheelEnabled: true/);
// Wheel emits moved without pressing: same queued write and confirmed volume.
assert.match(controls,/onMoved: control.queueVolume\(value, pressed \? control.dragKeys : control.audioState.volumeKeys\)/);

assert.match(host,/if \(taskThumbnail.cursorInside\) return/);
assert.match(host,/if \(groupPicker.cursorInside\) return/);
assert.match(host,/onRequestHideRealTaskGroup: if \(!groupPicker.cursorInside\)/);
assert.match(host,/uuid === taskThumbnail.windowUuid && !taskThumbnail.cursorInside/);
assert.match(host,/onRequestRealTaskPreview: function\(uuid, label, left\) \{\s*if \(taskThumbnail.audioInteractionActive \|\| groupPicker.audioInteractionActive\) return/);
assert.match(host,/onRequestRealTaskGroup: function\(uuids, label, centerX\) \{\s*if \(taskThumbnail.audioInteractionActive \|\| groupPicker.audioInteractionActive\) return/);
for (const name of ["LayerShellTaskThumbnail.qml","LayerShellTaskGroupPicker.qml"]) {
    const popup=read(ui+name);
    assert.match(popup,/readonly property bool cursorInside: visible && \(panelHover.hovered \|\| audioInteractionActive\)/);
    assert.match(popup,/readonly property bool audioInteractionActive: \w+.interacting/);
    assert.match(popup,/HoverHandler \{\s*id: panelHover\s*blocking: false/);
    assert.doesNotMatch(popup,/cursorInside = (true|false|hovered)/);
}
assert.match(native,/queuedVolumes.insert\(k,volume\)/);
assert.match(native,/if \(accepted && hasNext\)\s*dispatch\(QVariantList\{QVariant\(key\)\},-1,next\)/);
assert.match(native,/if \(w->streamDone\) s->finishWrite\(w\)/);
assert.match(native,/if \(!w->actionPending\) s->finishWrite\(w\)/);
assert.match(native,/volumen de reproducción confirmado=/);
assert.match(native,/solicitud no aplicada; identidad o flujo no disponible/);

// Exercise actual QML controller functions with mocked timers/provider.
const functions=controls.slice(controls.indexOf("    function clearPending()"),controls.indexOf("    onAudioStateChanged:"));
const controller=new Function("AudioPolicy",[
    'let awaitingVolume=false, unsentVolume=false, pendingKeys=[], pendingVolume=0;',
    'let visible=true;',
    'const audioState={volumeKeys:["a"],volume:50};',
    'const calls=[];',
    'const provider={setVolume:(keys,v)=>calls.push([keys.slice(),v])};',
    'const sendTimer={running:false,start(){this.running=true},stop(){this.running=false}};',
    'const reconcileTimer={restart(){},stop(){}};',
    functions,
    'return {queueVolume,sendPending,clearPending,calls,audioState,sendTimer,hide(){visible=false},pending(){return {awaitingVolume,unsentVolume,pendingVolume}}};'
].join("\n"))(policy);
// Wheel input is routed through the same queue, with live stream keys.
controller.queueVolume(51,controller.audioState.volumeKeys);
controller.queueVolume(52,controller.audioState.volumeKeys);
controller.queueVolume(51,controller.audioState.volumeKeys);
assert.deepEqual(controller.calls,[]);
assert.equal(controller.pending().pendingVolume,51);
controller.sendTimer.stop();
controller.sendPending();
assert.deepEqual(controller.calls,[[["a"],51]]);
controller.clearPending();
controller.calls.length=0;
controller.queueVolume(38,["a"]);
controller.queueVolume(72,["a"]);
assert.deepEqual(controller.calls,[]);
assert.equal(controller.sendTimer.running,true);
controller.sendTimer.stop();
controller.sendPending();
assert.deepEqual(controller.calls,[[["a"],72]]);
assert.deepEqual(controller.pending(),{awaitingVolume:true,unsentVolume:false,pendingVolume:72});
controller.queueVolume(90,["a"]);
controller.sendPending();
assert.deepEqual(controller.calls,[[["a"],72],[["a"],90]]);
controller.queueVolume(10,["a"]);
controller.audioState.volumeKeys=["b"];
controller.sendPending();
assert.equal(controller.calls.length,2);
assert.equal(controller.pending().awaitingVolume,false);
controller.queueVolume(20,["b"]);
controller.hide();
controller.sendPending();
assert.equal(controller.calls.length,2);
const settings=read(ui+"SoledadSettings.qml"),sync=read(ui+"SoledadSettingsSync.js");
const runtime=read(ui+"RuntimeAppearance.js"),page=read(ui+"SoledadTaskStylesPage.qml");
const behavior=runtime.slice(runtime.indexOf("var themeBehaviorKeys"),runtime.indexOf("var persistentThemeOpacityKeys"));
for(const key of ["taskAudioIndicatorEnabled","taskAudioMuteEnabled","taskAudioVolumeEnabled"]){
    assert.ok(settings.includes('property bool '+key));
    assert.ok(sync.includes("settings."+key+" = host."+key));
    assert.ok(behavior.includes('"'+key+'"'));
    assert.ok(page.includes("page.settingsTarget."+key+" = checked"));
}
assert.match(read(ui+"LayerShellTaskThumbnail.qml"),/TaskAudioControls \{/);
assert.match(read(ui+"LayerShellTaskThumbnail.qml"),/height: 166 \+ \(audioControls.hasControls \? 38 : 0\)/);
assert.match(read(ui+"LayerShellTaskGroupPicker.qml"),/audioFooterHeight: groupAudio.hasControls \? 38 : 0/);
assert.match(controls,/readonly property bool hasControls:/);
assert.match(read(ui+"LayerShellTaskGroupPicker.qml"),/TaskAudioControls \{/);
assert.match(read(ui+"IslandButton.qml"),/onClicked: control.taskAudioRequested\(\)/);
// Theme inheritance is live; visual changes must not replace audio input or capture.
const previewSurface=read(ui+"SoledadTaskPreviewSurface.qml");
assert.match(previewSurface,/IslandPopupSurface\s*\{/);
for (const key of ["displaySoledadColor","displaySoledadGradientEnd","displaySoledadGradientThird","soledadGradientColorCount","soledadGradientEnabled","soledadGradientDirection","soledadOpacity","gradientBreathingFactor","displayOutlineSoColor","displaySoActivityColor","displaySoActivityGlowColor","displaySoTextColor"]) {
    assert.ok(previewSurface.includes("appearanceHost."+key));
}
for (const name of ["LayerShellTaskThumbnail.qml","LayerShellTaskGroupPicker.qml"]) {
    const popup=read(ui+name);
    assert.match(popup,/SoledadTaskPreviewSurface\s*\{[\s\S]*?appearanceHost: (?:preview|chooser)\.appearanceHost/);
    assert.match(popup,/TaskAudioControls\s*\{[\s\S]*?accentColor: theme\.accentColor[\s\S]*?glowColor: theme\.glowColor[\s\S]*?textColor: theme\.textColor/);
    assert.doesNotMatch(popup,/#172331|#263b4a|#30485a|#20313e/);
}
assert.match(host,/id: taskThumbnail\s+marginFactory: smartbarLauncherMargins\s+appearanceHost: bar/);
assert.match(host,/id: groupPicker\s+marginFactory: smartbarLauncherMargins\s+appearanceHost: bar/);
assert.match(controls,/Item\s*\{\s*id: control/);
assert.doesNotMatch(controls,/#263b4a/);
assert.match(controls,/icon.color: control.glowColor/);
assert.match(controls,/width: parent.width \* volume.position/);
assert.match(controls,/volume.visualPosition \* Math.max/);
assert.match(controls,/wheelEnabled: true/);
console.log("OK: playback-only provider, exact identities, grouped audio and separate preferences.");
