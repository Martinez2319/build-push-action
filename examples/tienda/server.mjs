import {createServer} from 'node:http';
import {readFile} from 'node:fs/promises';
import {hostname} from 'node:os';

const products = [
  {id: 'cafe', name: 'Café de la casa', price: 49},
  {id: 'pan', name: 'Pan artesanal', price: 24},
  {id: 'galletas', name: 'Galletas de avena', price: 35}
];
const html = await readFile(new URL('./index.html', import.meta.url));
const send = (response, status, body) => {
  response.writeHead(status, {'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store'});
  response.end(JSON.stringify(body));
};
createServer(async (request, response) => {
  try {
    if (request.method === 'GET' && request.url === '/') {
      response.writeHead(200, {'Content-Type': 'text/html; charset=utf-8'});
      return response.end(html);
    }
    if (request.method === 'GET' && request.url === '/api/estado') {
      return send(response, 200, {app: 'idsm41-tienda-ejemplo', container: hostname(), products, currency: 'MXN'});
    }
    if (request.method === 'POST' && request.url === '/api/cotizar') {
      let text = '';
      for await (const chunk of request) {
        text += chunk.toString();
        if (text.length > 2048) return send(response, 413, {error: 'Solicitud demasiado grande.'});
      }
      const input = JSON.parse(text);
      if (!input || !Array.isArray(input.quantities) || input.quantities.length !== products.length || input.quantities.some(q => !Number.isInteger(q) || q < 0 || q > 20)) {
        return send(response, 400, {error: 'Usa cantidades enteras entre 0 y 20.'});
      }
      const items = products.map((product, i) => ({...product, quantity: input.quantities[i], amount: product.price * input.quantities[i]}));
      const total = items.reduce((sum, item) => sum + item.amount, 0);
      return send(response, 200, {items, total, currency: 'MXN', container: hostname()});
    }
    return send(response, 404, {error: 'Ruta no encontrada.'});
  } catch {
    return send(response, 400, {error: 'No se pudo procesar la solicitud.'});
  }
}).listen(8080, '0.0.0.0', () => console.log('Tienda de ejemplo escuchando en el puerto 8080.'));
