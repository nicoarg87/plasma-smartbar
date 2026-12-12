// SPDX-License-Identifier: MIT
"use strict";
const assert=require("node:assert/strict");
const fs=require("node:fs");
const crypto=require("node:crypto");
const {readProcess,executableFingerprint,fingerprintPair}=require("../scripts/medir_recursos.cjs");
const target={pid:process.pid,start:readProcess(process.pid).start};
const expected=crypto.createHash("sha256").update(fs.readFileSync("/proc/self/exe")).digest("hex");
assert.equal(executableFingerprint(target),expected);
assert.throws(()=>executableFingerprint({...target,start:target.start+1n}),/identidad modificada/);
assert.throws(()=>fingerprintPair([target]),/binarios distintos/);
console.log("RESOURCE_PROVENANCE: executable hash and stale identity checks passed");
