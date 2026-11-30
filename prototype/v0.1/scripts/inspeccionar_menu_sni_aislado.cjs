#!/usr/bin/env node
"use strict";
// Ensayo de DBusMenu completamente SEPARADO de Soledad/Malvina.
// Lee la firma de GetLayout con busctl como proceso hijo; nunca convierte
// QDBusArgument, ejecuta Event/Activate ni registra otro host de KDE.
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const {execFileSync} = require("node:child_process");
const {decodeLayout} = require("./sni_dbusmenu_layout.js");

if (process.argv.length !== 2) {
    console.error("Uso: node prototype/v0.1/scripts/inspeccionar_menu_sni_aislado.cjs");
    process.exit(2);
}
const ids = {};
const idsPath = path.resolve(__dirname, "../package/contents/ui/StatusNotifierIds.js");
vm.runInNewContext(
    fs.readFileSync(idsPath, "utf8").replace(/^\.pragma library\s*/, ""), ids
);
const watcherNames = ["org.kde.StatusNotifierWatcher",
                      "org.freedesktop.StatusNotifierWatcher"];
const itemInterfaces = ["org.kde.StatusNotifierItem",
                        "org.freedesktop.StatusNotifierItem"];
const validObjectPath = /^\/(?:[A-Za-z0-9_]+(?:\/[A-Za-z0-9_]+)*)?$/;
function busctl(args, maxBuffer = 65536) {
    try {
        return execFileSync("busctl", ["--user", "--no-pager", ...args],
            {encoding:"utf8", timeout:2800, maxBuffer,
             stdio:["ignore","pipe","ignore"]}).trim();
    } catch (_) { return null; }
}
function dbusQuoted(raw, signature) {
    if (!raw) return null;
    const m = raw.match(/^([a-z]+)\s+("(?:[^"\\]|\\.)*")$/);
    if (!m || m[1] !== signature) return null;
    try { return JSON.parse(m[2]); } catch (_) { return null; }
}
function items(raw) {
    if (!raw) return null;
    const m = raw.match(/^as\s+(\d+)(?:\s+(.*))?$/s);
    if (!m) return null;
    const expected = Number(m[1]);
    if (!Number.isSafeInteger(expected) || expected > 128) return null;
    const text = m[2] || "";
    const found = [...text.matchAll(/"([^"\\]*)"/g)].map(x => x[1]);
    if (found.length !== expected) return null;
    return ids.normalizeRegisteredIds(found);
}

// Huella estructural sin datos de usuario: solo tipos y tamaños acotados.
// Ninguna etiqueta, nombre de aplicación, identificador o valor se imprime.
function kind(value) {
    if (value === null) return "null";
    if (Array.isArray(value)) return "array";
    if (typeof value === "object") return "object";
    return typeof value;
}
function structureFingerprint(parsed) {
    if (!parsed || !Array.isArray(parsed.data) || parsed.data.length !== 2)
        return "sin estructura reconocible";
    const root = parsed.data[1];
    if (!Array.isArray(root))
        return "raíz=" + kind(root);
    const props = root[1], children = root[2];
    const first = Array.isArray(children) && children.length ? children[0] : null;
    const node = first && typeof first === "object" &&
        !Array.isArray(first) && Object.hasOwn(first, "data") ? first.data : first;
    const nodeProps = Array.isArray(node) ? node[1] : null;
    const firstProp = Array.isArray(nodeProps) ? nodeProps[0] :
        nodeProps && typeof nodeProps === "object" ? Object.values(nodeProps)[0] : null;
    const propVariant = Array.isArray(firstProp) ? firstProp[1] : firstProp;
    return ["raíz=" + root.length,
            "props=" + kind(props),
            "hijos=" + kind(children),
            "primerHijo=" + kind(first),
            "nodo=" + kind(node),
            "propsNodo=" + kind(nodeProps),
            "primeraProp=" + kind(firstProp),
            "valorProp=" + kind(propVariant)].join(" ");
}

