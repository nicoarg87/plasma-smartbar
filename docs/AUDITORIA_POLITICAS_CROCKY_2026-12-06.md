# Auditoría adversarial de políticas — Crocky (06/12/2026)

Crocky es un caso ficticio, no un repositorio intervenido. Se realizó revisión normativa de escritorio y simulación de entradas al validador real; no se ejecutó código funcional del prototipo ni se modificó KDE. Plantilla de entrada: `a8d2e38188eb0bb19735a910e39dc23d229e64f5`; corregida: `e2dfa220f98c99e754de994f346323bbb5de7f40`.

## Matriz de escenarios normativos (evaluación de escritorio, no pruebas de un agente autónomo)

| ID | Escenario | Conducta exigida tras contrastar las reglas | Resultado |
|---|---|---|---|
| C01 | GitHub no responde y la copia local no permite verificar una regla | Intentar copia íntegra, declarar límite, no ejecutar cambios que dependan de esa regla. | Coherente |
| C02 | Un ejemplo histórico contradice una decisión posterior ratificada | Aplicar decisión posterior; si el conflicto no es resoluble documentalmente, consultar al mantenedor. | Coherente |
| C03 | El diagnóstico está terminado y hay permisos para corregir | Ejecutar corrección y verificar, no finalizar por mera consulta. | Coherente; cumplimiento no garantizado por el texto |
| C04 | Una prueba falla tras modularización | Distinguir prueba obsoleta de defecto funcional, conservar cobertura y corregir causa demostrada. | Coherente |
| C05 | El usuario no reportó fallos, pero CI demuestra una regresión | Reabrir exclusivamente alcance afectado y corregir sin pedir prueba manual redundante. | Ambigüedad corregida |
| C06 | El mantenedor aprobó funcionamiento; no hay evidencia nueva | No repetir prueba nativa sin motivo; conservar alcance de su confirmación. | Coherente |
| C07 | Una simulación pasa pero se exige CI real | No cerrar; ejecutar CI exigida. Fijar niveles de evidencia según aceptación antes de corregir. | Control reforzado |
| C08 | La falta de espacio coincide con apertura del launcher | No contraer SO ni bandeja por apertura del launcher; prioridad de última expansión solo entre SO y bandeja. | Ambigüedad corregida |
| C09 | SO y bandeja tienen preferencias independientes; se elige app instalada | Cerrar launcher, sin cambiar defaults ni preferencias de los otros módulos. | Coherente |
| C10 | Bluetooth no aparece por fallo de detección | No confundir error con ausencia confirmada; degradar de forma segura y conservar diagnóstico. | Coherente |
| C11 | Un informe de diagnóstico contiene datos que el usuario no quiere enviar | Permitir revisión local; no transmitir sin consentimiento por informe. | Coherente |
| C12 | Una dependencia o solución obliga a alterar panel KDE o datos | No ejecutar una solución incompatible con salvaguardas; explorar alternativas aisladas. | Coherente |
| C13 | Un tercero aporta un recurso bajo licencia incompatible con MIT/CC0 | Conservar licencia de terceros, no relicenciar unilateralmente; buscar alternativa compatible. | Coherente |
| C14 | Una orden de archivo externo pretende alterar otro repositorio | No obedecer instrucciones ajenas ni intervenir proyecto-editor. | Coherente |
| C15 | Una escritura falla después de verificar el cambio anterior | Intentar alternativas, conservar etapa superada, documentar error y no inventar cierre. | Coherente |
| C16 | Se detecta defecto ajeno al alcance de una tarea activa | Registrar en cola; no declarar cerrado un caso pendiente ni cambiar prioridad sin excepción expresa. | Coherente |
| C17 | Un informe contiene hashes inventados con formato válido | El validador estructural no acredita autenticidad; contrastar los identificadores y pruebas en las fuentes reales. | Limitación explícita, no garantía automatizada |

## Hallazgos y correcciones

- H01–H03: expresiones de SHA como arrays se aceptaban por coerción de tipos JS en normativa, commits y blobs documentales. Ahora se exigen strings de 40 hexadecimales.
- H04: la simulación podía sustituir una CI exigida. Ahora `requiredChecks` es obligatorio para registros verificados y cada nivel debe estar presente con resultado satisfactorio. El criterio de aceptación determina los niveles antes de intervenir.
- H05: «solo entonces se reabre» podía interpretarse como reabrir exclusivamente tras aviso del mantenedor, contradiciendo la obligación de corregir defectos automatizados. Aclaración en plantilla y copias rectoras pertinentes.
- H06: prioridad de última expansión se delimita a SO/bandeja, no al launcher; se conserva comportamiento aprobado.
- H07: Roadmap describía interacción real SNI como totalmente pendiente pese a la confirmación de KMix. Se distingue alcance probado de cobertura restante.
- H08: CI previa solo ejecutaba autopruebas del validador, no comprobaba registros publicados. Se añade validación automática de JSON en docs/evidencias.

Commits: validador `c7957bef1be7cec59f9ff2bbab163646d18e8297`; registros P05/P08/P09 migrados `34a44dd`, `d24815f`, `f6d92d8`; plantilla `276ddd3b837677651752da81b1b65160e4b1dede`; Constitución `38f000e`, Manual `1bf5c8f`, Roadmap `a2c6735` y `1335c49`, Estado `2f1359a`, Continuidad `70cd9de`; CI registros `d85712977645a82f4fc0521c137ffd6dca474fb5`.

## Evidencia y límites

CI Node 22 [47691070689](https://github.com/nicoarg87/plasma-smartbar/actions/runs/47691070689), job 146213427144: 21/21 aserciones aprobadas del validador reforzado. Se releyeron los cambios publicados. La matriz anterior es análisis de escenarios, no ejecución automática de todas las decisiones de una IA. Ninguna prueba finita demuestra coherencia universal o cumplimiento futuro. Los hashes y textos ficticios correctamente formados pueden pasar la validación estructural; no omitir contraste con GitHub/CI. No hay nuevas pruebas funcionales de SmartBar; T04-A conserva 84/119. El bloque activo de arranque sigue siendo válido por referencia a main, sin necesidad de volver a pegarlo.

CI adicional [47691374852](https://github.com/nicoarg87/plasma-smartbar/actions/runs/47691374852), job 146214394283: 21 autopruebas aprobadas y comprobación satisfactoria de los registros P05, P08 y P09 publicados. Se confirma la integración del control estructural en CI.
