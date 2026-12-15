.pragma library

// Enter necesita confirmar la ficha si navega por proveedores, antes de
// ejecutar en el mismo gesto. Espacio confirma sin ejecutar.
function enterAction(navigationSection) {
    return navigationSection === 1 || navigationSection === 2 || navigationSection === 3
        ? "confirm" : "search"
}

// Tab recorre la pista visible directamente, incluso si una categoría
// todavía no tiene opciones habilitadas. No altera el orden guardado.
function nextSection(order, active, backwards) {
    const at=order.indexOf(active)
    return order[(Math.max(0,at)+(backwards?-1:1)+order.length)%order.length]
}
function nextCandidate(enabled,index,delta,columns) {
    if (!enabled.length) return -1
    const at=enabled.indexOf(index)
    if (at<0) return enabled[0]
    if (Math.abs(delta)===1)
        return enabled[(at+delta+enabled.length)%enabled.length]
    // Arriba/abajo mantienen columna; omitir filas deshabilitadas.
    const direction=delta>0?1:-1
    for(let i=index+direction*columns;i>=0 && i<=enabled[enabled.length-1];i+=direction*columns)
        if(enabled.indexOf(i)>=0) return i
    return index
}
