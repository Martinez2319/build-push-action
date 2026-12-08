# Tienda de ejemplo para comprobar Docker

Abrir `Ver_Ejemplo.bat` desde la raíz del proyecto. Requiere Docker Desktop funcionando y Node.js disponible en Windows. El BAT construye una imagen con Docker Buildx, inicia un servidor dentro del contenedor, comprueba un pedido y abre la web en el navegador. El puerto se asigna automáticamente y solo se publica en `127.0.0.1`.

La aplicación ofrece tres productos ficticios. Al pulsar **Calcular pedido**, el navegador envía las cantidades al servidor del contenedor; el servidor valida los datos y devuelve el total en MXN. No hay compras, pagos ni almacenamiento de pedidos.

## Pruebas para mostrar

| Café ($49) | Pan ($24) | Galletas ($35) | Total esperado |
| --- | --- | --- | --- |
| 1 | 2 | 0 | $97 MXN |
| 2 | 2 | 0 | $146 MXN |
| 0 | 0 | 0 | $0 MXN |

El pie de la página muestra el identificador del contenedor que atiende las solicitudes. Los totales de $97 y $146 se comprobaron en el navegador el 7 de diciembre de 2026. El lanzador verifica automáticamente el primer caso antes de informar éxito.

El resultado se guarda en `artifacts/web-example.json`, incluido el identificador del contenedor, la imagen y la dirección local. El contenedor permanece activo al cerrar la ventana del BAT. Para detenerlo, abrir Docker Desktop, buscar el identificador mostrado en la página y pulsar **Stop**. El contenedor usa `--rm`: al detenerse se elimina y una ejecución posterior del BAT crea otro. No contiene datos persistentes.

## Relación con el proyecto

Esta tienda es una aplicación de demostración añadida para ver una imagen en funcionamiento. La construcción local del BAT utiliza Docker CLI. Además, el 8 de diciembre de 2026, el [run 48188738731](https://github.com/Martinez2319/build-push-action/actions/runs/48188738731) construyó la tienda utilizando nuestra propia acción (`uses: ./`) y aprobó las comprobaciones de página, pedidos de $97 y $146, pedido vacío y rechazo de cantidad negativa. El contenedor del runner se detiene al finalizar la prueba; la demostración local se abre con el BAT. La tienda no utiliza Gemini: su prueba de conexión es independiente.

La imagen ejecuta Node.js como usuario sin privilegios y no necesita dependencias de npm. Las rutas `/api/estado` y `/api/cotizar` permiten comprobar el servidor y el cálculo respectivamente.
