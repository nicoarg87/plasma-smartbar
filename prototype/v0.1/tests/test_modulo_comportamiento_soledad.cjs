// Regresión estructural de la extracción de la página Comportamiento.
// Ejecutar desde cualquier carpeta: node prototype/v0.1/tests/test_modulo_comportamiento_soledad.cjs
const fs = require("node:fs");
const path = require("node:path");
const assert = require("node:assert/strict");
const ui = path.resolve(__dirname, "../package/contents/ui");
const main = fs.readFileSync(path.join(ui, "SoledadSettings.qml"), "utf8");
const view = fs.readFileSync(path.join(ui, "SoledadBehaviorPage.qml"), "utf8");
const required = [
  "required property var settingsTarget",
  "required property var switchColorDialog",
  "readonly property var settings: settingsTarget",
  "page.availableWidth",
  "settings.soLeftClickOpensLauncher",
  "settings.launcherIconsWithNames",
  "settings.launcherCategoryLayout",
  "settings.launcherSwitchShape",
  "settings.launcherSwitchColorOverride",
  "settings.launcherMaxSlots",
  "settings.autoCollapseSO",
  "settings.autoCollapseTray",
  "settings.launcherListMotion",
  "settings.launcherCarouselMotion",
  "settings.trayIconMotion",
  "settings.showSharedLayout()",
  "settings.showSoledadShape()",
  "switchColorDialog.open()"
];
for (const term of required) assert.ok(view.includes(term), "Falta contrato de página: " + term);
assert.match(main, /SoledadBehaviorPage\s*\{\s*settingsTarget:\s*settings\s*switchColorDialog:\s*launcherSwitchColorDialog\s*\}/);
assert.ok(main.includes("function applyChanges()"), "Aplicar sigue en el centro");
assert.ok(main.includes("function discardPendingEdits()"), "Cancelar sigue en el centro");
assert.ok(!view.includes("function applyChanges()") && !view.includes("QtCore.Settings"), "La vista no persiste datos");
assert.ok(!view.includes("collapseScroll.availableWidth"), "Scroll local renombrado");
assert.match(view, /QQC2\.ScrollView\s*\{\s*id:\s*page\b/,
  "la página debe conservar un único id raíz page");
assert.equal((view.match(/^\s*id:\s*\w+/gm) || []).length, 1,
  "no duplicar id en el mismo ScrollView: impide cargar QML");
assert.ok(!view.includes("id: collapseScroll"),
  "el id anterior de la extracción debe estar eliminado");
assert.equal((view.match(/QQC2.Button \{/g) || []).length, 6);
assert.ok(view.includes("Configurar atajos de Plasma SmartBar Islands…") && view.includes("globalShortcutBackend.openSettings()"), "Nuevo botón de atajos autorizado, sin persistencia duplicada");
assert.equal((view.match(/QQC2.CheckBox \{/g) || []).length, 6);
assert.equal((view.match(/QQC2.ComboBox \{/g) || []).length, 4);
console.log("OK: módulo de comportamiento Soledad, controles originales y tres preferencias de ampliación.");
