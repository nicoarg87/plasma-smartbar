.pragma library
// SPDX-License-Identifier: MIT
// Unknown artwork is not a device name or a fabricated pictogram.
function fallback(entry) { return "?" }
// Temporary containment of the reported crash: do not open remote menus
// for the unresolved-artwork entry, until the native crash is diagnosed.
function menuAllowed(entry) {
    return !!entry && entry.recoveryOnly !== true &&
        String(entry.iconSource || "").trim().length > 0
}
