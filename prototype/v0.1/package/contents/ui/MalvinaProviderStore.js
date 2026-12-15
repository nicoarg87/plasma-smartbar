// SPDX-License-Identifier: MIT
.pragma library
.import "MalvinaSlots.js" as Slots
.import "MalvinaUrlPolicy.js" as UrlPolicy

// Preferencias del anfitrión nativo. No escribir ni acceder a la red aquí.
// El mantenedor restableció etiquetas reconocibles; no se distribuyen logotipos.
function defaults() {
    return {version:1,
        names:["Google","DuckDuckGo","Yahoo","ChatGPT","Gemini","Claude"],
        factoryLabelsRestored:true,
        urls:["https://www.google.com/search?q={query}","https://duckduckgo.com/?q={query}",
              "https://search.yahoo.com/search?p={query}","https://chatgpt.com/",
              "https://gemini.google.com/app","https://claude.ai/new"],
        web:"[]",ai:"[]",compact:false,fullWebOrder:"",fullAiOrder:""}
}
function validNames(value) {
    return Array.isArray(value) && value.length === 6 && value.every(x=>
        typeof x === "string" && x === x.trim() && x.length > 0 && x.length <= 48 &&
        !/[\x00-\x1f\x7f]/.test(x))
}
function validUrls(value) {
    return Array.isArray(value) && value.length === 6 && value.every((x,index)=>
        typeof x === "string" && x === x.trim() && x.length <= 2048 &&
        UrlPolicy.validHttpsUrl(x) && (index >= 3 || x.indexOf("{query}") >= 0))
}
function validExtras(section,raw) {
    if (typeof raw !== "string" || raw.length > 32768) return false
    let list
    try { list = JSON.parse(raw) } catch (error) { return false }
    if (!Array.isArray(list) || list.length > 10) return false
    const clean = Slots.extras(section,raw)
    return clean.length === list.length && clean.every((item,index)=>
        item.id === list[index].id && item.name === list[index].name &&
        item.url === list[index].url && item.enabled === list[index].enabled)
}
function validOrder(raw,section,extras) {
    if (raw === "") return true // legacy order is authoritative until first save
    if (typeof raw !== "string" || raw.length > 512) return false
    const ids=Slots.ids(section,extras), entries=raw.split(",")
    return ids.length === entries.length && new Set(entries).size === ids.length &&
        ids.every(id=>entries.indexOf(id)>=0)
}
function valid(data) {
    return data && data.version === 1 && validNames(data.names) && validUrls(data.urls) &&
        validExtras("web",data.web) && validExtras("ai",data.ai) &&
        typeof data.compact === "boolean" &&
        validOrder(data.fullWebOrder,"web",data.web) && validOrder(data.fullAiOrder,"ai",data.ai)
}
function read(raw) {
    if (raw === "") return {ok:true,data:defaults()}
    if (typeof raw !== "string" || raw.length > 131072) return {ok:false,data:defaults()}
    let data
    try { data=JSON.parse(raw) } catch (error) { return {ok:false,data:defaults()} }
    if (!valid(data)) return {ok:false,data:defaults()}
    // Proyección no destructiva: solo el par exacto de etiqueta genérica y
    // URL de fábrica de la versión anterior. Los personalizados se conservan.
    // El marcador se guarda recién en la siguiente escritura explícita.
    if (data.factoryLabelsRestored !== true) {
        const previous = ["Buscador web 3","Buscador web 1","Buscador web 2",
                          "Asistente IA 1","Asistente IA 3","Asistente IA 2"]
        const factory = defaults()
        data = Object.assign({},data,{factoryLabelsRestored:true,
            names:data.names.map((name,index)=>
                name === previous[index] && data.urls[index] === factory.urls[index]
                    ? factory.names[index] : name)})
    }
    return {ok:true,data:data}
}
function write(raw,patch) {
    const old=read(raw)
    if (!old.ok || !patch || typeof patch !== "object") return {ok:false}
    const next=Object.assign({},old.data,patch)
    if (!valid(next)) return {ok:false}
    const value=JSON.stringify(next)
    return value.length <= 131072 ? {ok:true,value:value} : {ok:false}
}
