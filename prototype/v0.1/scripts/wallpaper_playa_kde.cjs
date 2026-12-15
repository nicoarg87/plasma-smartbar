#!/usr/bin/env node
"use strict";
// Wallpaper real de Playa 24hs, cambio manual u horario habilitado.
// Solo enable-fade/disable-fade explícitos cambian el plugin del escritorio activo.
// No cambia paneles, otras actividades ni FillMode.
// El primer cambio crea un respaldo privado; undo restaura el último cambio.
// NUNCA imprimir rutas privadas ni sobrescribir una imagen cambiada a mano.
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const crypto = require("node:crypto");
const {spawnSync} = require("node:child_process");
const {pathToFileURL} = require("node:url");
const Fade = require("./wallpaper_fade_package.cjs");
const action = process.argv[2];
const durationMs = process.argv.length===4 ? Number(process.argv[3]) : 3000;
const isTheme = Fade.THEMES.includes(action);
if ((process.argv.length !== 3 && !(isTheme && process.argv.length===4)) ||
    !["day","sunset","night","undo","restore","check","enable-fade","disable-fade"].includes(action) ||
    !Number.isInteger(durationMs) || durationMs<0 || durationMs>86400000) {
    console.error("Uso: wallpaper_playa_kde.cjs check|day|sunset|night [ms]|undo|restore|enable-fade|disable-fade");
    process.exit(2);
}
const here = path.resolve(__dirname, "..");
const repo = path.resolve(here,"../..");
const stateRoot = path.join(process.env.XDG_STATE_HOME ||
    path.join(os.homedir(),".local/state"),"plasma-smartbar","ensayos");
