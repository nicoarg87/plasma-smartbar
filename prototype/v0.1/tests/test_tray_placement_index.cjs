// SPDX-License-Identifier: MIT
// Count actual identity/normalization calls and compare output to the prior
// implementation (9b121565), including ambiguous keys and recovery notices.
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path");
const read=p=>fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const source=read("package/contents/ui/SystemTrayPlacement.js").replace(/^\.pragma library\s*/,"");
function instrument(src) {
    const counts={identity:0,normalize:0};
    const measured=src.replace("function identity(entry) {","function identity(entry) { counts.identity++;")
        .replace("function normalize(raw) {","function normalize(raw) { counts.normalize++;");
    const api=new Function("counts",measured+"\nreturn {identity,partition,pinnedEntries,project,move,setPinned};")(counts);
    return {api,counts,reset(){counts.identity=counts.normalize=0;}};
}
const oldPartition="function partition(entries, preferences) {\n    const result = {primary: [], secondary: []}\n    if (!Array.isArray(entries)) return result\n    const saved = normalize(preferences)\n    for (const entry of entries) {\n        const key = uniqueIdentity(entries, entry)\n        const role = defaultRole(entry)\n        const hasKmix = role === \"volume\" && entry.provider === \"native-applet\" &&\n            entries.some(e => !e.provider && defaultRole(e) === \"volume\")\n        const pinned = key && (saved.$pinned || []).includes(key)\n        const observerNotice = entry && entry.recoveryOnly === true && entry.provider === \"sni-observer-recovery\"\n        const target = observerNotice ? \"primary\" : pinned ? \"primary\" : key && saved[key] ? saved[key] :\n            role && !hasKmix ? \"primary\" : \"secondary\"\n        result[target].push(entry)\n    }\n    const order = saved.$order || []\n    for (const zone of [\"primary\", \"secondary\"]) {\n        const rank = item => { const i = order.indexOf(uniqueIdentity(entries, item)); return i < 0 ? order.length : i }\n        result[zone].sort((a,b) => rank(a) - rank(b))\n    }\n    return result\n}";
const oldPinned="function pinnedEntries(entries, preferences) {\n    const groups = partition(entries, preferences)\n    return groups.primary.filter(e => isPinned(entries, preferences, e))\n}";
const legacy=instrument(source+"\n"+oldPartition+"\n"+oldPinned);
const current=instrument(source);
const ids=Array.from(read("native_probes/native_applet_access.cpp").matchAll(/\{"(org\.[^"]+)", "/g),m=>m[1]);
assert.equal(ids.length,17);
const entries=Array.from({length:32},(_,i)=>({itemId:i===0?"KMix":"SNI"+i,objectPath:"/StatusNotifierItem",status:"Active"}))
    .concat(ids.map(itemId=>({provider:"native-applet",itemId,objectPath:"/"})),
    [{provider:"native-network",itemId:"network",objectPath:"/org/freedesktop/NetworkManager"},
     {provider:"native-bluetooth",itemId:"bluetooth",objectPath:"/"},
     {provider:"native-clipboard",itemId:"clipboard",objectPath:"/klipper"}]);
