.pragma library

// Preferencia del fundido del wallpaper simulado. Independiente de los temas.
var limits = {seconds:60, minutes:1}
var factors = {seconds:1000, minutes:60000}

function valid(amount, unit) {
    return Object.prototype.hasOwnProperty.call(limits, unit) &&
           typeof amount === "number" && isFinite(amount) &&
           Math.floor(amount) === amount &&
           amount >= 1 && amount <= limits[unit]
}

function normalizeUnit(unit) {
    return Object.prototype.hasOwnProperty.call(limits, unit) ? unit : "seconds"
}

function normalizeAmount(amount, unit) {
    const chosen = normalizeUnit(unit)
    const number = Number(amount)
    // Legacy hours are displayed as 60 seconds; never rewrite stored data on read.
    if (unit === "hours" && Number.isInteger(number) && number >= 1) return 60
    if (Number.isInteger(number) && number >= 1) return Math.min(limits[chosen], number)
    return chosen === "seconds" ? 3 : 1
}

function durationMs(amount, unit) {
    const chosen = normalizeUnit(unit)
    return normalizeAmount(amount, unit) * factors[chosen]
}
