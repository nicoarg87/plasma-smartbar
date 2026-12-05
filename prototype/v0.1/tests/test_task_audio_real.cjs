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
assert.match(native,/pa_context_get_sink_input_info\(ctx,row.value\("index"\).toUInt\(\)/);
assert.match(native,/s->key\(i\)!=w->key/);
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
assert.match(host,/audioState: probe.audioForWindows\(groupUuids\)/);
assert.match(host,/audioState: probe.audioForWindows\(\[windowUuid\]\)/);
assert.match(host,/taskAudioResolver: function\(ids\)/);
const chip=read(ui+"SoledadRealTaskChip.qml");
assert.match(chip,/host.taskAudioResolver\(taskWindowIds\)/);
assert.match(chip,/onTaskAudioRequested:[\s\S]*?setMuted\(audioState.keys, !audioState.muted\)/);
assert.match(chip,/taskTrailingControlWidth: \(taskCloseVisible \? 30 : 0\) \+ \(taskAudioVisible \? 30 : 0\)/);
const controls=read(ui+"TaskAudioControls.qml");
assert.match(controls,/AudioPolicy.sameKeys\(control.dragKeys, control.audioState.volumeKeys\)/);
assert.match(controls,/setVolume\(control.dragKeys, Math.round\(control.pendingVolume\)\)/);
assert.match(controls,/to: 100/);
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
console.log("OK: playback-only provider, exact identities, grouped audio and separate preferences.");