const keys=entries.map(current.api.identity);
const prefs={$order:keys.slice().reverse(),$pinned:keys.filter((_,i)=>i%5===0)};
keys.forEach((key,i)=>{if(i%4===0)prefs[key]="primary";else if(i%4===1)prefs[key]="secondary";});
function compare(fn,items,settings) {
    const old=legacy.api[fn](items,settings),now=current.api[fn](items,settings);
    if(fn==="partition"){
        for(const zone of ["primary","secondary"]){
            assert.equal(now[zone].length,old[zone].length);
            now[zone].forEach((entry,i)=>assert.strictEqual(entry,old[zone][i]));
        }
    } else {
        assert.equal(now.length,old.length);
        now.forEach((entry,i)=>assert.strictEqual(entry,old[i]));
    }
}
let stats={};
for(const fn of ["partition","pinnedEntries"]){
    legacy.reset();current.reset();
    compare(fn,entries,prefs);
    stats[fn]={before:{...legacy.counts},after:{...current.counts}};
    assert.equal(current.counts.identity,52);
    assert.equal(current.counts.normalize,1);
    assert(legacy.counts.identity>current.counts.identity*100);
}
// Legacy comparator count can vary by engine/version; verify the reduction,
// not an implementation-specific sort call count.
assert.equal(stats.pinnedEntries.before.normalize,23);
function compareProjection(items,settings) {
    const oldGroups=legacy.api.partition(items,settings);
    const oldPins=legacy.api.pinnedEntries(items,settings);
    const view=current.api.project(items,settings);
    for(const zone of ["primary","secondary"]){
        assert.equal(view.placement[zone].length,oldGroups[zone].length);
        view.placement[zone].forEach((e,i)=>assert.strictEqual(e,oldGroups[zone][i]));
    }
    assert.equal(view.pinned.length,oldPins.length);
    view.pinned.forEach((e,i)=>assert.strictEqual(e,oldPins[i]));
}
legacy.reset();current.reset();
compareProjection(entries,prefs);
stats.project={before:{...legacy.counts},after:{...current.counts}};
assert.equal(current.counts.identity,52);
assert.equal(current.counts.normalize,1);
assert.equal(legacy.counts.identity,stats.partition.before.identity+stats.pinnedEntries.before.identity);
assert.equal(legacy.counts.normalize,24);
const host=read("package/contents/ui/SmartBarContent.qml");
assert.match(host,/readonly property var trayProjection: SystemTrayPlacement.project\(/);
assert.match(host,/readonly property var trayPlacement: trayProjection.placement/);
assert.match(host,/readonly property var trayPinnedEntries: trayProjection.pinned/);
assert.doesNotMatch(host,/SystemTrayPlacement\.(partition|pinnedEntries)\(/);
const duplicate={...entries[1],service:"different-owner"};
const volume=entries.find(e=>e.itemId==="org.kde.plasma.volume");
const volumeRecovery={...volume,recoveryOnly:true,recoveryLabel:"Vol!"};
const observer={provider:"sni-observer-recovery",recoveryOnly:true};
const microphone={itemId:"microphone",objectPath:"/StatusNotifierItem",status:"NeedsAttention"};
const bad={itemId:"",objectPath:"/"};
let cases=0;
for(const sample of [[],entries,entries.slice().reverse(),entries.slice(1),entries.concat(duplicate,bad,observer,microphone),
    entries.filter(e=>e!==volume).concat(volumeRecovery,observer),
    entries.filter(e=>e!==volume&&e.itemId!=="KMix").concat(volumeRecovery,observer),
    [entries[1],duplicate,observer,bad,microphone]]){
    for(const settings of [undefined,{},prefs,{$pinned:[keys[1],current.api.identity(volume)],$order:["",keys[1],keys[1],"__proto__"]},
        {$pinned:keys,$order:keys.slice(),[keys[0]]:"secondary"},{$order:[""],$pinned:[""]}]){
        compare("partition",sample,settings);
        compare("pinnedEntries",sample,settings);
        compareProjection(sample,settings);
        cases++;
    }
}
assert.equal(current.api.setPinned(entries.concat(duplicate),prefs,duplicate,true).ok,false);
assert.equal(current.api.move(entries.concat(duplicate),prefs,duplicate,"secondary").ok,false);
assert.equal(current.api.setPinned([volumeRecovery],prefs,volumeRecovery,true).ok,false);
assert.equal(current.api.move([volumeRecovery],prefs,volumeRecovery,"secondary").ok,false);
assert.equal(entries.length,52);
console.log("TRAY_INDEX "+JSON.stringify({entries:52,cases,stats}));
