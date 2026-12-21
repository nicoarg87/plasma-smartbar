// SPDX-License-Identifier: MIT
"use strict";
const assert = require("node:assert/strict");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const {listTests, runSuite, DEFAULT_TIMEOUT_MS} = require("./ejecutar_todos.cjs");
const dir = fs.mkdtempSync(path.join(os.tmpdir(),"smartbar-runner-"));
try {
    assert.equal(DEFAULT_TIMEOUT_MS, 60000);
    fs.writeFileSync(path.join(dir,"test_01_block.cjs"), 'process.on("SIGTERM",()=>{});setInterval(()=>{},100);');
    const marker=path.join(dir,"marker");
    fs.writeFileSync(path.join(dir,"test_02_pass.cjs"), 'require("node:fs").writeFileSync('+JSON.stringify(marker)+',"done");');
    fs.writeFileSync(path.join(dir,"test_03_fail.cjs"), 'process.exit(7);');
    fs.writeFileSync(path.join(dir,"not_a_test.cjs"), 'process.exit(8);');
    assert.deepEqual(listTests(dir),["test_01_block.cjs","test_02_pass.cjs","test_03_fail.cjs"]);
    const results = runSuite(dir,1000);
    assert.equal(results.length,3);
    assert.equal(results[0].ok,false);
    assert.equal(results[0].timedOut,true);
    assert.equal(results[0].signal,"SIGKILL");
    assert.equal(results[1].ok,true);
    assert.equal(fs.readFileSync(marker,"utf8"),"done");
    assert.equal(results[2].ok,false);
    assert.equal(results[2].status,7);
    assert.equal(results[2].timedOut,false);
    console.log("NODE_RUNNER_TIMEOUT: real blocked process killed; remaining tests ran and failure reported.");
} finally {
    fs.rmSync(dir,{recursive:true,force:true});
}
