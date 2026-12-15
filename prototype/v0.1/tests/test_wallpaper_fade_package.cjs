// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict"),fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {pathToFileURL}=require("node:url");
const base=path.resolve(__dirname,"..");
const Fade=require("../scripts/wallpaper_fade_package.cjs");
const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-fade-test-"));
const old=process.env.XDG_DATA_HOME;
try{
    process.env.XDG_DATA_HOME=tmp;
    const source=path.join(base,"wallpaper-fade"), dest=Fade.directory();
    fs.cpSync(source,dest,{recursive:true});
    fs.mkdirSync(path.join(dest,"contents/images"),{recursive:true});
    const originals={};
    for(const theme of Fade.THEMES){
        const filename=path.join(base,"package/contents/ui/assets/wallpapers",theme+".png");
        originals[theme]=pathToFileURL(filename).href;
        fs.copyFileSync(filename,path.join(dest,"contents/images",theme+".png"));
    }
    Fade.verify(source,originals);
    Fade.install(source,originals); // already present, no KPackage invocation
    for(const theme of Fade.THEMES) assert.equal(Fade.matchingTheme(Fade.stableSource(theme),originals),theme);
    assert.deepEqual(JSON.parse(Fade.request("night",30000)),{theme:"night",durationMs:30000});
    assert.equal(JSON.parse(Fade.request("night",60000)).durationMs,60000);
    for(const [theme,ms] of [["other",1],["day",-1],["day",60001],["day",86400000],["day",0.5]]) assert.throws(()=>Fade.request(theme,ms));
    fs.appendFileSync(path.join(dest,"contents/images/day.png"),"tampered");
    assert.throws(()=>Fade.verify(source,originals),/integridad/);
    assert.throws(()=>Fade.install(source,originals),/integridad/);
    const helper=fs.readFileSync(path.join(base,"scripts/wallpaper_playa_kde.cjs"),"utf8");
    assert(helper.includes("saveState(next,false);\n        try{if(!changePlugin"));
    assert(helper.includes('if(action==="enable-fade"||action==="disable-fade")'));
    assert(helper.includes('if(current.plugin!==Fade.ID) return updateKde'));
    assert(helper.includes('state.fadeNativeImage!==current.nativeImage'));
    assert(helper.includes('updateFade(current,theme,ms)'));
    assert(helper.includes('state.fadeUntil=Date.now()+durationMs'));
    console.log("OK: paquete de fundido, 30 s, integridad y guardas de restauración; sin KDE.");
}finally{
    if(old===undefined) delete process.env.XDG_DATA_HOME;else process.env.XDG_DATA_HOME=old;
    fs.rmSync(tmp,{recursive:true,force:true});
}
