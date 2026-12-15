// SPDX-License-Identifier: MIT
.pragma library
.import "MalvinaPresentation.js" as Presentation
.import "MalvinaSlots.js" as Slots

// El registro extendido no modifica el orden/consentimiento Web/IA histórico.
// Conserva texto opaco de versiones futuras; no se escribe desde esta política.
function validMail(serialized) {
    if (typeof serialized !== "string" || serialized.length > 32768) return false
    let list
    try { list = JSON.parse(serialized) } catch (error) { return false }
    if (!Array.isArray(list) || list.length > 10) return false
    const clean = Slots.extras("mail",serialized)
    if (clean.length !== list.length) return false
    return clean.every((item,index) =>
        item.id === list[index].id && item.name === list[index].name &&
        item.url === list[index].url && item.enabled === list[index].enabled)
}
function read(raw) {
    const fallback = {ok:false,presentation:"",mail:"[]"}
    if (raw === "") return {ok:true,presentation:"",mail:"[]",data:{version:1}}
    if (typeof raw !== "string" || raw.length > 65536) return fallback
    let data
    try { data = JSON.parse(raw) } catch (error) { return fallback }
    if (!data || data.version !== 1 ||
        typeof data.presentation !== "string" || !Presentation.read(data.presentation).ok ||
        !validMail(data.mail)) return fallback
    return {ok:true,presentation:data.presentation,mail:data.mail,data:data}
}
function write(raw,presentation,mail) {
    const old = read(raw)
    if (!old.ok || typeof presentation !== "string" ||
        !Presentation.read(presentation).ok || !validMail(mail)) return {ok:false}
    const value = JSON.stringify(Object.assign({},old.data,{presentation:presentation,mail:mail}))
    if (value.length > 65536) return {ok:false}
    return {ok:true,value:value}
}
