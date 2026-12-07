# Implementación de mejoras de Build Push Action

Esta copia de `docker/build-push-action` conserva la función del proyecto: convertir entradas de GitHub Actions en una invocación de Docker Buildx, construir imágenes y, cuando el usuario lo configura, enviarlas a un registro. No es una aplicación web ni un sistema de inteligencia artificial por sí mismo.

## Alcance implementado

| ID | Mejora | Archivos principales | Comprobación |
| --- | --- | --- | --- |
| M01 | Error de compatibilidad de `call` con instrucciones para recuperarse | `src/context.ts` | Dos pruebas de versiones incompatibles |
| M02 | Regresión en el límite de Buildx 0.15.0 y compatibilidad sin `call` | `__tests__/context.test.ts` | Cinco casos nuevos |
| M03 | Pipeline reproducible que prueba y utiliza esta misma acción | `.github/workflows/idsm41-ci.yml` | Lint, tipos, pruebas, bundle, Dockerfile y ejecución de contenedor |
| M04 | Revisor asistido por Gemini con salida validada | `scripts/ai-review.mjs` | Pruebas con respuestas controladas y errores del proveedor |
| M05 | Trazabilidad y mantenimiento documentado | Este documento y `MANTENIMIENTO_IDSM41.md` | SHA de origen, rama, resultados y artefactos |
| M06 | Aislamiento de las pruebas frente al SHA real de GitHub Actions | `__tests__/setup.unit.ts` | Reproducción de nueve fallos con GITHUB_SHA y posterior aprobación |

El origen de la copia es el commit `701ce7f32c417b7cd6138a18eb2da89f834fa296`. La rama de trabajo es `mejoras/automatizacion-ia`. Las sugerencias del informe de análisis son propuestas: esta implementación no afirma que se hayan realizado todas. Se eligió un cambio acotado de diagnóstico y una infraestructura verificable para ampliarlo.

## Cambio funcional y compatibilidad

Antes, Buildx anterior a 0.15.0 con `call` producía: `Buildx >= 0.15.0 is required to use the call flag.` Ahora informa además que se puede actualizar Buildx mediante `docker/setup-buildx-action` o retirar la entrada `call`. El umbral de compatibilidad ya existía; no se creó una restricción nueva.

Las versiones 0.14.0 y 0.14.1 deben fallar con el mensaje nuevo. Las versiones 0.15.0 y 0.29.0 deben conservar `--call check`. La versión 0.14.1 sin `call` debe seguir funcionando. Esta última comprobación evita imponer la versión mínima a usuarios que no necesitan la función.

## Instalación y validación local

Requisitos: Git, Node.js 24 y Corepack. Docker con Buildx se necesita para la prueba de imagen; las pruebas unitarias usan los dobles del proyecto original.

```sh
git clone https://github.com/Martinez2319/build-push-action.git
cd build-push-action
git checkout configuracion/gemini
corepack enable
yarn install --immutable
yarn lint
yarn exec tsc --noEmit
yarn test
yarn build
```

El bundle `dist/index.cjs` y su mapa se regeneran porque GitHub ejecuta la distribución de la acción, no directamente `src/context.ts`. Subir solamente el TypeScript dejaría a los consumidores ejecutando el comportamiento anterior.

## Pipeline de integración y prueba de imagen

El workflow `IDSM41 - Validacion e imagen real` se activa en la rama de mejoras, en pull requests y manualmente. Primero instala con el lockfile, verifica formato, tipos y regresiones. Después recompila y exige que `dist/` coincida con lo confirmado en Git. Por último prepara Buildx y usa `uses: ./` para comprobar el Dockerfile y construir la imagen de demostración.

`examples/demo/Dockerfile` toma BusyBox, copia un mensaje y lo imprime al ejecutarse. La prueba verifica la salida exacta. Esta imagen pequeña permite demostrar el funcionamiento de la acción; no representa un despliegue de una aplicación de negocio ni modifica el repositorio original de Docker.

El artefacto `idsm41-evidence-<run_id>` conserva resultados JSON de las pruebas, versión de Buildx, identificador y digest disponibles, inspección de la imagen y salida del contenedor. Su retención es de 30 días. El enlace permanente del run y el SHA permiten identificar lo ejecutado incluso después de la expiración del archivo.

No se publica automáticamente en Docker Hub ni GHCR. La acción original conserva esa capacidad mediante `push: true`, `tags` y autenticación del registro. Publicar requiere configurar el destino y sus credenciales; la prueba de esta copia construye y ejecuta una imagen sin solicitar esos datos.

