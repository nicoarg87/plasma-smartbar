"use strict";
// Revalidación de instantáneas, solamente datos. Jamás envía eventos DBus.
// El integrador debe obtener el layout nuevo desde el servicio registrado.
const {snapshot, eligible} = require("./sni_dbusmenu_action_policy.js");
function revalidate(original, request, freshLayout, freshIdentity) {
    try {
        if (!original || !freshLayout || !freshIdentity || !request ||
            !Array.isArray(original.entries)) return false;
        const fresh = snapshot(freshLayout, freshIdentity);
        const current = {service:fresh.service, itemPath:fresh.itemPath,
            menuPath:fresh.menuPath, revision:fresh.revision};
        // Exigir elegibilidad tanto en instantánea original como en la nueva.
        // Esto evita permitir una entrada recientemente deshabilitada/ocultada
        // aunque el proveedor no haya incrementado su revisión.
        return eligible(original, request, current) &&
            eligible(fresh, request, current);
    } catch (_) {
        return false;
    }
}
module.exports = Object.freeze({revalidate});
