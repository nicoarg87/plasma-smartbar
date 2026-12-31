# T46 — Inventario de licencias y distribución experimental

**31/12/2026 — inventario de distribución directa verificado; no conformidad REUSE integral ni cierre global de beta.** Política main `71070525519803c0f92c50eb62d683ad3e84daec`. Producto de referencia EB29 `65df3e9bd8584b0c3590dcae571231033222f52b`; automatización de ensayo `bfdd2fbc6d46236fc6852ca366d5eedecc60a7ca`; corrección del auditor `4530f6fc29c5591614e3ba6ef75f478f32756855` (sin cambios del runtime). No distribución de beta.

## Recursos propios y atribución

- Código y demás materiales originales no gráficos: identificador SPDX **MIT**, atribución de `LICENSE`: Copyright (c) 2026 nicoarg87. Metadatos Plasma MIT.
- Recursos gráficos originales del mantenedor generados por IA, dedicación **CC0-1.0** en la medida de los derechos que pueda conceder; no extiende derechos a terceros. Origen y autorización en [política gráfica](LICENCIAS_RECURSOS_GRAFICOS.md). Se conserva cada archivo exacto, no se regenera ni se relicencia.
- [Inventario de cinco archivos gráficos, bytes, blob Git, SHA-256 y SPDX](evidencias/T46-2026-12-31-graficos.json). Todos comprobados realmente en [paquete 52895175688](https://github.com/nicoarg87/plasma-smartbar/actions/runs/52895175688), job 163756494393, y árbol experimental. No se incluye Golden Dog, recursos privados ni so-night.gif (no está versionado en el corte). 
- La selección de archivo distribuible es explícita en `prototype/v0.1/empaquetar_experimental.sh`; se distribuyen código original, puente ELF enlazado dinámicamente, los cinco gráficos verificados y documentos de licencia. No se incluyen bibliotecas del sistema en el builder inspeccionado. `BUILD_INFO.json` registra SONAME de enlace real y toolchain; `SHA256SUMS` verifica integridad del payload. Arch declara MIT y CC0-1.0; Debian incluye LICENSE y licencia gráfica en copyright del paquete. Recursos de terceros de iconos de aplicación/Plasma se resuelven en el entorno, no se asignan a CC0. 

## Dependencias directas reales, inventario reproducible

El auditor `prototype/v0.1/distribucion/inventario_licencias.py` se ejecuta tras instalar en contenedores CI privados, sin red propia, sin permisos de escritorio y como usuario no privilegiado. No se instala en el producto. Lee versiones y relaciones del gestor nativo real, metadatos de licencia de Arch y archivos copyright Debian (ruta, hash y etiquetas declaradas, sin inferir expresiones SPDX a partir de texto libre). Rechaza dependencias alternativas no resueltas en vez de adivinar. Los JSON íntegros se conservan aquí por SHA de corte; CI sube además artefactos por distribución.

| Entorno | Inventario directo | Evidencia |
|---|---:|---|
| Arch x86_64 | 17 metadatos de licencia y versiones, 0 sin metadato; dos rutas de aviso no regulares a resolver | [JSON inicial](evidencias/T46-2026-12-31-arch-inicial.json), [CI 52896258812](https://github.com/nicoarg87/plasma-smartbar/actions/runs/52896258812), job 163760034354, artefacto 18301636364 |
| Debian 13 amd64 | 33 versiones y 33 notices presentes; el detector identificó 30 DEP-5 y 3 con otro formato, preservados sin falsa normalización | [JSON inicial](evidencias/T46-2026-12-31-debian-inicial.json), mismo run, job 163760033967, artefacto 18301522720 |

Ambos trabajos nativos completos success; [Node 52896258775](https://github.com/nicoarg87/plasma-smartbar/actions/runs/52896258775) 179/179 y [KWin virtual 52896258781](https://github.com/nicoarg87/plasma-smartbar/actions/runs/52896258781) pareja y aislamiento correctos. No se atribuye a SmartBar una licencia de dependencia de terceros. Los metadatos Arch son las expresiones del empaquetador, no una selección jurídica de licencia; las etiquetas Debian son declarativas y no se convierten automáticamente a SPDX. El grafo transitivo es un alcance separado (T28). No se acredita REUSE lint integral ni se certifica conformidad legal universal.

## Antecedente: corrección del auditor

En el informe Arch inicial, `/usr/share/licenses/qt6-declarative` y `/usr/share/licenses/qt6-wayland` quedaron con status missing porque no eran archivos regulares según is_file(). No se sabe por ese informe si son enlaces o ausencias reales. Se añadió lectura de referencias de directorio y verificación de sus archivos reales, acotada a /usr/share/licenses, con fixture de enlace válido/roto y ruta externa. No se debilita el criterio: ausencia real de referencia se informa y falla la auditoría. [CI de corrección 52896817752](https://github.com/nicoarg87/plasma-smartbar/actions/runs/52896817752) estuvo en curso en el primer registro; resultado final a continuación.

## Resultado final por revisión 4530f6fc29c5591614e3ba6ef75f478f32756855

[Distribución nativa 52896817752](https://github.com/nicoarg87/plasma-smartbar/actions/runs/52896817752) terminal success, dos trabajos completos. Arch job 163761847359: 17 dependencias directas, dos referencias a `/usr/share/licenses/qt6-base` con 38 archivos cada una, todas presentes (referencias al mismo conjunto, no 76 archivos únicos), ningún metadato/aviso referenciado faltante; [JSON final Arch](evidencias/T46-2026-12-31-arch-final.json), artefacto 18302595041. Debian job 163761847078: 33 dependencias directas y 33 notices presentes, 30 DEP-5, 3 no DEP-5; [JSON final Debian](evidencias/T46-2026-12-31-debian-final.json), artefacto 18301678894. Las 33 filas de dependencia coinciden exactamente con el ensayo inicial; no se normalizan licencias de terceros. Node 179/179, KWin virtual y aislamiento aprobados en la misma revisión. Se conserva el JSON inicial como antecedente del defecto del auditor, no resultado vigente.

Pendiente de auditoría integral T50: cotejo de licencias/atribuciones a nivel de archivo y compatibilidad de publicación con las demás puertas; este inventario no equivale a ejecutar REUSE lint ni a una certificación jurídica. No se redistribuyen dependencias de terceros por medio de esta nueva herramienta. No se pide intervención del mantenedor.
