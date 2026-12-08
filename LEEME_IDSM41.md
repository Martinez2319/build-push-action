# Mejoras y automatización IDSM41

Esta rama contiene la implementación y documentación del proyecto de automatización sobre una copia de Docker Build Push Action.

## Resultado comprobado

- **68 pruebas aprobadas**, lint, TypeScript y coherencia de la distribución.
- Dockerfile validado y **contenedor construido y ejecutado mediante esta misma acción**.
- **Tienda construida con esta acción en GitHub y cinco comprobaciones HTTP aprobadas**: página, pedidos de $97 y $146, pedido vacío y rechazo de cantidad negativa.
- Diagnóstico de compatibilidad de `call` mejorado y cinco regresiones nuevas.
- Entorno de pruebas corregido para aislar el SHA real del evento de GitHub.
- Revisor con Gemini probado con respuestas simuladas y **conexión real comprobada el 7 de diciembre de 2026**. La prueba envió un fragmento de código y recibió una revisión JSON validada; no equivale a revisar un PR completo.

[Ver la ejecución más reciente aprobada, incluida la tienda](https://github.com/Martinez2319/build-push-action/actions/runs/48188738731).

## Documentación

Para ver una aplicación funcionando en el navegador, abrir `Ver_Ejemplo.bat`. Construye y ejecuta una [tienda de demostración](examples/tienda/README.md) dentro de Docker y permite calcular pedidos ficticios. Es un ejemplo local adicional; no sustituye la ejecución de la acción en GitHub ni la revisión con Gemini.

- [Informe profesional actualizado, sin anexos, en PDF](docs/Implementacion_Docker_Sin_Anexos.pdf)
- [Alcance, instalación y arquitectura](docs/IMPLEMENTACION_IDSM41.md)
- [Mantenimiento y responsabilidades de revisión](docs/MANTENIMIENTO_IDSM41.md)
- [Conexión real con Gemini y límites de la prueba](docs/CONEXION_GEMINI.md)
- [Resultado registrado y límites de la evidencia](docs/evidencias/resultado.json)
- [Captura real del run](docs/evidencias/github-run-capture.png)

El CI inicial comprobó `a5673c4336ab16fab67fd10fa1b9912ddc0704dd`. El 8 de diciembre de 2026, el run `48188738731` comprobó `1603292aa0f69e4befa75569b217583490760aaa`, incluidas las 68 pruebas y la tienda construida con `uses: ./`. La conexión con Gemini se ejecutó por separado sobre `710464821e392f36dd1a42c691323868c5928048`. Los informes anteriores identifican sus propias ejecuciones; las evidencias nuevas se conservan en `docs/evidencias/web-github-ci.json` y `web-github-run.json`.

## Repetir las comprobaciones

En Windows, abrir `Ejecutar_Proyecto.bat` para comprobar lint, tipos, las 68 pruebas y la compilación, y después construir y ejecutar el contenedor de ejemplo mediante Docker CLI. Se requieren Node.js 24, Corepack y Docker Desktop con su motor funcionando. La ventana conserva los errores para poder leerlos. Desde una terminal, `Ejecutar_Proyecto.bat --sin-pausa` permite ejecutarlo sin esperar una tecla al terminar.

La demostración local escribe su estado en `artifacts/local-demo.json` y, si el contenedor se ejecuta, su mensaje en `artifacts/local-container-output.txt`. El BAT no recupera ni copia el secreto de Gemini: su conexión se verifica en GitHub Actions. La ejecución de la acción como `uses: ./` se comprueba en el workflow de CI.

La primera ejecución local del 7 de diciembre de 2026 encontró el motor detenido y WSL ausente. Tras habilitar los componentes de Windows, instalar WSL 3.0.5 y reiniciar, Docker 29.7.2 respondió y el BAT completó las 68 pruebas, la compilación y la ejecución real del contenedor. La tienda también quedó comprobada en el navegador con totales de $97 y $146 MXN y una cantidad negativa rechazada con HTTP 400. Estas demostraciones usan Docker CLI; el uso de la acción se comprobó en el runner de GitHub.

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
