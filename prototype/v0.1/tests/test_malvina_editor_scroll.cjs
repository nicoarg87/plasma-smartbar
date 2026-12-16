// SPDX-License-Identifier: MIT
// Scope: hide only the horizontal indicator of the actual Malvina editor.
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const source = fs.readFileSync(path.join(__dirname,"../package/contents/ui/MalvinaSearch.qml"),"utf8");
const start = source.indexOf("            QQC2.ScrollView {\n                id: queryScroll");
const end = source.indexOf("            QQC2.Button {\n                id: clearButton",start);
assert(start >= 0 && end > start, "actual search editor not found");
const editor = source.slice(start,end);
const policy = "QQC2.ScrollBar.horizontal.policy: QQC2.ScrollBar.AlwaysOff";
assert.equal(source.split(policy).length,2);
assert(editor.includes(policy));
assert(!editor.includes("ScrollBar.vertical.policy"));
assert(!editor.includes("interactive: false"));
assert(editor.includes("wrapMode: TextEdit.Wrap"));
assert(editor.includes("selectByMouse: true"));
assert(editor.includes("search.handleEditorKey(event)"));
assert(editor.includes("text: search.queryText"));
assert(editor.includes("search.moveSection(false)"));
assert(editor.includes("search.moveSection(true)"));
if (process.argv[2]) {
    // Extract the production editor unchanged except for an observation property.
    const actual = editor.replace("id: queryScroll","id: queryScroll\n                readonly property var horizontalBar: QQC2.ScrollBar.horizontal");
    const harness = `import QtQuick
import QtQuick.Controls as QQC2
import QtTest
Item {
    width: 240
    height: 92
    QtObject {
        id: search
        property string queryText: ""
        property int navigationSection: 0
        property int visibleSection: 1
        function moveSection(backwards) {}
        function handleEditorKey(event) {}
    }
` + actual + `
    TestCase {
        name: "MalvinaEditorScrollPolicy"
        when: windowShown
        function test_short_and_long_text() {
            compare(queryScroll.horizontalBar.policy, QQC2.ScrollBar.AlwaysOff)
            queryInput.text = "texto corto"
            tryCompare(queryScroll.horizontalBar, "visible", false)
            compare(search.queryText, "texto corto")
            queryInput.text = "palabra ".repeat(250)
            tryVerify(function() { return queryScroll.contentHeight > queryScroll.height })
            compare(queryScroll.horizontalBar.policy, QQC2.ScrollBar.AlwaysOff)
            compare(queryScroll.horizontalBar.visible, false)
            queryInput.forceActiveFocus()
            queryInput.cursorPosition = queryInput.length
            compare(queryInput.cursorPosition, queryInput.length)
            queryInput.select(0,7)
            compare(queryInput.selectedText,"palabra")
            queryInput.deselect()
            queryInput.insert(queryInput.length," final")
            verify(search.queryText.endsWith(" final"))
            queryScroll.contentItem.contentY = 30
            tryVerify(function() { return queryScroll.contentItem.contentY > 0 })
            compare(queryScroll.horizontalBar.visible, false)
        }
    }
}
`;
    fs.writeFileSync(process.argv[2],harness);
}
console.log("OK: política horizontal localizada; editor, teclado y desplazamiento vertical preservados.");
