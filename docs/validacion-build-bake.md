# Validación de compilación con Docker Build y Bake

El workflow `.github/workflows/idsm41-build-bake.yml` valida, construye y ejecuta el ejemplo de consola desde GitHub Actions. Implementa la actividad de validación con las acciones oficiales `docker/build-push-action` y `docker/bake-action`; el CI `idsm41-ci.yml` continúa comprobando por separado nuestra copia mediante `uses: ./`.

## Ejecución comprobada

- Fecha: 9 de diciembre de 2026.
- [Run aprobado 48284599012](https://github.com/Martinez2319/build-push-action/actions/runs/48284599012).
- Trabajo: `148235769927`, `validation`, aprobado.
- Commit: `78d908f27207033d5abd840d6e713c13179fb755`.
- Buildx observado: `v0.39.1`.
- Comprobaciones Build y Bake, construcción de ambas imágenes y ejecución: aprobadas.
- Artefacto: `idsm41-build-bake-48284599012`, retención de 30 días.

Salida verificada en ambos contenedores:

```text
Build Push Action IDSM41: imagen construida y ejecutada correctamente.
```

La salida aparece cuatro veces en el log porque cada contenedor la imprime una vez y `grep` vuelve a mostrar la coincidencia. Se ejecutaron dos contenedores.

## Configuración

Build comprueba `./examples/demo` con `call: check`. Bake utiliza `examples/demo/docker-bake.hcl`: el target `validate-demo` hereda `demo` y establece `call = "check"`. Después se construye con `demo` y `output = ["type=docker"]`. El archivo Bake de mantenimiento situado en la raíz conserva sus objetivos originales.

Los checks validan la configuración antes de construir. Las construcciones cargan imágenes en Docker del runner; no publican en un registro. `docker run --rm`, `tee` y `grep -Fx` ejecutan y comprueban la salida. El shell usa `set -euo pipefail` para propagar los errores.

## Mostrarlo en clase

1. Abrir el workflow y el HCL en la rama `configuracion/gemini`.
2. Mostrar la diferencia entre validar, construir y ejecutar.
3. Abrir el run aprobado y los pasos de comprobación de Build y Bake.
4. Mostrar el paso de salida y descargar el artefacto.
5. Abrir el run aprobado y repetir con `Re-run all jobs` si lo solicita el docente. El YAML también declara `workflow_dispatch`, cuya disponibilidad manual depende de la presencia del workflow en la rama predeterminada; no es necesaria para repetir el run existente.

El reporte documenta la ejecución técnica; no sustituye la revisión presencial. Los resultados se fecharon con su ejecución real y no con la fecha de entrega original de la consigna.

## Referencia

[Docker Docs: Validating build configuration with GitHub Actions](https://docs.docker.com/build/ci/github-actions/checks/).
