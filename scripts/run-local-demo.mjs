import {mkdirSync, readFileSync, writeFileSync} from 'node:fs';
import {spawnSync} from 'node:child_process';

// Local demonstration via the Docker CLI; the actual GitHub Action runs in CI.
mkdirSync('artifacts', {recursive: true});
const result = {checkedAt: new Date().toISOString(), status: 'pending', steps: []};
function docker(args, timeout = 30000) {
  const child = spawnSync('docker', args, {encoding: 'utf8', timeout, windowsHide: true, maxBuffer: 8 * 1024 * 1024});
  if (child.stdout) process.stdout.write(child.stdout);
  if (child.stderr) process.stderr.write(child.stderr);
  result.steps.push({command: ['docker', ...args].join(' '), exitCode: child.status, errorCode: child.error?.code || null});
  if (child.error?.code === 'ETIMEDOUT') throw new Error('Docker no respondio dentro del tiempo previsto. Abre Docker Desktop y espera a que el motor este listo.');
  if (child.error?.code === 'ENOENT') throw new Error('Docker no esta instalado o no esta disponible en PATH.');
  if (child.error || child.status !== 0) throw new Error('El comando Docker fallo. Comprueba que Docker Desktop y su motor esten funcionando.');
  return child.stdout;
}
try {
  docker(['info', '--format', '{{.ServerVersion}}']);
  docker(['buildx', 'build', '--load', '--tag', 'idsm41/build-push-demo:local', './examples/demo'], 300000);
  const output = docker(['run', '--rm', 'idsm41/build-push-demo:local']);
  writeFileSync('artifacts/local-container-output.txt', output);
  const expected = readFileSync('examples/demo/mensaje.txt', 'utf8').trim();
  if (output.trim() !== expected) throw new Error('La salida del contenedor no coincide con el mensaje esperado.');
  result.status = 'success';
} catch (error) {
  result.status = 'failure';
  result.error = error.message;
  console.error(result.error);
  process.exitCode = 1;
} finally {
  writeFileSync('artifacts/local-demo.json', `${JSON.stringify(result, null, 2)}\n`);
}
