"use strict";
// DBusMenu isolated parser. Pure data: no D-Bus, Qt, subprocesses or actions.
// Fail closed on unknown busctl JSON representations.
const MAX_BYTES = 131072;
const MAX_ITEMS = 60;
const MAX_LABEL = 256;
const KEYS = new Set(["label", "enabled", "visible", "type", "children-display"]);
function plain(value) {
    return value !== null && typeof value === "object" &&
        !Array.isArray(value) && (Object.getPrototypeOf(value) === Object.prototype ||
                                 Object.getPrototypeOf(value) === null);
}
function variant(value, signature) {
    if (!plain(value) || value.type !== signature ||
        !Object.prototype.hasOwnProperty.call(value, "data")) return null;
    return value.data;
}
function properties(raw) {
    if (!plain(raw)) throw new Error("properties: expected dictionary");
    const safe = {};
    for (const [key, value] of Object.entries(raw)) {
        // Metadato visual opcional: solo nombres de iconos del tema, nunca rutas ni URL.
        if (key === "icon-name") {
            const icon = variant(value, "s");
            if (typeof icon === "string" && /^[A-Za-z0-9][A-Za-z0-9_.-]{0,127}$/.test(icon))
                safe[key] = icon;
            continue;
        }
        if (!KEYS.has(key)) continue;
        const signature = (key === "enabled" || key === "visible") ? "b" : "s";
        const data = variant(value, signature);
        if (signature === "b" ? typeof data !== "boolean" :
            typeof data !== "string" || data.length > MAX_LABEL) {
            throw new Error("properties: invalid typed value");
        }
        safe[key] = data;
    }
    return safe;
}
function decodeLayout(raw, options = {}) {
    const expectedRootId = options && Object.hasOwn(options, "rootId") ? options.rootId : 0;
    if (!Number.isSafeInteger(expectedRootId) || expectedRootId < 0 ||
        expectedRootId > 2147483647) throw new Error("reply: invalid expected root");
    if (typeof raw !== "string" || Buffer.byteLength(raw, "utf8") > MAX_BYTES)
        throw new Error("reply: size/type limit");
    const reply = JSON.parse(raw);
    if (!plain(reply) || reply.type !== "u(ia{sv}av)" ||
        !Array.isArray(reply.data) || reply.data.length !== 2)
        throw new Error("reply: unexpected signature");
    const [revision, root] = reply.data;
    if (!Number.isSafeInteger(revision) || revision < 0 || revision > 0xffffffff)
        throw new Error("reply: invalid revision");
    if (!Array.isArray(root) || root.length !== 3 || root[0] !== expectedRootId ||
        !Array.isArray(root[2])) throw new Error("reply: unknown layout encoding");
    const rootProps = properties(root[1]);
    const children = root[2];
    if (children.length > MAX_ITEMS) throw new Error("reply: too many children");
    const seen = new Set();
    const entries = children.map((entry) => {
        // busctl encodes the children of an 'av' as typed variants.
        const node = variant(entry, "(ia{sv}av)");
        if (!Array.isArray(node) || node.length !== 3 ||
            !Number.isSafeInteger(node[0]) || node[0] <= 0 ||
            node[0] > 2147483647 || seen.has(node[0]) ||
            !Array.isArray(node[2]) || node[2].length !== 0)
            throw new Error("reply: malformed or nested menu item");
        seen.add(node[0]);
        const p = properties(node[1]);
        return Object.freeze({
            id: node[0], label: p.label || "", enabled: p.enabled !== false,
            visible: p.visible !== false, type: p.type || "",
            submenu: p["children-display"] === "submenu",
            iconName: p["icon-name"] || ""
        });
    });
    return Object.freeze({
        revision, rootId: expectedRootId, root: Object.freeze(rootProps),
        entries: Object.freeze(entries)
    });
}
module.exports = Object.freeze({decodeLayout});
