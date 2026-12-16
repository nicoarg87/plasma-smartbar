"use strict";
// SPDX-License-Identifier: MIT
// Lectura asíncrona y aislada de un menú real. No envía acciones, ni registra hosts.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {execFile} = require("node:child_process");
const {decodeLayout} = require("./sni_dbusmenu_layout.js");
const {snapshot} = require("./sni_dbusmenu_action_policy.js");
const ids = {};
vm.runInNewContext(fs.readFileSync(path.join(__dirname,
    "../package/contents/ui/StatusNotifierIds.js"), "utf8")
    .replace(/^\s*\.pragma library\s*/, ""), ids);

const WATCHERS = ["org.kde.StatusNotifierWatcher", "org.freedesktop.StatusNotifierWatcher"];
const INTERFACES = ["org.kde.StatusNotifierItem", "org.freedesktop.StatusNotifierItem"];
const unique = /^:[0-9]+(?:\.[0-9]+)+$/;
const objectPath = /^\/(?:[A-Za-z0-9_]+(?:\/[A-Za-z0-9_]+)*)?$/;
const MAX_BYTES = 131072;
const MAX_MS = 12000;
function busctl(args, timeout) {
    return new Promise(resolve => {
        execFile("busctl", ["--user", "--no-pager", "--timeout=2s", ...args],
            {encoding:"utf8", timeout, maxBuffer:MAX_BYTES},
            (error, stdout) => resolve(error ? null : stdout.trim()));
    });
}
function quoted(raw, signature) {
    if (typeof raw !== "string") return null;
    const match = raw.match(/^([a-z]+)\s+("(?:[^"\\]|\\.)*")$/);
    if (!match || match[1] !== signature) return null;
    try { return JSON.parse(match[2]); } catch (_) { return null; }
}
function registered(raw) {
    if (typeof raw !== "string") return null;
    const m = raw.match(/^as\s+(\d+)(?:\s+(.*))?$/s);
    if (!m) return null;
    const count = Number(m[1]);
    if (!Number.isSafeInteger(count) || count > 128) return null;
    const tail = (m[2] || "").trim();
    if (!/^(?:"[^"\\]*"(?:\s+|$))*$/.test(tail)) return null;
    const values = [...tail.matchAll(/"([^"\\]*)"/g)].map(x => x[1]);
    return values.length === count ? ids.normalizeRegisteredIds(values) : null;
}
function createReader(query = busctl, report = () => {}) {
    function fail(stage) { report(stage); return null; }
    // Se recibe solo un identificador SNI, nunca una orden ni una ruta de menú.
    return async function readMenu(rawId) {
        const item = ids.parseRegisteredId(rawId);
        if (!item || item.objectPath === "/" || item.objectPath.length > 256)
            return fail("identificador");
        const deadline = Date.now() + MAX_MS;
        async function call(args) {
            const remaining = Math.min(2800, deadline - Date.now());
            if (remaining <= 0) return null;
            const result = await query(args, remaining);
            return typeof result === "string" &&
                Buffer.byteLength(result, "utf8") <= MAX_BYTES &&
                Date.now() <= deadline ? result : null;
        }
        async function owner(name) {
            const value = quoted(await call(["call", "org.freedesktop.DBus",
                "/org/freedesktop/DBus", "org.freedesktop.DBus",
                "GetNameOwner", "s", name]), "s");
            return typeof value === "string" && value.length <= 255 &&
                unique.test(value) && (!unique.test(name) || name === value) ? value : null;
        }
        async function members(watcher, watcherOwner) {
            return registered(await call(["get-property", watcherOwner,
                "/StatusNotifierWatcher", watcher, "RegisteredStatusNotifierItems"]));
        }
        async function menuPath(itemOwner) {
            for (const iface of INTERFACES) {
                const value = quoted(await call(["get-property", itemOwner,
                    item.objectPath, iface, "Menu"]), "o");
                if (value === null) continue;
                return typeof value === "string" && value !== "/" &&
                    value.length <= 256 && objectPath.test(value) ? value : null;
            }
            return null;
        }
        const hasItem = list => Array.isArray(list) &&
            list.some(entry => entry.key === item.key);
        try {
            let watcher = null, watcherOwner = null;
            for (const name of WATCHERS) {
                const resolved = await owner(name);
                if (!resolved) continue;
                const list = await members(name, resolved);
                if (list === null) continue;
                // No buscar en otro watcher cuando el primario ya respondió.
                if (!hasItem(list)) return fail("registro");
                watcher = name;
                watcherOwner = resolved;
                break;
            }
            if (!watcher) return fail("watcher");
            const service = await owner(item.service);
            if (!service) return fail("propietario");
            const menu = await menuPath(service);
            if (!menu) return fail("ruta-menu");
            const raw = await call(["--json=short", "call", service, menu,
                "com.canonical.dbusmenu", "GetLayout", "iias", "0", "1", "6",
                "label", "enabled", "visible", "type", "children-display", "icon-name"]);
            if (raw === null) return fail("get-layout");
            let layout;
            try { layout = decodeLayout(raw); } catch (_) { return fail("decodificacion"); }
            // Revalidar registro, propietarios y ruta después de la lectura.
            // Se usa el nombre único en todas las consultas al ítem.
            if (await owner(watcher) !== watcherOwner ||
                !hasItem(await members(watcher, watcherOwner)) ||
                await owner(item.service) !== service ||
                await menuPath(service) !== menu) return fail("revalidacion");
            const identity = Object.freeze({service, itemPath:item.objectPath, menuPath:menu});
            let policy;
            try { policy = snapshot(layout, identity); } catch (_) { return fail("politica"); }
            report("ok");
            return Object.freeze({identity, layout, policy});
        } catch (_) { return fail("consulta"); }
    };
}
module.exports = Object.freeze({createReader, registered, quoted});
