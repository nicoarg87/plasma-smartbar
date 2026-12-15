// SPDX-License-Identifier: MIT
.pragma library

// Presentation preferences are independent of provider URLs, consent,
// enabled state, ordering, themes and the SO logo. No image or network I/O.
function validMode(value) {
    return value === "both" || value === "icon" || value === "text"
}
function validId(id) {
    return typeof id === "string" && /^[a-z][a-z0-9-]{0,63}$/.test(id)
        && id !== "constructor" && id !== "prototype"
}
function read(serialized) {
    if (serialized === undefined || serialized === null || serialized === "")
        return {ok:true, entries:[]}
    if (typeof serialized !== "string" || serialized.length > 16384)
        return {ok:false, entries:[]}
    let data
    try { data = JSON.parse(serialized) } catch (error) {
        return {ok:false, entries:[]}
    }
    if (!data || data.version !== 1 || !Array.isArray(data.entries) ||
            data.entries.length > 64) return {ok:false, entries:[]}
    const used = new Set()
    for (const entry of data.entries) {
        if (!entry || !validId(entry.id) || !validMode(entry.mode) ||
                used.has(entry.id)) return {ok:false, entries:[]}
        used.add(entry.id)
    }
    return {ok:true, entries:data.entries, data:data}
}
function modeFor(serialized, id) {
    const parsed = read(serialized)
    if (!parsed.ok || !validId(id)) return "both"
    const entry = parsed.entries.find(item => item.id === id)
    return entry ? entry.mode : "both"
}
// Caller must establish that id belongs to a current provider. Preserve all
// other records, including hidden providers; reject unreadable/future data.
function changeMode(serialized, id, mode, availableIds) {
    if (!validId(id) || !validMode(mode) || !Array.isArray(availableIds) ||
            !availableIds.includes(id)) return {ok:false}
    const parsed = read(serialized)
    if (!parsed.ok) return {ok:false}
    const entries = parsed.entries.slice()
    const index = entries.findIndex(item => item.id === id)
    if (index >= 0) entries[index] = Object.assign({}, entries[index], {mode:mode})
    else {
        if (entries.length >= 64) return {ok:false}
        entries.push({id:id, mode:mode})
    }
    const value = JSON.stringify(Object.assign({}, parsed.data || {version:1}, {entries:entries}))
    if (value.length > 16384) return {ok:false}
    return {ok:true, value:value}
}
function initial(name) {
    const characters = Array.from(typeof name === "string" ? name.trim() : "")
    return characters.length ? Array.from(characters[0].toUpperCase())[0] : "?"
}
function display(serialized, id, name, imageAvailable) {
    const mode = modeFor(serialized, id)
    return {mode:mode, showName:mode !== "icon", showIcon:mode !== "text",
        iconKind:mode === "text" ? "none" : (imageAvailable === true ? "image" : "initial"),
        initial:initial(name), accessibleName:typeof name === "string" ? name : ""}
}

// Quitar solamente el registro de un proveedor eliminado o un slot reutilizado.
// No tocar datos de otros IDs ni reinterpretar versiones futuras.
function removeMode(serialized,id) {
    if (!validId(id)) return {ok:false}
    const parsed = read(serialized)
    if (!parsed.ok) return {ok:false}
    if (!parsed.entries.some(item => item.id === id)) return {ok:true,value:serialized || ""}
    const value = JSON.stringify(Object.assign({},parsed.data,
        {entries:parsed.entries.filter(item => item.id !== id)}))
    return {ok:true,value:value}
}