const stateFile = path.join(stateRoot,"wallpaper-playa24hs-original.json");
const manifestFile = path.join(here,"package/contents/ui/assets/wallpapers/manifest.json");
const marker = "SMARTBAR_WALLPAPER_RESULT=";
function stop(reason) { throw Error(reason); }
function hash(bytes) { return crypto.createHash("sha256").update(bytes).digest("hex"); }
function wallpaperSource(theme) {
    const manifest = JSON.parse(fs.readFileSync(manifestFile,"utf8"));
    const item = manifest.assets && manifest.assets.find(a=>a.theme===theme);
    if (!item || typeof item.file!=="string" ||
        item.file!=="prototype/v0.1/package/contents/ui/assets/wallpapers/"+theme+".png")
        stop("no se encontró el recurso auténtico del tema "+theme);
    const file = path.join(repo,item.file);
    const content = fs.readFileSync(file);
    if (content.length!==item.bytes || hash(content)!==item.sha256)
        stop("integridad del wallpaper de "+theme+" no confirmada");
    return pathToFileURL(file).href;
}
function findBus() {
    const candidates=["qdbus6","qdbus-qt6","/usr/lib/qt6/bin/qdbus"];
    for (const name of candidates) {
        if (name.includes("/") && fs.existsSync(name)) return name;
        if (!name.includes("/")) {
            const envPaths = String(process.env.PATH||"").split(path.delimiter);
            if (envPaths.some(dir=>{
                try{fs.accessSync(path.join(dir,name),fs.constants.X_OK);return true}
                catch(_){return false}
            })) return name;
        }
    }
    stop("Qt D-Bus de KDE no está disponible");
}
const bus = findBus();
function evaluate(source) {
    const call = spawnSync(bus,[
        "org.kde.plasmashell","/PlasmaShell",
        "org.kde.PlasmaShell.evaluateScript",source
    ],{encoding:"utf8",timeout:7000,maxBuffer:150000});
    if (call.error || call.status!==0)
        stop("Plasma 6 no respondió a la consulta de wallpaper");
    const lines = String(call.stdout||"").split(/\r?\n/)
        .filter(line=>line.includes(marker));
    if (lines.length!==1) stop("respuesta del escritorio KDE ambigua");
    const line = lines[0];
    const data = JSON.parse(line.slice(line.indexOf(marker)+marker.length));
    if (!data || typeof data!=="object" || Array.isArray(data))
        stop("respuesta KDE inválida");
    return data;
}
const activeScript = `(function() {
 var ds=desktopsForActivity(currentActivity());
 if(ds.length!==1 || Number(ds[0].screen)!==0){
   print("${marker}"+JSON.stringify({ok:false,reason:"scope"}));return;
 }
 var d=ds[0], plugin=String(d.wallpaperPlugin||"");
 d.currentConfigGroup=["Wallpaper",plugin,"General"];
 var request=String(d.readConfig("TransitionRequest",""));
 var fillMode=String(d.readConfig("FillMode","2"));
 d.currentConfigGroup=["Wallpaper","org.kde.image","General"];
 print("${marker}"+JSON.stringify({
   ok:true,id:Number(d.id),screen:Number(d.screen),
   plugin:plugin,image:String(d.readConfig("Image","")),
   fillMode:fillMode,request:request
 }));
})();`;
function currentWallpaper() {
    const d=evaluate(activeScript);
    if (!d.ok || !Number.isInteger(d.id) || d.id<0 || d.screen!==0 ||
        !["org.kde.image",Fade.ID].includes(d.plugin) || !d.image)
        stop("se requiere un único escritorio activo con imagen KDE (pantalla 0)");
    d.nativeImage=d.image;
    if(d.plugin===Fade.ID){
        let request;
        try{request=JSON.parse(d.request);Fade.request(request.theme,request.durationMs)}catch(_){stop("configuración de fundido inválida")}
        d.theme=request.theme; d.image=Fade.stableSource(d.theme);
    }
    return d;
}
function updateKde(id,expected,next) {
    const script=`(function() {
 var ds=desktopsForActivity(currentActivity());
 var safe=ds.length===1 && Number(ds[0].id)===${JSON.stringify(id)}
  && Number(ds[0].screen)===0
  && String(ds[0].wallpaperPlugin)==="org.kde.image";
 if(!safe){print("${marker}"+JSON.stringify({ok:false}));return;}
 var d=ds[0];d.currentConfigGroup=["Wallpaper","org.kde.image","General"];
 var before=String(d.readConfig("Image",""));
 if(before!==${JSON.stringify(expected)}){
   print("${marker}"+JSON.stringify({ok:false}));return;
 }
 // Igual que plasma-apply-wallpaperimage: revalidar el plugin de imagen
 // para que KDE refresque el fondo en la pantalla del escritorio elegido.
 d.wallpaperPlugin="org.kde.image";
 d.currentConfigGroup=["Wallpaper","org.kde.image","General"];
 d.writeConfig("Image",${JSON.stringify(next)});
 print("${marker}"+JSON.stringify({
   ok:String(d.readConfig("Image",""))===${JSON.stringify(next)}
 }));
})();`;
    return evaluate(script).ok===true;
}
function updateFade(current,theme,ms){
    const request=Fade.request(theme,ms);
    const script=`(function(){
 var ds=desktopsForActivity(currentActivity());
 if(ds.length!==1||Number(ds[0].screen)!==0||Number(ds[0].id)!==${JSON.stringify(current.id)}||String(ds[0].wallpaperPlugin)!==${JSON.stringify(Fade.ID)}){print("${marker}"+JSON.stringify({ok:false}));return;}
 var d=ds[0];d.currentConfigGroup=["Wallpaper",${JSON.stringify(Fade.ID)},"General"];
 if(String(d.readConfig("TransitionRequest",""))!==${JSON.stringify(current.request)}){print("${marker}"+JSON.stringify({ok:false}));return;}
 d.writeConfig("TransitionRequest",${JSON.stringify(request)});
 print("${marker}"+JSON.stringify({ok:String(d.readConfig("TransitionRequest",""))===${JSON.stringify(request)}}));
})();`;
    return evaluate(script).ok===true;
}
function changePlugin(current,enable,theme){
    const target=enable?Fade.ID:"org.kde.image";
    const request=enable?Fade.request(theme,0):current.request;
    const script=`(function(){
 var ds=desktopsForActivity(currentActivity());
 if(ds.length!==1||Number(ds[0].screen)!==0||Number(ds[0].id)!==${JSON.stringify(current.id)}||String(ds[0].wallpaperPlugin)!==${JSON.stringify(current.plugin)}){print("${marker}"+JSON.stringify({ok:false}));return;}
 var d=ds[0];d.currentConfigGroup=["Wallpaper","org.kde.image","General"];
 if(String(d.readConfig("Image",""))!==${JSON.stringify(current.nativeImage)}){print("${marker}"+JSON.stringify({ok:false}));return;}
 d.currentConfigGroup=["Wallpaper",${JSON.stringify(Fade.ID)},"General"];
 if(${JSON.stringify(enable)}){
   d.writeConfig("FillMode",${JSON.stringify(Number(current.fillMode))});
   d.writeConfig("TransitionRequest",${JSON.stringify(request)});
   if(String(d.readConfig("TransitionRequest",""))!==${JSON.stringify(request)}){print("${marker}"+JSON.stringify({ok:false}));return;}
 }else if(String(d.readConfig("TransitionRequest",""))!==${JSON.stringify(current.request||"")}){print("${marker}"+JSON.stringify({ok:false}));return;}
 d.wallpaperPlugin=${JSON.stringify(target)};
 print("${marker}"+JSON.stringify({ok:true}));
})();`;
    if(evaluate(script).ok!==true) return false;
    const actual=currentWallpaper();
    return actual.id===current.id&&actual.plugin===target&&actual.nativeImage===current.nativeImage&&(!enable||actual.theme===theme);
}
function originals(){return Object.fromEntries(Fade.THEMES.map(theme=>[theme,wallpaperSource(theme)]));}
function switchFade(current,state,enable){
    // Recuperación de una interrupción entre cambio de plugin y escritura del backup.
    if(!enable&&state&&state.fadeNativeImage&&current.plugin==="org.kde.image"&&current.image===state.fadeNativeImage){
        const next={...state,lastApplied:current.image,previousImage:"",lastTheme:""};
        delete next.fadeNativeImage;delete next.fadeUntil;
        saveState(next,false);
        console.log("Respaldo de fundido reconciliado; KDE ya usa el plugin original.");
        return;
    }
    if(!state||state.lastApplied!==current.image) stop("el usuario cambió el fondo fuera de SmartBar; no se sobrescribirá");
    if(enable){
        if(current.plugin===Fade.ID){
            if(state.fadeNativeImage!==current.nativeImage) stop("el escritorio cambió desde el respaldo; no se modificó nada");
            Fade.verify(path.join(here,"wallpaper-fade"),originals());return;
        }
        if(state.fadeNativeImage) stop("respaldo de fundido pendiente de recuperación");
        if(!["0","2"].includes(current.fillMode)) stop("el fundido admite inicialmente imagen estirada o recortada, no se cambió FillMode");
        const sources=originals(), theme=Fade.matchingTheme(current.image,sources);
        if(!theme) stop("el fondo actual no coincide con un recurso Playa autorizado; no se cambió plugin");
        Fade.install(path.join(here,"wallpaper-fade"),sources);
        const next={...state,fadeNativeImage:current.nativeImage,lastApplied:Fade.stableSource(theme),previousImage:"",lastTheme:theme,fadeUntil:0};
        // Persist rollback information before changing the desktop plugin.
        saveState(next,false);
        try{if(!changePlugin(current,true,theme)) stop("KDE no confirmó activación de fundido");}
        catch(e){
            const actual=currentWallpaper();
            if(actual.plugin===current.plugin&&actual.image===current.image) saveState(state,false);
            throw e;
        }
        console.log("Fundido SmartBar activado para el escritorio actual; plugin original conservado.");
    }else{
        if(current.plugin!=="org.plasma-smartbar.fade"||state.fadeNativeImage!==current.nativeImage) stop("el escritorio cambió desde el respaldo; no se modificó nada");
        if(!changePlugin(current,false,"")) stop("KDE no confirmó restauración del plugin original");
        const next={...state,lastApplied:current.nativeImage,previousImage:"",lastTheme:""};
        delete next.fadeNativeImage;delete next.fadeUntil;
        saveState(next,false);
        console.log("Plugin de imagen KDE restaurado; fondo previo al fundido conservado.");
    }
}
function apply(current,next,ms){
    if(current.plugin!==Fade.ID) return updateKde(current.id,current.image,next);
    const theme=Fade.THEMES.find(t=>Fade.stableSource(t)===next);
    if(!theme) stop("la restauración del fondo original requiere disable-fade primero");
    return updateFade(current,theme,ms);
}
function saveState(state,exclusive) {
    fs.mkdirSync(stateRoot,{recursive:true,mode:0o700});
    fs.chmodSync(stateRoot,0o700);
    const data=JSON.stringify(state,null,2)+"\n";
    if(exclusive){
        fs.writeFileSync(stateFile,data,{flag:"wx",mode:0o600});
        return;
    }
    const temp=stateFile+".tmp-"+process.pid;
    try {
        fs.writeFileSync(temp,data,{flag:"wx",mode:0o600});
        fs.renameSync(temp,stateFile);
    } catch(e) {
        try{fs.unlinkSync(temp)}catch(_){}
        throw e;
    }
}
function readState(current) {
    if (!fs.existsSync(stateFile)) return null;
    const state=JSON.parse(fs.readFileSync(stateFile,"utf8"));
    if (!state || state.version!==1 || state.desktopId!==current.id ||
        state.screen!==0 || typeof state.originalImage!=="string" ||
        !state.originalImage || typeof state.lastApplied!=="string")
        stop("el escritorio cambió desde el respaldo; no se modificó nada");
    return state;
}
function run() {
    // No leer ni modificar el escritorio hasta confirmar recursos originales.
    if(action==="check"){
        const sources=originals();
        const desktop=currentWallpaper();
        const existing=readState(desktop);
        if(desktop.plugin===Fade.ID){
            Fade.verify(path.join(here,"wallpaper-fade"),sources);
            if(!existing||existing.fadeNativeImage!==desktop.nativeImage) stop("respaldo de fundido no coincide");
        }
        if(existing && existing.lastApplied &&
            existing.lastApplied!==desktop.image)
            stop("el usuario cambió el fondo fuera de SmartBar; revisar manualmente");
        console.log("OK: 3 fondos originales verificados por SHA-256;");
        console.log("    un único escritorio KDE activo (pantalla 0); fundido="+(desktop.plugin===Fade.ID?"activo":"inactivo")+".");
        console.log("    Sin modificaciones de KDE, panel, wallpaper o respaldo.");
        return;
    }
    const current=currentWallpaper();
    let state=readState(current);
    if(action==="enable-fade"||action==="disable-fade") return switchFade(current,state,action==="enable-fade");
    if(current.plugin===Fade.ID){
        Fade.verify(path.join(here,"wallpaper-fade"),originals());
        if(!state||state.fadeNativeImage!==current.nativeImage) stop("el escritorio cambió desde el respaldo; no se modificó nada");
    }else if(state&&state.fadeNativeImage) stop("el usuario cambió el fondo fuera de SmartBar; no se sobrescribirá");
    const desired = isTheme ? (current.plugin===Fade.ID?Fade.stableSource(action):wallpaperSource(action)):"";
    if (action==="undo" || action==="restore") {
        if (!state) stop("todavía no hay un fondo anterior que restaurar");
        if (!state.lastApplied || current.image!==state.lastApplied)
            stop("el wallpaper cambió externamente; no se sobrescribirá");
        const back=action==="undo" ? state.previousImage:state.originalImage;
        if (!back) stop("no hay imagen anterior registrada");
        if (!apply(current,back,0))
            stop("KDE no confirmó la restauración");
        state.lastApplied=back;
        state.previousImage="";
        state.lastTheme="";
        state.fadeUntil=0;
        saveState(state,false);
        console.log(action==="undo" ? "Wallpaper anterior restaurado." :
                    "Wallpaper original del escritorio restaurado.");
        return;
    }
    if(!state){
        state={version:1,desktopId:current.id,screen:0,
            originalImage:current.image,originalFillMode:current.fillMode,
            originalPlugin:current.plugin,lastApplied:"",previousImage:"",
            lastTheme:"",createdAt:new Date().toISOString()};
        // Resguardar antes de cualquier escritura en KDE.
        saveState(state,true);
    } else if(state.lastApplied && current.image!==state.lastApplied) {
        stop("el usuario cambió el fondo fuera de SmartBar; no se sobrescribirá");
    }
    const remaining=Number(state.fadeUntil||0)-Date.now();
    if(current.plugin===Fade.ID&&current.image!==desired&&remaining>0)
        stop("fundido en curso; reintento_ms="+Math.min(86400000,Math.ceil(remaining)));
    if(current.image===desired){
        // No destruir el undo de un fundido en curso por una solicitud duplicada.
        if(current.plugin===Fade.ID&&Number(state.fadeUntil||0)>Date.now()) return;
        state.previousImage=current.image;
        state.lastApplied=desired;
        state.lastTheme=action;
        saveState(state,false);
        console.log("Wallpaper del tema "+action+" ya estaba seleccionado.");
        return;
    }
    if(!apply(current,desired,durationMs))
        stop("KDE no confirmó el nuevo wallpaper; no aplicar cambio visual");
    state.previousImage=current.image;
    state.lastApplied=desired;
    state.lastTheme=action;
    if(current.plugin===Fade.ID) state.fadeUntil=Date.now()+durationMs;
    try{saveState(state,false)}
    catch(e){
        // El backup debe ser coherente con el estado real; intentar deshacer.
        try{const actual=currentWallpaper();if(actual.image===desired) apply(actual,current.image,0)}catch(_){}
        throw e;
    }
    console.log("Wallpaper KDE aplicado: "+action+" (escritorio activo).");
}
try{run()}
catch(e){console.error("SmartBar wallpaper: "+e.message);process.exitCode=3}
