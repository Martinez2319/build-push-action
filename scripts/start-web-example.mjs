import {spawnSync} from 'node:child_process';
import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';

function docker(args, timeout = 30000) {
  const child = spawnSync('docker', args, {encoding: 'utf8', timeout, windowsHide: true, maxBuffer: 8 * 1024 * 1024});
  if (child.stderr) process.stderr.write(child.stderr);
  if (child.error || child.status !== 0) throw new Error(`Docker no pudo completar: ${args[0]}. Comprueba que Docker Desktop este funcionando.`);
  return child.stdout.trim();
}
async function main() {
  mkdirSync('artifacts', {recursive: true});
  docker(['info', '--format', '{{.ServerVersion}}']);
  docker(['buildx', 'build', '--load', '--tag', 'idsm41/tienda-ejemplo:local', './examples/tienda'], 300000);
  const imageId = docker(['image', 'inspect', '--format', '{{.Id}}', 'idsm41/tienda-ejemplo:local']);
  let containerId;
  let oldId;
  try {
    oldId = JSON.parse(readFileSync('artifacts/web-example.json', 'utf8')).containerId;
  } catch {
    // First launch has no saved container.
  }
  if (/^[a-f0-9]{64}$/.test(oldId || '')) {
    const inspection = spawnSync('docker', ['inspect', oldId], {encoding: 'utf8', timeout: 30000, windowsHide: true});
    if (inspection.status === 0) {
      const old = JSON.parse(inspection.stdout)[0];
      if (old.Config?.Labels?.['idsm41.demo'] === 'tienda' && old.State?.Running) {
        if (old.Image === imageId) containerId = oldId;
        else docker(['stop', oldId]);
      }
    }
  }
  if (!containerId) {
    containerId = docker(['run', '--rm', '--detach', '--label', 'idsm41.demo=tienda', '--publish', '127.0.0.1::8080', 'idsm41/tienda-ejemplo:local']);
  }
  const address = docker(['port', containerId, '8080/tcp']).split('\n')[0].trim();
  if (!/^127\.0\.0\.1:\d+$/.test(address)) throw new Error('Docker no devolvio un puerto local valido.');
  const url = `http://${address}`;
  // Save the handle immediately so another launch can reuse the same container.
  const result = {checkedAt: new Date().toISOString(), containerId, imageId, url, status: 'starting'};
  const save = () => writeFileSync('artifacts/web-example.json', `${JSON.stringify(result, null, 2)}\n`);
  save();
  let metadata;
  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      const response = await fetch(`${url}/api/estado`, {signal: AbortSignal.timeout(1500)});
      metadata = await response.json();
      if (response.ok && metadata.app === 'idsm41-tienda-ejemplo') break;
      metadata = null;
    } catch {
      metadata = null;
    }
    await new Promise(resolve => setTimeout(resolve, 500));
  }
  if (!metadata) throw new Error('El contenedor arranco pero la web no respondio.');
  const response = await fetch(`${url}/api/cotizar`, {
    method: 'POST',
    headers: {'Content-Type': 'application/json'},
    body: JSON.stringify({quantities: [1, 2, 0]}),
    signal: AbortSignal.timeout(5000)
  });
  const quote = await response.json();
  if (!response.ok || quote.total !== 97 || quote.container !== metadata.container) throw new Error('El calculo de prueba no coincide con los 97 MXN esperados.');
  result.status = 'success';
  result.verification = {quantities: [1, 2, 0], expectedTotal: 97, actualTotal: quote.total, container: quote.container};
  save();
  writeFileSync('artifacts/web-example-url.txt', `${url}\n`);
  console.log(`\nEJEMPLO LISTO: ${url}\n1 cafe + 2 panes = 97 MXN. Calculado por el contenedor ${metadata.container}.`);
}
main().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
});
