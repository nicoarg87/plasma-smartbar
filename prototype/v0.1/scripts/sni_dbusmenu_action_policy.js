"use strict";
// Política pura de elegibilidad. No realiza llamadas DBus ni genera eventos.
// La autorización depende de la identidad vigente, revisión y entrada exacta.
function validId(n) { return Number.isSafeInteger(n) && n > 0 && n <= 2147483647; }
function validRevision(n) { return Number.isSafeInteger(n) && n >= 0 && n <= 0xffffffff; }
function validService(s) {
    return typeof s === "string" && s.length <= 255 &&
        /^:(?:[0-9]+\.)+[0-9]+$/.test(s);
}
function validPath(p) {
    return typeof p === "string" && p.length <= 256 &&
        /^\/(?:[A-Za-z0-9_]+(?:\/[A-Za-z0-9_]+)*)?$/.test(p) && p !== "/";
}
function snapshot(layout, identity) {
    if (!layout || !validRevision(layout.revision) ||
        !Array.isArray(layout.entries) || layout.entries.length > 60 ||
        !identity || !validService(identity.service) || !validPath(identity.itemPath) ||
        !validPath(identity.menuPath)) throw new Error("invalid menu snapshot");
    const seen = new Set();
    const entries = layout.entries.map(entry => {
        if (!entry || !validId(entry.id) || seen.has(entry.id) ||
            typeof entry.enabled !== "boolean" || typeof entry.visible !== "boolean" ||
            typeof entry.submenu !== "boolean" || typeof entry.type !== "string") {
            throw new Error("invalid menu entry");
        }
        seen.add(entry.id);
        return Object.freeze({
            id:entry.id, enabled:entry.enabled, visible:entry.visible,
            submenu:entry.submenu, type:entry.type
        });
    });
    return Object.freeze({
        service:identity.service, itemPath:identity.itemPath,
        menuPath:identity.menuPath, revision:layout.revision,
        entries:Object.freeze(entries)
    });
}
function eligible(state, request, current) {
    // current representa una comprobación NUEVA de identidad/revisión
    // que deberá proporcionar el integrador futuro antes de enviar eventos.
    if (!state || !request || !current || !validId(request.id) ||
        !validRevision(request.revision) || !validRevision(current.revision))
        return false;
    if (!validService(current.service) || !validPath(current.itemPath) ||
        !validPath(current.menuPath)) return false;
    if (state.service !== current.service || state.itemPath !== current.itemPath ||
        state.menuPath !== current.menuPath || state.revision !== current.revision ||
        request.revision !== state.revision) return false;
    const match = Array.isArray(state.entries) ?
        state.entries.find(entry => entry.id === request.id) : null;
    return !!match && match.enabled === true && match.visible === true &&
        match.submenu === false && match.type !== "separator" &&
        // DBusMenu: "standard" es el valor por defecto y puede omitirse.
        // Los tipos personalizados siguen denegados hasta validarse expresamente.
        (match.type === "" || match.type === "standard");
}
module.exports = Object.freeze({snapshot, eligible});
