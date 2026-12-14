# Hito 02 — Preparación del paquete e instalación experimental permanente

**T49 — autoinicio habilitado, 14/12/2026:** mantenedor aporta salida de dos ejecuciones satisfactorias de enable-autostart y posterior run con puente precompilado, Soledad PID 397105 y Malvina PID 397106; supervisor informa panel KDE sin modificaciones y sesión privada registrada. Se confirma habilitación local y nuevo arranque manual, no ejecución automática al ingresar a KDE. No se solicita repetir comandos ni reiniciar por rutina. Pendiente único para cierre del hito 02: confirmar arranque automático en próximo ingreso normal. Conservar alcance experimental, datos y panel; T52 diferida. Plantilla `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

**T49-R01 — confirmación nativa, 14/12/2026:** el mantenedor confirma que aplicó los comandos de actualización/construcción/instalación corregidos y SmartBar arrancó. Cierre del defecto de arranque por imports ausentes en el alcance comunicado; revisión prevista `963f01914632441ac2ed3e59b0a2f8a3e5de2c5b`, sin nueva salida de identidad ni auditoría visual integral. No repetir arranque manual ni mediciones. Siguiente: habilitar autoinicio reversible tras detener sesión instalada, comprobar siguiente ingreso normal a KDE; no reiniciar KDE ni eliminar recursos o revisión anterior. Hito 02 aún abierto para autoinicio. Plantilla `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.
Fecha de apertura: 12/12/2026. Autoridad funcional: nicoarg87. Estado: **cerrado el 14/12/2026 en alcance experimental personal**. Continúa el [primer hito alfa](HITO_ESTABILIZACION_ALFA_2026-12-06.md) y la [auditoría de preinstalación](AUDITORIA_PREINSTALACION_2026-12-12.md). Base experimental verificada en auditoría: 3ea15a1ae64a7640e288714e523798bf13c990d5. Plantilla rectora main: c58cc896c7ab8898f33f79f3a4bf20e053494e6e.

**Cierre T49 / Hito 02 — 14/12/2026:** el mantenedor confirma «reinicie e inicio smartbar» después de habilitar autoinicio. Arranque automático tras reinicio confirmado por el mantenedor en CachyOS, además de arranque manual previo de ambas islas desde ejecutable instalado. Corte previsto `963f01914632441ac2ed3e59b0a2f8a3e5de2c5b`, CI exacta Node 148/148 run 49219328917 job 151417068498 y paquete/imports/instalación/retirada aisladas run 49219328870 job 151417068227 success, logs releídos. T49 y Hito 02 resueltos en alcance piloto personal reversible; rollback/retirada probados en entorno aislado, no ejecutados sobre preferencias reales; no se acredita hash nuevo, compatibilidad general ni energía. Sin cambios funcionales ni reinstalación. Próxima etapa según prioridad rectora: ampliación de compatibilidad, T47 matriz de Qt/Plasma y pruebas por alcance; T52 queda elegible para programación posterior según orden vigente y diseño detallado pendiente. T39/T40, T50 y #26 conservan pendientes. Plantilla `c58cc896c7ab8898f33f79f3a4bf20e053494e6e`.

## Decisiones del mantenedor
- El mantenedor expresa satisfacción con la visión estética y funcional alcanzada, y solicita reconocer esta transición como segundo hito. Abrir ahora el hito de preparación; cerrar únicamente al satisfacer sus criterios, no por anticipado.
- La visión funcional completa orienta el diseño y evita reescrituras posteriores; distinguir anticipar contratos y requisitos de implementar simultáneamente todos los módulos. Consolidar por subsistema sin perder la proyección aprobada. No sacrificar estética, GIF, animaciones o funcionalidad al optimizar.
- Priorizar eficiencia de Malvina para equipos modestos, especialmente memoria del árbol QML residente. Los valores medidos incluyen el estado de los efectos que realmente estuvieran activos en esa sesión, pero no aíslan el coste de GIF ni prueban el comportamiento en otro hardware.
- Próxima ampliación funcional solicitada: accesos a correo web en Malvina, en el lugar del botón «Aplicaciones (maqueta)» de la navegación por Tab. Especificación y criterios en Manual/Plan T52; diferida hasta consolidar integridad y piloto (hito ya cerrado; respetar orden vigente).
- La independencia del ciclo de vida de SmartBar respecto del panel no implica sustituir Plasma, KWin ni el escritorio. Los efectos y ajustes existentes deben seguir disponibles. No apagar, eliminar ni modificar el panel KDE para este piloto; una futura prueba de convivencia visual con panel oculto requeriría alcance y autorización separados. No iniciar desarrollo de un entorno gráfico completo ni efectos tipo Compiz por esta conversación exploratoria.