## Revisión con inteligencia artificial

La entrega inicial dejó Gemini preparado sin conexión por decisión del usuario. El 7 de diciembre de 2026 se configuraron el secreto y el modelo, y se comprobó una llamada real con un fragmento de código. El resultado y sus límites se documentan en [CONEXION_GEMINI.md](CONEXION_GEMINI.md). Las pruebas unitarias del módulo siguen utilizando un proveedor simulado.

Para revisar un pull request (los pasos 1 y 2 ya están completados en esta copia):

1. Agregar el secreto de Actions `GEMINI_API_KEY` en esta copia.
2. Agregar la variable de Actions `GEMINI_MODEL` con un identificador de modelo disponible y compatible con `generateContent` y salida JSON estructurada.
3. Ejecutar `IDSM41 - Revision con Gemini` desde una versión revisada del workflow e indicar el número de un pull request de esta copia.
4. Descargar `ai-review-<run_id>` y leer `ai-review.json`.
5. Comprobar cada hallazgo, corregir únicamente lo aceptado y volver a ejecutar CI.

El workflow ejecuta el script de la versión seleccionada, nunca hace checkout de la rama del PR. Obtiene el diff como datos mediante la API. Excluye bundles, lockfiles y archivos fuera de las rutas de código, pruebas, scripts, documentación y workflows; registra los archivos excluidos. Rechaza parches ausentes, más de 100 archivos y entradas mayores de 60000 caracteres en lugar de aparentar cobertura completa.

La API recibe el diff de este repositorio público y devuelve un objeto JSON. La clave viaja en una cabecera y no aparece en la URL. El validador exige resumen, lista de hallazgos, severidad permitida y archivos realmente revisados; limita longitudes y cantidad de hallazgos. Respuestas truncadas, mal formadas o fallos HTTP no se aceptan como revisión. No se ejecuta código generado, no se aplican parches y no se aprueba ni fusiona automáticamente un PR.

## Evidencia e interpretación

La secuencia local registrada fue: 42 pruebas originales aprobadas; 47 pruebas tras agregar los cinco casos, con dos fallos esperados en el mensaje anterior; después del cambio y del revisor, 68 pruebas aprobadas. El fallo intermedio distingue el comportamiento anterior del corregido. Las pruebas unitarias de Gemini usan datos controlados; la conexión real se comprobó por separado con el workflow de conexión.

Los resultados de GitHub Actions deben consultarse en el run asociado al commit de implementación. Un YAML presente en el repositorio no equivale a una ejecución aprobada. El informe adjunto registra los enlaces, estados y limitaciones observados.

La primera ejecución Linux detectó nueve fallos en los casos heredados de contexto Git. La causa se reprodujo localmente al definir `GITHUB_SHA`: el toolkit fija el contexto al commit del evento y los fixtures esperaban la rama `master`. Se aisló `GITHUB_SHA` en el entorno de pruebas, sin cambiar el comportamiento de producción. También se conserva el reporte legible en los logs además del JSON para facilitar futuros diagnósticos.

## Demostraciones locales y edición actualizada

`Ejecutar_Proyecto.bat` reúne lint, tipos, las 68 pruebas, compilación y demostración de consola. `Ver_Ejemplo.bat` construye y abre la [tienda de ejemplo](../examples/tienda/README.md). La tienda calcula pedidos mediante un servidor dentro de Docker y valida cantidades; no realiza ventas ni utiliza Gemini. Ambas demostraciones se ejecutan mediante Docker CLI, y se distinguen del uso de la acción en el workflow de CI.

El entorno Windows se recuperó instalando WSL 3.0.5, habilitando sus componentes y reiniciando. La ejecución posterior fue aprobada. El [informe actualizado, sin anexos](Implementacion_Docker_Sin_Anexos.pdf) incorpora la recuperación, los BAT, la conexión real de Gemini y capturas de los pedidos. Los resultados locales se conservan en `docs/evidencias/local-demo.json`, `web-example.json` y `web-api-checks.json`.

## Fuentes generales

- Proyecto original: https://github.com/docker/build-push-action
- Docker Buildx: https://docs.docker.com/build/
- GitHub Actions: https://docs.github.com/en/actions
- API de Gemini: https://ai.google.dev/api/generate-content
- Salida estructurada de Gemini: https://ai.google.dev/gemini-api/docs/structured-output
