"use strict";
// SPDX-License-Identifier: MIT
// Adaptador local: solo recibe observaciones acotadas del supervisor.
const {buildReport}=require("./diagnostico_informe.cjs");
function reportFromSupervisor(reason,scope,observed,environment={architecture:process.arch}) {
    const knownScope=["soledad","malvina","shared"].includes(scope)?scope:"unknown";
    const status=typeof observed==="string" && /^(0|[1-9][0-9]{0,2})$/.test(observed)
        && Number(observed)<=255 ? Number(observed):null;
    let event;
    switch(reason) {
        case "normal_exit":
        case "interrupted":
        case "terminated":
            return null;
        case "startup_failure":
            event={scope:"shared",module:"startup",code:"startup_failure"};
            break;
        case "unexpected_exit":
            event={scope:knownScope,module:"process",code:knownScope!=="unknown" && status>0 && status<128?"process_exit_nonzero":"unknown",exitCode:status};
            break;
        case "ambiguous_exit":
        case "wait_unknown":
        case "unknown":
            event={scope:knownScope,module:"process",code:"unknown"};
            break;
        default:
            return null;
    }
    const report=buildReport({event,environment});
    // El valor observado por Bash no es necesariamente un código de salida ni una señal.
    report.supervisorObservation={reason,waitStatus:status};
    return report;
}
if(require.main===module) {
    const args=process.argv.slice(2);
    if(args.length!==3) process.exitCode=2;
    else {
        const {collectMetadata}=require("./diagnostico_metadatos.cjs");
        const report=reportFromSupervisor(...args,collectMetadata());
        if(report) console.log(JSON.stringify(report,null,2));
    }
}
module.exports={reportFromSupervisor};
