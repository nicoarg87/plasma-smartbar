// SPDX-License-Identifier: MIT
"use strict";
const fs=require("node:fs"),path=require("node:path"),os=require("node:os");
const {spawnSync}=require("node:child_process");
const {fileURLToPath,pathToFileURL}=require("node:url");
const ID="org.plasma-smartbar.fade";
const FILES=["metadata.json","contents/config/main.xml","contents/ui/main.qml","contents/ui/FadeSurface.qml"];
const THEMES=["day","sunset","night"];
function directory() {
    return path.join(process.env.XDG_DATA_HOME||path.join(os.homedir(),".local/share"),"plasma/wallpapers",ID);
}
function localFile(url) {
    const p=fileURLToPath(url);
    if (!fs.statSync(p).isFile()) throw Error("imagen no regular");
    return p;
}
function bytesEqual(a,b) { return fs.readFileSync(a).equals(fs.readFileSync(b)); }
function stableSource(theme) {
    if (!THEMES.includes(theme)) throw Error("tema de fundido inválido");
    return pathToFileURL(path.join(directory(),"contents/images",theme+".png")).href;
}
function verify(source,originals) {
    const dest=directory();
    for(const name of FILES) if(!bytesEqual(path.join(source,name),path.join(dest,name)))
        throw Error("plugin de fundido existente distinto; no se sobrescribe");
    for(const theme of THEMES) if(!bytesEqual(localFile(stableSource(theme)),localFile(originals[theme])))
        throw Error("integridad del wallpaper de fundido no confirmada");
}
function install(source,originals) {
    const dest=directory();
    if(fs.existsSync(dest)) { verify(source,originals); return; }
    const tmp=fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-fade-"));
    try {
        for(const name of FILES) {
            const target=path.join(tmp,name);
            fs.mkdirSync(path.dirname(target),{recursive:true});
            fs.copyFileSync(path.join(source,name),target,fs.constants.COPYFILE_EXCL);
        }
        fs.mkdirSync(path.join(tmp,"contents/images"),{recursive:true});
        for(const theme of THEMES) fs.copyFileSync(localFile(originals[theme]),path.join(tmp,"contents/images",theme+".png"),fs.constants.COPYFILE_EXCL);
        const run=spawnSync("kpackagetool6",["--type","Plasma/Wallpaper","--install",tmp],{encoding:"utf8",timeout:15000,maxBuffer:100000});
        if(run.error||run.status!==0) throw Error("KPackage no instaló el plugin de fundido");
        verify(source,originals);
    } finally { fs.rmSync(tmp,{recursive:true,force:true}); }
}
function matchingTheme(image,originals) {
    // Only migrate an exact authorized static image. No guessing by filename.
    for(const theme of THEMES) {
        try { if(bytesEqual(localFile(image),localFile(originals[theme]))) return theme; }
        catch (_) {}
    }
    return "";
}
function request(theme,durationMs) {
    if(!THEMES.includes(theme)||!Number.isInteger(durationMs)||durationMs<0||durationMs>86400000)
        throw Error("solicitud de fundido inválida");
    return JSON.stringify({theme,durationMs});
}
module.exports={ID,THEMES,directory,stableSource,verify,install,matchingTheme,request};
