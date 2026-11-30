#!/usr/bin/env node
"use strict";
const assert = require("node:assert/strict");
const {decodeLayout} = require("../scripts/sni_dbusmenu_layout.js");
let count = 0;
function check(name, fn) { fn(); console.log("PASS " + name); count++; }
const child = (id, label = "Volumen") => ({
    type: "(ia{sv}av)",
    data: [id, {label: {type:"s",data:label},
                enabled:{type:"b",data:true},
                visible:{type:"b",data:true}}, []]
});
const reply = (items = [child(1)]) =>
    JSON.stringify({type:"u(ia{sv}av)",data:[1,[0,{},items]]});
check("menú de profundidad uno", () => {
    assert.deepEqual(decodeLayout(reply()).entries.map(x => x.label), ["Volumen"]);
});
check("menú vacío", () => assert.equal(decodeLayout(reply([])).entries.length, 0));
check("rechazar firma incorrecta", () =>
    assert.throws(() => decodeLayout('{"type":"s","data":[]}')));
check("rechazar respuesta malformada", () =>
    assert.throws(() => decodeLayout("{no-json")));
check("rechazar doble ID", () =>
    assert.throws(() => decodeLayout(reply([child(1),child(1)]))));
check("rechazar ID negativo", () =>
    assert.throws(() => decodeLayout(reply([child(-1)]))));
check("rechazar variantes no tipadas", () =>
    assert.throws(() => decodeLayout(reply([[1,{},[]]]))));
check("rechazar propiedades de tipo incorrecto", () => {
    const invalid = child(1); invalid.data[1].enabled = {type:"s",data:"true"};
    assert.throws(() => decodeLayout(reply([invalid])));
});
check("rechazar subárboles no esperados", () => {
    const invalid = child(1); invalid.data[2] = [child(2)];
    assert.throws(() => decodeLayout(reply([invalid])));
});
check("límite de cantidad", () =>
    assert.throws(() => decodeLayout(reply(Array.from({length:61},(_,i)=>child(i+1))))));
check("límite de bytes", () =>
    assert.throws(() => decodeLayout(" ".repeat(131073))));
check("rechazar raíz desconocida", () =>
    assert.throws(() => decodeLayout(JSON.stringify({
        type:"u(ia{sv}av)", data:[1,{unexpected:"shape"}]
    }))));
check("leer submenú por ID de raíz explícito", () => {
    const data = JSON.stringify({type:"u(ia{sv}av)",data:[2,[11,{},[child(12)]]]});
    const parsed = decodeLayout(data, {rootId:11});
    assert.equal(parsed.rootId, 11);
    assert.equal(parsed.entries[0].id, 12);
});
check("rechazar submenú con raíz inesperada", () => {
    const data = JSON.stringify({type:"u(ia{sv}av)",data:[2,[11,{},[child(12)]]]});
    assert.throws(() => decodeLayout(data, {rootId:10}));
});
check("rechazar ID de raíz malformado", () =>
    assert.throws(() => decodeLayout(reply(), {rootId:-1})));
console.log("DBusMenu lector aislado: " + count + " pruebas PASS");
