.pragma library
// SPDX-License-Identifier: MIT
// A text fallback identifies the real item without inventing a pictogram.
function fallback(entry) {
    if (!entry) return "?"
    const raw = String(entry.title || entry.itemId || "").trim()
    const letters = raw.match(/[\p{L}\p{N}]/gu)
    return letters && letters.length ? letters.slice(0,2).join("").toUpperCase() : "?"
}
