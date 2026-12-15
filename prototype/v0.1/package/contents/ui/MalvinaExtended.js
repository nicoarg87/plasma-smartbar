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
// Suggested webmail destinations only; disabled until explicitly enabled.
function suggestedMail() {
    return JSON.stringify([
        {id:"mail-1",name:"Gmail",url:"https://mail.google.com/",enabled:false},
        {id:"mail-2",name:"Yahoo Mail",url:"https://mail.yahoo.com/",enabled:false},
        {id:"mail-3",name:"Proton Mail",url:"https://mail.proton.me/",enabled:false}
    ])
}
function read(raw) {
    const fallback = {ok:false,presentation:"",mail:"[]"}
    if (raw === "") return {ok:true,presentation:"",mail:suggestedMail(),data:{version:1}}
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

// Añadir una sugerencia sin reemplazar datos ni IDs existentes. Si ya
// existe la URL, seleccionar la identidad guardada, sin tocar sus permisos.
function addSuggestedMail(raw, suggestedId) {
    if (!validMail(raw)) return {ok:false,reason:"Lista Mail ilegible"}
    const suggestion=Slots.extras("mail",suggestedMail()).find(x=>x.id===suggestedId)
    if (!suggestion) return {ok:false,reason:"Servicio desconocido"}
    const found=Slots.extras("mail",raw).find(x=>x.url.replace(/\/$/,"")===suggestion.url.replace(/\/$/,""))
    if (found) return {ok:true,value:raw,id:found.id,added:false}
    const result=Slots.add("mail",raw,suggestion.name,suggestion.url,"")
    if (result.ok) result.added=true
    return result
}
