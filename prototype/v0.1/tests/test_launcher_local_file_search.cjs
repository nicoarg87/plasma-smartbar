#!/usr/bin/env node
// SPDX-License-Identifier: MIT
"use strict";
const fs = require("node:fs"), path = require("node:path"), assert = require("node:assert/strict");
const read = p => fs.readFileSync(path.join(__dirname,"..",p),"utf8");
const cpp = read("native_probes/local_file_search.cpp");
const ui = read("package/contents/ui/SoLauncherPopup.qml");
const header = read("native_probes/local_file_search.h");
assert.match(header,/Q_OBJECT/);
const signals = header.match(/(?:signals|Q_SIGNALS)\s*:\s*([\s\S]*?)(?=\b(?:public|private|protected)\s*:|};)/);
assert.ok(signals, "QObject must declare its signals");
for (const [,name] of header.matchAll(/Q_PROPERTY\([^\n]*\bNOTIFY\s+(\w+)\)/g)) {
    assert.match(signals[1], new RegExp("\\bvoid\\s+"+name+"\\s*\\(\\s*\\)\\s*;"));
}
for (const [,name] of cpp.matchAll(/\bemit\s+(\w+)\s*\(/g)) {
    assert.match(signals[1], new RegExp("\\bvoid\\s+"+name+"\\s*\\("));
}
assert.match(ui,/target: launcher.localFileSearch[\s\S]*?function onChanged\(\)/);
assert.match(cpp,/constexpr int maxResults = 200/);
assert.match(cpp,/constexpr int timeoutMs = 5000/);
assert.match(cpp,/constexpr int maxBytes = 1024 \* 1024/);
assert.match(cpp,/!folder.isLocalFile\(\)/);
assert.match(cpp,/root == QDir::rootPath\(\)/);
assert.match(cpp,/QStringLiteral\("-P"\), root, QStringLiteral\("-xdev"\)/);
assert.match(cpp,/QStringLiteral\("-name"\), QStringLiteral\("\.\*"\), QStringLiteral\("-prune"\)/);
assert.match(cpp,/QStringLiteral\("-iname"\), literalPattern\(term\), QStringLiteral\("-print0"\)/);
assert.match(cpp,/QFile::encodeName\(path\) != bytes/);
assert.match(cpp,/QUrl::FullyEncoded/);
assert.match(cpp,/process != m_process/);
assert.match(cpp,/if \(old\) old->kill\(\)/);
assert.match(cpp,/QTimer::singleShot\(timeoutMs/);
assert.doesNotMatch(cpp,/waitForFinished|waitForStarted|startCommand|QStringLiteral\("-exec"\)|qDebug\(|qInfo\(/);
assert.match(ui,/interval: 250/);
assert.match(ui,/localFileSearch.cancel\(\)/);
assert.match(ui,/onVisibleChanged:\s*\{[\s\S]*?if \(!visible\)[\s\S]*?browseRequested = false[\s\S]*?scheduleFileSearch\(\)/);
assert.match(ui,/onFilesModeChanged:\s*\{[\s\S]*?scheduleFileSearch\(\)/);
assert.match(ui,/function navigateFolder\(url\)[\s\S]*?launcher.currentFolder = url[\s\S]*?scheduleFileSearch\(\)/);
assert.match(ui,/launcher.localFileSearch.search\(launcher.currentFolder, searchInput.text\)/);
assert.match(ui,/model: !launcher.fileResultsRequested \? null :\s*\(launcher.recursiveSearch \? recursiveFiles : folderModelLoader.item\)/);
assert.match(ui,/launcher.selectFile\(fileUrl, fileIsDir, !!\(mouse.modifiers & Qt.ControlModifier\)\)/);
assert.match(ui,/Qt.openUrlExternally\(launcher.currentFolder\)/);
assert.match(ui,/launcher.selectApplication\(matches\[0\]\)/);
assert.match(read("native_probes/CMakeLists.txt"),/local_file_search.cpp/);
assert.match(read("native_probes/soledad_input_mask_main.cpp"),/setContextProperty\("smartbarLocalFileSearch", &localFileSearch\)/);
assert.match(read("preview_soledad_input_mask.qml"),/localFileSearch: smartbarContinuousMode \? smartbarLocalFileSearch : null/);
assert.match(read("package/contents/ui/SoledadLauncherHost.qml"),/localFileSearch: host.localFileSearch/);
// QtCore StandardPaths returns a URL, not a filesystem path.
assert.match(ui,/readonly property url homeFolder: StandardPaths\.writableLocation\(StandardPaths\.HomeLocation\)/);
assert.doesNotMatch(ui,/"file:\/\/"\s*\+\s*StandardPaths/);
assert.match(ui,/property url currentFolder: homeFolder/);
assert.match(ui,/folder: launcher.currentFolder/);
assert.match(ui,/text: "Inicio"[\s\S]*?launcher.navigateFolder\(launcher.homeFolder\)/);
assert.match(ui,/if \(!\(localFileActions \? localFileActions.openFolder\(launcher.currentFolder\) : Qt.openUrlExternally\(launcher.currentFolder\)\)\)\s*folderActionError =/);
assert.match(ui,/launcher.folderActionError.length \? launcher.folderActionError/);
console.log("OK: local file search bounds, cancellation, privacy, UI integration and existing actions.");