## Criterios de salida
1. Resolver AC04/T15 (contrato de preferencias) y verificar el puente completo incluyendo AC05, sin destruir preferencias históricas; resolver riesgos de integridad relevantes.
2. T48: paquete experimental reproducible, artefacto versionado, manifiesto y licencias, dependencias declaradas, sin compilar en cada inicio, sin incluir datos privados del mantenedor.
3. T49: instalación/desinstalación local de usuario, autoinicio reversible, instancia única, actualización explícita y retorno a revisión anterior; ensayos aislados de fallos/rollback, panel KDE intacto, sin privilegios ni descargas automáticas.
4. Instalación real y arranque en sesión del mantenedor con evidencia mínima indispensable, sin rondas manuales redundantes. No confundir paquete generado con paquete instalado ni instalación personal con distribución estable.
5. Publicar evidencia y cierre según P08. Mantener T39/T40 abiertos en alcance no acreditado (energía, escenarios controlados y equipos modestos); no repetir idle por rutina. No declarar beta/estable ni fusionar prototipo a main por el hito. T50 conserva auditoría integral.

## Historial de avances
Las etapas y pendientes que siguen describen su estado en el momento de cada actuación, no el estado actual.

### Avance 13/12/2026
T15 escritura tipada y atómica resuelta en alcance aislado: 110 claves, validación previa al lock, transacción real de disco, preservación de datos históricos y compilación completa del puente. Node 146/146 en `b10a54e`; Qt 20/20 en `31371b1`, único delta posterior test Node. [Evidencia detallada](PLAN_SANEAMIENTO.md). No acredita guardado Wayland integral ni instalación. Siguiente T48.

T48 completada en alcance de build/paquete verificables, [detalle](PAQUETE_EXPERIMENTAL_T48.md): CI paquete Ubuntu x86_64 y Node 147/147 en `9afec7a`. T49 activa, instalación reversible y prueba nativa aún pendientes. No incorporar archivos privados al paquete ni eliminar recursos personales. El hito 02 permanece abierto.

## Avance 14/12/2026
T49 gestor de instalación/rollback/autoinicio/retirada implementado y verificado en alcance aislado, Node 148/148 y CI paquete real por SHA `f4ce623237a38a1673646f16218c607e9c229c1b`. [Procedimiento y evidencia](INSTALACION_EXPERIMENTAL_T49.md). Piloto CachyOS y arranque nativo pendientes; no activar autoinicio todavía. El hito sigue abierto; conservar recursos personales y panel KDE.

## Incidencia T49-R01 (14/12/2026)
Primer build e instalación CachyOS satisfactorios, carga QML fallida por módulos de temas omitidos. Corrección de empaquetado y validación de imports locales en `963f01914632441ac2ed3e59b0a2f8a3e5de2c5b`, Node 148/148 y CI paquete real aprobadas. Reintento nativo pendiente; autoinicio desactivado. Ver [procedimiento](INSTALACION_EXPERIMENTAL_T49.md). El hito permanece abierto.

## Evidencia de entrada
CPU conjunta idle 31,045→15,183% de un núcleo lógico (comparación descriptiva, no causal); PSS 268,016 MiB; Malvina 0,032% CPU y 113,85 MiB PSS. Energía no disponible. CI Node 146/146 y Qt aislada 19/19 del corte 3ea15a1; equivalencia gráfica anterior 214/214 en Qt software. No acredita instalación, compatibilidad integral ni consumo eléctrico.
