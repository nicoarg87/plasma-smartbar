#!/usr/bin/env node
"use strict";
// Comprobación estructural de superficies triangulares sin iniciar KDE.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const dir = path.resolve(__dirname, "../package/contents/ui");
const main = fs.readFileSync(path.join(dir, "SmartBarContent.qml"), "utf8");
const so = fs.readFileSync(path.join(dir, "SoledadTipBackground.qml"), "utf8");
const mal = fs.readFileSync(path.join(dir, "MalvinaTipSurface.qml"), "utf8");
const runtime = fs.readFileSync(path.join(dir, "MalvinaRuntimeIsland.qml"), "utf8");
assert.match(main, /SoledadTipBackground\s*\{\s*host:\s*root\s*anchors\.fill:\s*parent\s*\}/);
assert.match(main, /MalvinaRuntimeIsland\s*\{\s*id:\s*malvinaHotspot\s*host:\s*root/);
assert.match(runtime, /MalvinaTipSurface\s*\{\s*host:\s*malvinaHotspot\.host\s*anchors\.fill:\s*parent\s*\}/);
assert.equal((main.match(/SoledadTipBackground\s*\{/g)||[]).length,1);
assert.equal((main.match(/MalvinaRuntimeIsland\s*\{/g)||[]).length,1);
assert.equal((runtime.match(/MalvinaTipSurface\s*\{/g)||[]).length,1);
assert.doesNotMatch(main, /MalvinaTipSurface\s*\{/);
assert.doesNotMatch(runtime, /SoledadTipBackground\s*\{/);
for (const [label, view, tokens] of [
 ["Soledad", so, [
   'visible: host.soledadShape === "leftTip"',
   "function onDisplaySoledadColorChanged()",
   "function onDisplaySoledadGradientEndChanged()",
   "function onDisplaySoledadGradientThirdChanged()",
   "function onGradientBreathingFactorChanged()",
   "host.soledadGradientColorCount === 3",
   "host.soledadOpacity * host.gradientBreathingFactor",
   'ctx.strokeStyle = "#4e8499"',
   "ctx.fill()",
   "ctx.stroke()"
 ]],
 ["Malvina", mal, [
   'visible: host.malvinaShape === "leftTip"',
   "function onMalvinaColorChanged()",
   "function onDisplayOutlineMalvinaColorChanged()",
   "function onMalvinaGradientBreathingFactorChanged()",
   "function onOutlineConfigChanged()",
   "host.malvinaGradientColorCount === 3",
   "host.outlineConfig.malvina",
   "ctx.globalAlpha = outline.opacity",
   "ctx.fill()",
   "ctx.stroke()"
 ]]
]) {
  assert.ok(view.includes("required property var host"), label + ": falta host");
  assert.ok(view.includes("target: host"), label + ": falta Connections");
  const request="canvas.requestVisiblePaint()";
  assert.ok(view.includes(request), label + ": falta repintado");
  {
    assert.match(view,/function requestVisiblePaint\(\) \{ if \(visible\) requestPaint\(\) \}/);
    assert.match(view,/onVisibleChanged: (?:if \(visible\) )?requestVisiblePaint\(\)/);
  }
  assert.doesNotMatch(view, /\broot\.|\bQtCore\.Settings\b/, label + ": dependencia indebida");
  for (const token of tokens) assert.ok(view.includes(token), label + ": falta " + token);
}
// The Soledad tip paints only displayed colors (theme preview/animation).
for(const name of ["SoledadColor","SoledadGradientEnd","SoledadGradientThird"])
    assert.ok(!so.includes("function on"+name+"Changed()"),"Objetivo bruto no debe invalidar "+name);
for (const [view, prefix] of [[so,"Soledad"],[mal,"Malvina"]]) {
    assert.ok(view.includes("onDisplay"+prefix+"GradientThirdChanged()"));
    assert.ok(view.includes("on"+prefix+"GradientColorCountChanged()"));
    assert.ok(view.includes("addColorStop(0.5, Qt.rgba(host.display"+prefix+"GradientEnd.r"));
    assert.ok(view.includes("addColorStop(1, Qt.rgba(host.display"+prefix+"GradientThird.r"));
}
assert.doesNotMatch(main, /id:\s*(soTipBackground|malvinaTipSurface)\b/);
console.log("OK: superficies triangulares modulares con apariencia original y repintado por estado visual.");

 // Execute the actual gate and all explicit host handlers, not a Qt renderer.
 const gateBody=mal.match(/function requestVisiblePaint\(\) \{([^\n]+)\}/)[1];
 const gate=new Function("visible","requestPaint",gateBody);
 const handlers=[...mal.matchAll(/function on\w+Changed\(\) \{([^\n]+)\}/g)]
   .map(m=>new Function("canvas",m[1]));
 assert.equal(handlers.length,14);
 assert.equal((mal.match(/\brequestPaint\(\)/g)||[]).length,1);
 assert.match(mal,/onPaint:\s*\{\s*if \(!visible\) return\s*const ctx = getContext/);
 let requested=0;
 for(const visible of [false,true]) {
   const canvas={requestVisiblePaint(){gate(visible,()=>requested++);}};
   for(let i=0;i<1200;i++) for(const handler of handlers) handler(canvas);
   assert.equal(requested,visible?1200*handlers.length:0);
 }
 let reveal=0; gate(false,()=>reveal++); gate(true,()=>reveal++);
 assert.equal(reveal,1);
 console.log("MALVINA_TIP_GATE hidden_explicit_requests=0 visible_requests="+requested+" reveal=1 (synthetic handlers)");
