"use strict";
// Defaults y captura histórica de Día al 90%; aplicación vigente de Playa al 60%.
const fs=require("node:fs");
const path=require("node:path");
const assert=require("node:assert/strict");
const root=path.resolve(__dirname,"..");
const read=p=>fs.readFileSync(path.join(root,p),"utf8");
const ui=read("package/contents/ui/SoledadSettings.qml");
const bar=read("package/contents/ui/SmartBarContent.qml");
const preview=read("preview_redimensionable.qml");
const config=read("package/contents/config/main.xml");
const archive=read("scripts/archivar_dia_local.cjs");
const sh=read("guardar_dia_actual.sh");
const fields=["soledadOpacity","malvinaOpacity","launcherOpacity",
              "malvinaOptionsOpacity","trayButtonOpacity",
              "gripButtonOpacity","backgroundOpacity"];
const srcFields=["demoSoledadOpacity","demoMalvinaOpacity","demoLauncherOpacity",
                 "demoMalvinaOptionsOpacity","demoTrayButtonOpacity",
                 "demoGripButtonOpacity","demoBackgroundOpacity"];
for(const field of fields){
    assert(preview.includes("demo"+field[0].toUpperCase()+field.slice(1)+" = 0.9"),"Captura histórica Día: "+field);
    assert(ui.includes("property real "+field+": 0.9"),"Editor no inicia 90% "+field);
    assert(bar.includes("property real "+field+": 0.9"),"Componente no inicia 90% "+field);
    assert(config.includes('name="'+field+'" type="Double"><default>0.9</default>'),
           "KConfig no inicia 90% "+field);
}
for(const field of srcFields)
    assert(preview.includes("property real "+field+": 0.9"),
           "Visor no inicia 90% "+field);
assert(ui.includes("function setUniformThemeOpacity()"));
const uniform=ui.match(/function setUniformThemeOpacity\(\)\s*\{([^}]+)\}/);
assert(uniform,"Falta regla de opacidad Playa");
for(const field of fields)
    assert(uniform[1].includes(field+" = 0.6"),"Playa debe aplicar 60% a "+field);
assert(ui.includes("if (isPlayaThemeSlot(slot)) setUniformThemeOpacity()"),"No imponer opacidad a temas personales");
assert(ui.includes("if (selectedThemePackId !== ThemePack.DEFAULT_ID) return false"));
for(const member of ["day","sunset","night"])
    assert(ui.includes('slot === resolvePackPreset("'+member+'")'));
assert(bar.includes("function snapshotFromLiveAppearance()"));
assert(preview.includes("function captureDayFromSavedAppearance()"));
assert(preview.includes('simulatedWallpaperTheme !== "day"'),"No guardar una Noche como Día");
assert(preview.includes('dayCapturedAppearanceBefore90V1'),"Falta respaldo anterior");
assert(preview.includes('dayCapturedLibraryBeforeV1'),"Falta respaldo biblioteca");
assert(!preview.includes('items.push({name: "Día · respaldo "'),
       "La recaptura de Día no debe recrear respaldos visibles");
assert(preview.includes('items[oldIndex] = {name: "Día", jsonData: snapshot}'),
       "Actualizar solo la entrada principal Día, sin duplicados");
assert(preview.includes('dayCapturedLibraryBeforeV1'),
       "Conservar respaldo completo fuera del selector");
assert(preview.includes('localPreviewSettings.setValue("themeLibraryJson"'));
assert(preview.includes('if (captureDayOnce)'));
assert(preview.includes('themeScheduleRuntimeEnabled: previewWindow.appearanceRestored && !previewWindow.captureDayOnce'));
assert(archive.includes("fs.mkdtempSync"),"La copia no debe sobrescribir otra");
assert(archive.includes("fs.copyFileSync"),"Copia el GIF si existe");
assert(sh.includes("scripts/marcar_guardado_dia.qml"));
assert(!ui.includes('text: "Guardar cambios actuales en Día"'));
assert(!ui.includes("function saveCurrentDayTheme("));
assert(!archive.includes("https://api.github.com"));
console.log("OK: defaults y captura histórica 90%, Playa 60%, respaldo local y preferencias personales.");
