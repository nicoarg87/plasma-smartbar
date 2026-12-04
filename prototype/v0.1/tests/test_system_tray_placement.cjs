#!/usr/bin/env node
"use strict";
// SPDX-License-Identifier: MIT
const assert = require("node:assert/strict");
const fs = require("node:fs"), path = require("node:path"), vm = require("node:vm");
const ctx = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,"../package/contents/ui/SystemTrayPlacement.js"),"utf8").replace(/^\.pragma library\s*/,""),ctx);
const a = {itemId:"kmix",objectPath:"/StatusNotifierItem",service:":1.4"};
const b = {itemId:"steam",objectPath:"/StatusNotifierItem",service:":1.5"};
const entries = [a,b], prefs = {[ctx.identity(b)]:"primary"};
assert.equal(ctx.partition(entries,prefs).primary.length,2);
const down = ctx.move(entries,prefs,a,"secondary");
assert.equal(down.ok,true);
assert.equal(ctx.partition(entries,down.preferences).secondary[0],a);
assert.equal(Object.keys(prefs).length,1);
assert.equal(ctx.partition([{...a,service:":1.8"},b],down.preferences).secondary.length,1);
assert.equal(ctx.partition(entries,ctx.move(entries,down.preferences,a,"primary").preferences).primary.length,2);
assert.equal(ctx.move(entries,prefs,a,"outside").ok,false);
assert.equal(ctx.move([a,{...a}],prefs,a,"secondary").ok,false);
const missing = {};
assert.equal(ctx.move([missing],prefs,missing,"secondary").ok,false);
assert.equal(ctx.partition(entries,{x:"invalid"}).primary.length,1);
assert.equal(ctx.move([b],prefs,a,"secondary").ok,false);
console.log("OK: separación, traslado reversible, identidad, colisión, cancelación.");
