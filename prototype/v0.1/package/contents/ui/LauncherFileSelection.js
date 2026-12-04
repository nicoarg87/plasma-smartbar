// SPDX-License-Identifier: MIT
.pragma library
function toggle(rows, url, isDir, additive) {
    const key = String(url)
    const entry = {url: key, isDir: !!isDir}
    if (!additive) return [entry]
    const i = rows.findIndex(row => row.url === key)
    return i < 0 ? rows.concat([entry]) : rows.filter(row => row.url !== key)
}
function visit(history, index, url) {
    const key = String(url)
    if (history[index] === key) return {history, index}
    const next = history.slice(0, index + 1).concat([key])
    return {history: next, index: next.length - 1}
}
function urls(rows) { return rows.map(row => row.url) }
