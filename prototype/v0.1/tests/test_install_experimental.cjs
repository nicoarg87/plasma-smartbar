"use strict";
// SPDX-License-Identifier: MIT
const assert=require("node:assert/strict");
const path=require("node:path");
const {spawnSync}=require("node:child_process");
const result=spawnSync("python3",[path.join(__dirname,"test_install_experimental.py")],{encoding:"utf8",timeout:45000});
assert.equal(result.status,0,result.stdout+"\n"+result.stderr+"\n"+String(result.error||""));
console.log(result.stdout.trim());