let registered = null;
let watcherName = "";
for (const watcher of watcherNames) {
    const list = items(busctl(["get-property", watcher, "/StatusNotifierWatcher",
                               watcher, "RegisteredStatusNotifierItems"]));
    if (list !== null) { registered = list; watcherName = watcher; break; }
}
if (registered === null) {
    console.error("No se encontró un watcher SNI consultable. KDE no fue modificado.");
    process.exit(4);
}
console.log("Diagnóstico DBusMenu aislado · " + watcherName);
console.log("Indicadores registrados: " + registered.length);
let candidateCount = 0, validReplies = 0, failedReplies = 0;
let decodedMenus = 0, rejectedLayouts = 0;
// La exploración solo alcanza hijos anunciados en el nivel raíz; sin recursión.
const MAX_SUBMENUS_TOTAL = 4;
let submenusAnnounced = 0, submenusAttempted = 0;
let submenusDecoded = 0, submenusRejected = 0;
for (const item of registered.slice(0, 16)) {
    let menuPath = null;
    for (const iface of itemInterfaces) {
        menuPath = dbusQuoted(busctl(["get-property", item.service, item.objectPath,
                                      iface, "Menu"]), "o");
        if (menuPath !== null) break;
    }
    if (menuPath === null || menuPath === "/") continue;
    if (!validObjectPath.test(menuPath) || menuPath.length > 256) continue;
    candidateCount++;
    // Consulta estándar iias: parentId=0, depth=1 y propiedades limitadas.
    // La ejecución completa y su deserialización compleja corren en busctl,
    // no en el proceso Qt de las islas; nunca invoca clics ni Event().
    const reply = busctl(["--json=short", "--timeout=2s", "call",
                          item.service, menuPath, "com.canonical.dbusmenu",
                          "GetLayout", "iias", "0", "1", "5",
                          "label", "enabled", "visible", "type",
                          "children-display"], 131072);
    if (!reply) {
        failedReplies++;
        console.log("Menú " + candidateCount + ": GetLayout no respondió o excedió los límites.");
        continue;
    }
    try {
        const value = JSON.parse(reply);
        const signature = value && typeof value === "object" ? value.type : null;
        if (signature === "u(ia{sv}av)" && Array.isArray(value.data) &&
            value.data.length === 2) {
            validReplies++;
            console.log("Menú " + candidateCount +
                        ": respuesta recibida; firma u(ia{sv}av) válida.");
            console.log("Menú " + candidateCount + " estructura: " + structureFingerprint(value));
            try {
                const parsed = decodeLayout(reply);
                decodedMenus++;
                console.log("Menú " + candidateCount + ": elementos interpretados: " + parsed.entries.length);
                const advertised = parsed.entries.filter(entry => entry.submenu && entry.visible);
                submenusAnnounced += advertised.length;
                for (const entry of advertised) {
                    if (submenusAttempted >= MAX_SUBMENUS_TOTAL) break;
                    submenusAttempted++;
                    // Solo GetLayout, profundidad 1: consulta un ID previamente anunciado.
                    // No se consultan submenús de submenús, ni se imprimen IDs o etiquetas.
                    const childReply = busctl(["--json=short", "--timeout=2s", "call",
                        item.service, menuPath, "com.canonical.dbusmenu",
                        "GetLayout", "iias", String(entry.id), "1", "5",
                        "label", "enabled", "visible", "type",
                        "children-display"], 131072);
                    if (!childReply) {
                        submenusRejected++;
                        continue;
                    }
                    try {
                        decodeLayout(childReply, {rootId: entry.id});
                        submenusDecoded++;
                    } catch (_) {
                        submenusRejected++;
                    }
                }
            } catch (_) {
                rejectedLayouts++;
                console.log("Menú " + candidateCount + ": estructura interna no compatible; lectura rechazada sin ejecutar acciones.");
            }
        } else {
            failedReplies++;
            console.log("Menú " + candidateCount +
                        ": JSON recibido, formato distinto; no se interpretó.");
        }
    } catch (_) {
        failedReplies++;
        console.log("Menú " + candidateCount +
                    ": respuesta no compatible con JSON; no se interpretó.");
    }
}
console.log("Menús anunciados: " + candidateCount);
console.log("Respuestas compatibles: " + validReplies);
console.log("Respuestas no compatibles o fallidas: " + failedReplies);
console.log("Menús interpretados en aislamiento: " + decodedMenus);
console.log("Estructuras internas rechazadas: " + rejectedLayouts);
console.log("Submenús anunciados: " + submenusAnnounced);
console.log("Submenús consultados: " + submenusAttempted);
console.log("Submenús interpretados: " + submenusDecoded);
console.log("Submenús rechazados o fallidos: " + submenusRejected);
console.log("Solo lectura. Ningún menú fue ejecutado; Soledad y Malvina no se iniciaron.");
