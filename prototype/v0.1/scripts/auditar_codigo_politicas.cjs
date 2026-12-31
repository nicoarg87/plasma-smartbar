#!/usr/bin/env node
// SPDX-License-Identifier: MIT
// Inventario diagnóstico de solo lectura. No importa ni ejecuta módulos de SmartBar.
"use strict";
const fs = require("node:fs");
const path = require("node:path");
const crypto = require("node:crypto");
const {execFileSync, spawnSync} = require("node:child_process");
const root = path.resolve(__dirname, "../../..");
const tracked = execFileSync("git", ["ls-files", "-z"], {cwd:root, encoding:"utf8", timeout:10000, maxBuffer:2000000}).split("\0").filter(Boolean);
const trackedSet = new Set(tracked);
const sourceFiles = tracked.filter(p => /\.(qml|js|cjs|cpp|h|sh|py|xml|json|yml)$/.test(p));
const findings = {missingImports:[], assetCandidates:[], syntaxErrors:[], assetIntegrity:[], defaults:[], factoryPresets:[], duplicateConfigKeys:[], directSystemOperationCandidates:[], tests:{total:0,sourceReads:0,vm:0,childProcess:0}, qml:{files:0,withAccessibleMarker:0}, largestSources:[]};
// Marcadores declarados, no dictamen de titularidad ni ejecución de REUSE lint.
const sourceLicenseMarkers = {scope:"tracked sourceFiles and first 50 lines; global MIT policy is separate; absent header is not proof of missing license",filesScanned:0,byExpression:Object.create(null),unmarked:[],nonMitHeaders:[],copyrightHeaders:[]};
const extensions = {};
const candidateRx = /(?:\b(?:pkill|killall|sudo|rm\s+-rf|chmod|qdbus6?|kwriteconfig6?|plasmashell)\b|QProcess::(?:startDetached|execute)|QDesktopServices::openUrl|Qt\.openUrlExternally|spawnSync\s*\(|execFileSync\s*\()/;
const defaultsRx = /^\s*(?:readonly\s+)?property\s+bool\s+((?:demo)?(?:AutoCollapseSO|AutoCollapseTray|AutoReturnRight|SoLeftClickOpensLauncher|autoCollapseSO|autoCollapseTray|autoReturnRight|soLeftClickOpensLauncher))\s*:\s*(true|false)\b/gm;
for(const file of tracked) {
    const ext = path.extname(file) || "(sin extensión)";
    extensions[ext] = (extensions[ext] || 0) + 1;
}
function exists(rel) {
    const normalized = path.posix.normalize(rel);
    return trackedSet.has(normalized) || tracked.some(f => f.startsWith(normalized + "/"));
}
function syntax(file, program, args) {
    const result = spawnSync(program,args,{cwd:root,encoding:"utf8",timeout:10000,maxBuffer:200000});
    if(result.error || result.status !== 0) findings.syntaxErrors.push({file,error:String(result.error?.message || result.stderr || result.stdout || result.status).slice(0,500)});
}
for(const file of sourceFiles) {
    const raw = fs.readFileSync(path.join(root,file),"utf8");
    const lines = raw.split("\n");
    const ext = path.extname(file);
    const header = lines.slice(0,50);
    sourceLicenseMarkers.filesScanned++;
    const markers = [...new Set(header.map(line => line.match(/^\s*(?:(?:\/\/|#|\/\*+|\*|<!--)\s*)SPDX-License-Identifier:\s*(.+?)\s*(?:\*\/|-->)?\s*$/)).filter(Boolean).map(match=>match[1]))];
    if(!markers.length) sourceLicenseMarkers.unmarked.push(file);
    for(const expression of markers) {
        sourceLicenseMarkers.byExpression[expression] = (sourceLicenseMarkers.byExpression[expression] || 0) + 1;
        if(expression !== "MIT") sourceLicenseMarkers.nonMitHeaders.push({file,expression});
    }
    if(header.some(line=>/^\s*(?:(?:\/\/|#|\/\*+|\*|<!--)\s*)(?:SPDX-FileCopyrightText:|Copyright\b)/i.test(line))) sourceLicenseMarkers.copyrightHeaders.push(file);
    findings.largestSources.push({file,lines:lines.length-Number(raw.endsWith("\n"))});
    if(ext === ".qml") {
        findings.qml.files++;
        if(/\bAccessible\./.test(raw)) findings.qml.withAccessibleMarker++;
    }
    if(/\.(qml|js)$/.test(file)) {
        for(const match of raw.matchAll(/^\s*(?:import|\.import)\s+["']([^"']+)["']/gm)) {
            const target = match[1];
            if(!/^(?:qrc:|:\/|\/|https?:)/.test(target) && !exists(path.posix.join(path.posix.dirname(file),target))) findings.missingImports.push({file,target});
        }
        for(const match of raw.matchAll(/["'](assets\/[^"'\\\n]+\.(?:gif|png|svg|webp|jpg|jpeg))["']/gi)) {
            const target = match[1];
            if(!exists(path.posix.join(path.posix.dirname(file),target))) findings.assetCandidates.push({file,target});
        }
        for(const match of raw.matchAll(defaultsRx)) findings.defaults.push({file,key:match[1],value:match[2]});
        if(/\/Factory(?:Day|Night|Sunset)Theme\.js$/.test(file)) findings.factoryPresets.push({file,nullPreset:/\bvar\s+preset\s*=\s*null\b/.test(raw)});
    }
    if(/\/tests\/test_.*\.cjs$/.test(file)) {
        findings.tests.total++;
        if(/readFileSync/.test(raw)) findings.tests.sourceReads++;
        if(/runInNewContext|runInContext|new\s+vm\.Script/.test(raw)) findings.tests.vm++;
        if(/child_process|spawnSync|execFileSync/.test(raw)) findings.tests.childProcess++;
    }
    if(ext===".cjs") syntax(file,process.execPath,["--check",file]);
    if(ext===".sh") syntax(file,"bash",["-n",file]);
    if(ext===".py") syntax(file,"python3",["-c","import ast,sys; ast.parse(open(sys.argv[1],encoding='utf-8').read(),filename=sys.argv[1])",file]);
    if(file.endsWith("/config/main.xml")) {
        const keys = new Set();
        for(const match of raw.matchAll(/<entry\s+name="([^"]+)"[^>]*>/g)) {
            if(keys.has(match[1])) findings.duplicateConfigKeys.push({file,key:match[1]});
            keys.add(match[1]);
        }
    }
    if(!/\/tests\//.test(file) && /\.(qml|js|cjs|cpp|h|sh|py)$/.test(file) && !file.endsWith("/auditar_codigo_politicas.cjs")) {
        const matches = lines.map((line,index)=>({line,index:index+1})).filter(x=>! /^\s*(?:\/\/|#(?!include)|\*)/.test(x.line) && candidateRx.test(x.line));
        if(matches.length) findings.directSystemOperationCandidates.push({file,count:matches.length,lines:matches.map(x=>x.index)});
    }
}
const manifestPath="prototype/v0.1/package/contents/ui/assets/wallpapers/manifest.json";
const manifest=JSON.parse(fs.readFileSync(path.join(root,manifestPath),"utf8"));
for(const asset of manifest.assets) {
    const present=trackedSet.has(asset.file);
    const bytes=present?fs.readFileSync(path.join(root,asset.file)):null;
    findings.assetIntegrity.push({file:asset.file,present,license:asset.license,bytesMatch:bytes?bytes.length===asset.bytes:false,sha256Match:bytes?crypto.createHash("sha256").update(bytes).digest("hex")===asset.sha256:false});
}
findings.assetCandidates = [...new Map(findings.assetCandidates.map(a=>[a.file+"|"+a.target,a])).values()];
findings.largestSources.sort((a,b)=>b.lines-a.lines);
findings.largestSources=findings.largestSources.slice(0,12);
console.log("AUDITORIA_POLITICAS_BEGIN");
console.log(JSON.stringify({tracked:tracked.length,sourceFiles:sourceFiles.length,extensions,sourceLicenseMarkers,findings},null,2));
console.log("AUDITORIA_POLITICAS_END");
console.log("Diagnóstico de solo lectura; candidatos no equivalen a defectos. No ejecuta Qt ni acciones del programa.");
