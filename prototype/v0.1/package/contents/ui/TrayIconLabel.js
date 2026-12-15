.pragma library
// SPDX-License-Identifier: MIT
// A text fallback identifies the real item without inventing a pictogram.
function fallback(entry) {
    if (!entry) return "?"
    const raw = String(entry.title || entry.itemId || "").trim()
    const letters = Array.from(raw).filter(ch => /[0-9]/.test(ch) || ch.toLowerCase() !== ch.toUpperCase())
    return letters && letters.length ? letters.slice(0,2).join("").toUpperCase() : "?"
}
