"use strict";
// SPDX-License-Identifier: MIT
// Contrato local del informe #26. Solo datos estructurados; sin I/O,
// captura de datos personales, logs brutos, persistencia ni transporte.
const distributions = new Set([
    "cachyos", "arch", "endeavouros", "manjaro", "garuda", "artix",
    "debian", "ubuntu", "kubuntu", "linuxmint", "neon", "fedora",
    "opensuse", "opensuse-tumbleweed", "opensuse-leap", "nixos",
    "alpine", "gentoo", "void", "rocky", "almalinux", "rhel",
    "centos", "steamos", "bazzite", "bluefin", "aurora", "solus"
]);
const modules = new Set(["startup","process","qml","kwin","sni","audio",
    "launcher","search","settings","bluetooth","network","clipboard","applet","catalog","wallpaper"]);
const scopes = new Set(["soledad","malvina","both","shared"]);
const architectures = new Set(["x86_64","x64","aarch64","arm64","armv7l",
    "arm","i386","ia32","riscv64","ppc64le","s390x"]);
const sessionTypes = new Set(["wayland","x11"]);
const signals = new Set(["SIGABRT","SIGSEGV","SIGBUS","SIGILL","SIGFPE",
    "SIGTERM","SIGINT","SIGKILL","SIGHUP","SIGQUIT","SIGPIPE"]);
const kinds = Object.freeze({
    startup_failure: ["startup","error","No pudo completarse la inicialización."],
    qml_load_failed: ["startup","error","No se pudo cargar el componente QML."],
    process_exit_nonzero: ["unexpected_exit","error","Se observó una salida no nula del proceso."],
    process_signal: ["unexpected_exit","error","Se observó la terminación por una señal."],
    service_lost: ["service_loss","warning","Se perdió un servicio requerido por el módulo."],
    dependency_missing: ["dependency","warning","Se confirmó la ausencia de una dependencia."],
    hardware_absent: ["capability","info","Se confirmó que el hardware no está presente; no constituye por sí solo un fallo."],
    detection_failed: ["detection","warning","No se pudo determinar la capacidad solicitada."],
    technical_warning: ["technical_event","warning","Se registró una advertencia técnica."],
    technical_error: ["technical_event","error","Se registró un error técnico."]
});
const own = (obj,key) => {
    if (!obj || typeof obj !== "object") return undefined;
    const field=Object.getOwnPropertyDescriptor(obj,key);
    return field && Object.hasOwn(field,"value") ? field.value : undefined;
};
const known = (v, allowed, fallback=null) =>
    typeof v === "string" && allowed.has(v) ? v : fallback;
// Versiones técnicas estrictas: ningún nombre de host, ruta ni texto libre.
const version = v => typeof v === "string" &&
    /^[0-9]{1,6}(?:\.[0-9]{1,6}){0,3}$/.test(v) ? v : null;
const revision = v => typeof v === "string" &&
    /^[a-f0-9]{40}$/.test(v) ? v : null;
function buildReport(input) {
    const info = own(input,"environment");
    const event = own(input,"event");
    const moduleName = known(own(event,"module"),modules,"unknown");
    const scope = known(own(event,"scope"),scopes,"unknown");
    const requested = own(event,"code");
    const code = typeof requested === "string" && Object.hasOwn(kinds,requested)
        ? requested : "unknown";
    const definition = code === "unknown"
        ? ["unknown","unknown","No hay detalle técnico estructurado disponible."]
        : kinds[code];
    const [kind,severity,description] = definition;
    const exit = own(event,"exitCode");
    const exitCode = code === "process_exit_nonzero" &&
        Number.isInteger(exit) && exit>=1 && exit<=255 ? exit : null;
    const signal = code === "process_signal" ? known(own(event,"signal"),signals) : null;
    // No convertir códigos >=128 en señales: el productor debe acreditarlo.
    // No agrupar incidentes desconocidos como si tuvieran la misma causa.
    const completeDetail = code !== "unknown" &&
        (code !== "process_exit_nonzero" || exitCode !== null) &&
        (code !== "process_signal" || signal !== null);
    const signature = completeDetail && code !== "hardware_absent" && moduleName !== "unknown"
        ? [moduleName,code,kind,exitCode===null?"":String(exitCode),signal||""].join(":")
        : null;
    return {
        schemaVersion:1,
        environment:{
            distribution:known(own(info,"distribution"),distributions),
            plasmaVersion:version(own(info,"plasmaVersion")),
            smartbarVersion:version(own(info,"smartbarVersion")),
            qtVersion:version(own(info,"qtVersion")),
            kwinVersion:version(own(info,"kwinVersion")),
            architecture:known(own(info,"architecture"),architectures),
            sessionType:known(own(info,"sessionType"),sessionTypes),
            revision:revision(own(info,"revision"))
        },
        incident:{scope,module:moduleName,kind,code,severity,exitCode,signal,
            signature,structuredDetailAvailable:completeDetail,description},
        limitations:{
            rawLogsIncluded:false,
            missingValues:"Los valores nulos o desconocidos no fueron acreditados o no se admiten en el informe.",
            localReview:"Los registros técnicos originales permanecen separados para consulta local.",
            delivery:"Informe local revisable; no se ha enviado nada."
        }
    };
}
module.exports={buildReport};
