"use strict";
// SPDX-License-Identifier: MIT
// Acción aislada: revalidación inmediatamente anterior a un único Event.
// No acepta métodos, firmas, argumentos ni destinos arbitrarios.
const {execFile} = require("node:child_process");
const {createReader} = require("./sni_dbusmenu_reader.js");
const {snapshot} = require("./sni_dbusmenu_action_policy.js");
const {revalidate} = require("./sni_dbusmenu_revalidation.js");

function sendEvent(args) {
    return new Promise(resolve => {
        execFile("busctl", ["--user", "--no-pager", "--timeout=2s", "--auto-start=no", ...args],
            {encoding:"utf8",timeout:2800,maxBuffer:4096},
            error => resolve(!error));
    });
}
function createDispatcher(readMenu = createReader(), send = sendEvent) {
    return async function dispatch(registeredId, displayed, id) {
        try {
            if (!displayed || typeof registeredId !== "string" ||
                registeredId.length > 512 || !Number.isSafeInteger(id)) return false;
            const identity = {service:displayed.service,itemPath:displayed.itemPath,
                menuPath:displayed.menuPath};
            const original = snapshot(displayed, identity);
            const request = {id,revision:original.revision};
            // Leer nuevamente desde el watcher y fijar el propietario único.
            const fresh = await readMenu(registeredId);
            if (!fresh || !revalidate(original, request, fresh.layout, fresh.identity))
                return false;
            // Rechazar también sustituciones de etiqueta sin cambio de revisión.
            const before = displayed.entries.find(row => row.id === id);
            const after = fresh.layout.entries.find(row => row.id === id);
            if (!before || !after || typeof before.label !== "string" ||
                before.label !== after.label) return false;
            // Firma estándar: id, evento, variant de datos, timestamp.
            // Timestamp 0: no se dispone de un timestamp de entrada X11 válido.
            // Nunca reintentar: una respuesta perdida no prueba que no se ejecutó.
            return await send(["call",fresh.identity.service,fresh.identity.menuPath,
                "com.canonical.dbusmenu","Event","isvu",String(id),"clicked","i","0","0"]) === true;
        } catch (_) { return false; }
    };
}
module.exports = Object.freeze({createDispatcher});
