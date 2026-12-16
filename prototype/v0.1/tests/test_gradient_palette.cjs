// Contrato de dos/tres tonos en los componentes QML del visor experimental.
// Ejecutar desde Fish: node prototype/v0.1/tests/test_gradient_palette.cjs
// Solo prueba estática: no sustituye la ejecución QML/CachyOS.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const base = path.join(__dirname, "..");
function read(name) {
    return fs.readFileSync(path.join(base, name), "utf8");
}
const settings = read("package/contents/ui/SoledadSettings.qml");
const bar = read("package/contents/ui/SmartBarContent.qml");
const main = read("package/contents/ui/main.qml");
const kconfig = read("package/contents/config/main.xml");
const preview = read("preview_redimensionable.qml");
const launcher = read("package/contents/ui/SoLauncherPopup.qml");
const search = read("package/contents/ui/MalvinaSearch.qml");
const popup = read("package/contents/ui/IslandPopupSurface.qml");
const island = read("package/contents/ui/MalvinaIsland.qml");
const sampler = read("package/contents/ui/SoledadPaletteSampler.qml");
const appearance = read("package/contents/ui/SoledadAppearancePage.qml");
const soSurface = read("package/contents/ui/SoledadIslandSurface.qml");
const soTip = read("package/contents/ui/SoledadTipBackground.qml");
const malTip = read("package/contents/ui/MalvinaTipSurface.qml");
const malRuntime = read("package/contents/ui/MalvinaRuntimeIsland.qml");
assert(/SoledadPaletteSampler\s*\{\s*id: paletteSampler\s*settingsTarget: settings\s*appearanceTargetIndex: appearancePage.currentTargetIndex/.test(settings));
assert(/SoledadAppearancePage\s*\{\s*id: appearancePage\s*settingsTarget: settings\s*paletteSamplerTarget: paletteSampler/.test(settings));
assert(appearance.includes("property alias currentTargetIndex: appearanceTarget.currentIndex"));
assert(appearance.includes('paletteSamplerTarget.suggestFromImage("island")'));
assert(sampler.includes("required property int appearanceTargetIndex"));
assert(sampler.includes("readonly property var settings: settingsTarget"));
for (const name of ["soledad", "malvina"]) {
    assert(settings.includes('property int ' + name + 'GradientColorCount: 2'));
    assert(bar.includes('property int ' + name + 'GradientColorCount: 2'));
    assert(preview.includes('property int demo' + name[0].toUpperCase() +
                            name.slice(1) + 'GradientColorCount: 2'));
    assert(kconfig.includes('<entry name="' + name +
                            'GradientColorCount" type="Int"><default>2</default>'));
    for (const source of [settings, bar, main, preview, kconfig])
        assert(source.includes(name + 'GradientThird'),
               "Tercer tono perdido en transporte: " + name);
}
assert.match(sampler, /requestTargetIsland = appearanceTargetIndex/);
assert.match(sampler, /settings\.sampledColors = colors\.map/);
assert.match(sampler, /settings\.soledadColor = first/);
assert.match(sampler, /settings\.soledadGradientEnd = second/);
assert.match(sampler, /settings\.soledadGradientThird = third/);
assert.match(sampler, /settings\.soledadGradientColorCount = 2/);
assert.match(sampler, /settings\.malvinaGradientColorCount = 2/);
assert.match(sampler, /settings\.soledadGradientEnabled = true/);
assert.match(sampler, /settings\.malvinaGradientEnabled = true/);
assert.match(appearance, /model: \["2 colores \(predeterminado\)", "3 colores"\]/);
assert.match(appearance, /settings\.selectedSampleIndex\(slotName\)/);
assert.match(appearance, /settings\.chooseSampledColor\(i - 1, slotName\)/);
assert.match(appearance, /slotName:\s*index === 0 \? "base" : index === 1 \? "end" : "third"/);
assert.match(appearance, /settings\.gradientPreviewStop\(2\)/);
assert.match(bar, /onSaveIslandGradientRequested: function\(a, b, c, d, e, f, g, h, i, j\)/);
assert.match(preview, /onRequestIslandGradientChange: function\(a, b, c, d, e, f, g, h, i, j\)/);
assert.match(main, /onRequestIslandGradientChange: function\(a, b, c, d, e, f, g, h, i, j\)/);
for (const [surface, name, count, third, end] of [
    [soSurface,"Soledad", "soledadGradientColorCount", "displaySoledadGradientThird", "displaySoledadGradientEnd"],
    [soTip,"punta Soledad", "soledadGradientColorCount", "displaySoledadGradientThird", "displaySoledadGradientEnd"],
    [malTip,"punta Malvina", "malvinaGradientColorCount", "displayMalvinaGradientThird", "displayMalvinaGradientEnd"]
]) {
    assert(surface.includes("host." + count + " === 3"), name);
    assert(surface.includes("addColorStop(0.5, Qt.rgba(host." + end + ".r"), name);
    assert(surface.includes("addColorStop(1, Qt.rgba(host." + third + ".r"), name);
    assert(surface.includes("addColorStop(1, Qt.rgba(host." + end + ".r"), name);
}
assert(/SoledadIslandSurface\s*\{\s*host: root/.test(bar));
assert(/SoledadTipBackground\s*\{\s*host: root/.test(bar));
assert(/MalvinaRuntimeIsland\s*\{\s*id: malvinaHotspot\s*host: root/.test(bar));
assert(/MalvinaTipSurface\s*\{\s*host: malvinaHotspot\.host/.test(malRuntime));
assert(malRuntime.includes("position: host.malvinaGradientColorCount === 3 ? 0.5 : 1"));
assert(malRuntime.includes("host.displayMalvinaGradientThird"));
assert(popup.includes("position: surface.gradientColorCount === 3 ? 0.5 : 1"));
assert(search.includes("position: search.islandGradientColorCount === 3 ? 0.5 : 1"));
assert(island.includes("position: island.gradientColorCount === 3 ? 0.5 : 1"));
assert.equal((launcher.match(/IslandPopupSurface\s*\{/g) || []).length,
             (launcher.match(/thirdColor: launcher\.islandGradientThird/g) || []).length,
             "Todo panel flotante SO debe recibir el tercer tono");
assert(launcher.includes("islandGradientColorCount"));
assert(search.includes("gradientColorCount: search.islandGradientColorCount"));
assert(preview.includes('key.endsWith("GradientThird")'),
       "Persistencia de colores de Qt Settings debe serializar tercer HEX");
// Ejecutar el manejador real de muestreo con Canvas y extractor sustituidos.
// El extractor RGB se prueba separadamente; aquí se comprueba el enrutamiento.
const paintStart = sampler.indexOf("onPaint: {");
const paintEnd = sampler.indexOf("Timer {", paintStart);
assert(paintStart >= 0 && paintEnd > paintStart);
const paint = sampler.slice(paintStart+"onPaint: ".length, paintEnd).trim();
assert(paint.startsWith("{") && paint.endsWith("}"));
const release = sampler.match(/function releaseSampleImage\(\) \{([\s\S]*?)\n        \}/)[1];
const executeRelease = new Function("state", "with(state){"+release+"}");
const executePaint = new Function("state", "with(state) "+paint);
const colors = ["#123456","#ab4321","#fedcba"];
function sample(target, mode, activeUrl, samples=colors) {
    const settings = {logoMode:"image",selectedImage:activeUrl,
        soledadColor:"#000001",malvinaColor:"#000002",
        soledadGradientColorCount:3,malvinaGradientColorCount:3,
        soledadGradientEnabled:false,malvinaGradientEnabled:false,
        accentColor:"#000003",glowColor:"#000004",
        resetSampledColors(){this.sampledColors=[];},
        chooseCoordinatedPalette(...args){this.contour=args;}};
    const state={settings, pending:true, requestedUrl:"file:test.gif",
        requestMode:mode, requestTargetIsland:target,width:64,height:64,
        isImageLoaded:()=>true,paletteImageLoadTimeout:{stop(){}},
        getContext:()=>({reset(){},clearRect(){},drawImage(){},getImageData(){return {data:[]}}}),
        PaletteExtractor:{extractDominantColors:()=>samples.map(hex=>({hex}))},
        Qt:{lighter:(c)=>c},console:{warn(){}}};
    const unloaded=[];
    state.unloadImage=url=>unloaded.push(url);
    state.releaseSampleImage=()=>executeRelease(state);
    executePaint(state);
    assert.equal(state.pending,false);
    assert.equal(state.requestedUrl,"");
    assert.deepEqual(unloaded,["file:test.gif"]);
    return settings;
}
const so = sample(0,"island","file:test.gif");
assert.equal(so.soledadColor,colors[0]);
assert.equal(so.soledadGradientEnd,colors[1]);
assert.equal(so.soledadGradientThird,colors[2]);
assert.equal(so.soledadGradientColorCount,2);
assert.equal(so.soledadGradientEnabled,true);
assert.equal(so.malvinaColor,"#000002");
assert.equal(so.malvinaGradientEnabled,false);
assert.equal(so.malvinaGradientColorCount,3);
assert.equal(so.glowColor,"#000004");
const ma = sample(1,"island","file:test.gif");
assert.equal(ma.malvinaColor,colors[0]);
assert.equal(ma.malvinaGradientThird,colors[2]);
assert.equal(ma.malvinaGradientColorCount,2);
assert.equal(ma.malvinaGradientEnabled,true);
assert.equal(ma.soledadColor,"#000001");
assert.equal(ma.soledadGradientColorCount,3);
assert.equal(ma.soledadGradientEnabled,false);
const contour = sample(0,"contour","file:test.gif");
assert.equal(contour.contour[0],"GIF (contorno)");
assert.equal(contour.soledadColor,"#000001");
assert.equal(contour.malvinaColor,"#000002");
const changed = sample(0,"island","file:other.gif");
assert.equal(changed.soledadColor,"#000001");
assert.equal(changed.sampledColors.length,0);
const empty = sample(0,"island","file:test.gif",[]);
assert.equal(empty.soledadColor,"#000001");
assert.equal(empty.sampledColors.length,0);
const one = sample(0,"island","file:test.gif",[colors[0]]);
assert.equal(one.soledadGradientEnd,colors[0]);
assert.equal(one.soledadGradientThird,colors[0]);
console.log("OK: 2 colores predeterminados, tercer tono optativo, transporte, pintado y guardado.");
