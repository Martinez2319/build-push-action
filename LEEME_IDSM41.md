# Mejoras y automatización IDSM41

Esta rama contiene la implementación y documentación del proyecto de automatización sobre una copia de Docker Build Push Action.

## Resultado comprobado

- **68 pruebas aprobadas**, lint, TypeScript y coherencia de la distribución.
- Dockerfile validado y **contenedor construido y ejecutado mediante esta misma acción**.
- Diagnóstico de compatibilidad de `call` mejorado y cinco regresiones nuevas.
- Entorno de pruebas corregido para aislar el SHA real del evento de GitHub.
- Revisor con Gemini probado con respuestas simuladas y **conexión real comprobada el 7 de diciembre de 2026**. La prueba envió un fragmento de código y recibió una revisión JSON validada; no equivale a revisar un PR completo.

[Ver la ejecución aprobada](https://github.com/Martinez2319/build-push-action/actions/runs/47539363105).

## Documentación

- [Informe profesional en PDF](docs/Implementacion_Docker_Automatizacion_IDSM41.pdf)
- [Alcance, instalación y arquitectura](docs/IMPLEMENTACION_IDSM41.md)
- [Mantenimiento y responsabilidades de revisión](docs/MANTENIMIENTO_IDSM41.md)
- [Conexión real con Gemini y límites de la prueba](docs/CONEXION_GEMINI.md)
- [Resultado registrado y límites de la evidencia](docs/evidencias/resultado.json)
- [Captura real del run](docs/evidencias/github-run-capture.png)

El commit de código comprobado es `a5673c4336ab16fab67fd10fa1b9912ddc0704dd`. Los commits posteriores de documentación no representan una nueva ejecución funcional. El primer run fallido se conserva en el historial y se explica en el informe.

## Repetir las comprobaciones

En Windows, abrir `Ejecutar_Proyecto.bat` para comprobar lint, tipos, las 68 pruebas y la compilación, y después construir y ejecutar el contenedor de ejemplo mediante Docker CLI. Se requieren Node.js 24, Corepack y Docker Desktop con su motor funcionando. La ventana conserva los errores para poder leerlos. Desde una terminal, `Ejecutar_Proyecto.bat --sin-pausa` permite ejecutarlo sin esperar una tecla al terminar.

La demostración local escribe su estado en `artifacts/local-demo.json` y, si el contenedor se ejecuta, su mensaje en `artifacts/local-container-output.txt`. El BAT no recupera ni copia el secreto de Gemini: su conexión se verifica en GitHub Actions. La ejecución de la acción como `uses: ./` se comprueba en el workflow de CI.

En la ejecución local del 7 de diciembre de 2026 se aprobaron lint, tipos, las 68 pruebas y la compilación. El contenedor no pudo ejecutarse: Docker Desktop mostró `Virtualization support not detected` y `Engine stopped`, y la consulta al motor agotó el tiempo de espera. Este resultado local no sustituye la ejecución de contenedor aprobada en GitHub Actions.

```sh
corepack enable
yarn install --immutable
yarn lint
yarn exec tsc --noEmit
yarn test
yarn build
```

El workflow `.github/workflows/idsm41-ci.yml` agrega la comprobación real de imagen. El secreto `GEMINI_API_KEY` y la variable `GEMINI_MODEL` ya están configurados en esta copia. La comprobación real está en la rama `configuracion/gemini`; el manual describe cómo ejecutar la revisión de un PR. No se publicaron imágenes en un registro ni se desplegó un servicio externo durante esta actividad.

La documentación original del proyecto se conserva en [README.md](README.md).
