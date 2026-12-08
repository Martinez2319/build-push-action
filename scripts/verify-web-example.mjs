import assert from 'node:assert/strict';
import {appendFile, mkdir, writeFile} from 'node:fs/promises';

const result = {checkedAt: new Date().toISOString(), status: 'pending', checks: []};
try {
  const base = new URL(process.env.WEB_EXAMPLE_URL || '');
  assert.equal(base.protocol, 'http:');
  assert.equal(base.hostname, '127.0.0.1');
  let state;
  for (let attempt = 0; attempt < 20; attempt++) {
    try {
      const response = await fetch(new URL('/api/estado', base), {signal: AbortSignal.timeout(2000)});
      assert.equal(response.status, 200);
      state = await response.json();
      assert.equal(state.app, 'idsm41-tienda-ejemplo');
      break;
    } catch (error) {
      if (attempt === 19) throw error;
      await new Promise(resolve => setTimeout(resolve, 500));
    }
  }
  result.container = state.container;
  const page = await fetch(base, {signal: AbortSignal.timeout(5000)});
  assert.equal(page.status, 200);
  assert.match(await page.text(), /<title>La pausa/);
  result.checks.push({name: 'Web page served by container', httpStatus: 200});
  for (const scenario of [
    {name: 'One coffee and two breads', quantities: [1, 2, 0], status: 200, total: 97},
    {name: 'Two coffees and two breads', quantities: [2, 2, 0], status: 200, total: 146},
    {name: 'Empty order', quantities: [0, 0, 0], status: 200, total: 0},
    {name: 'Reject a negative quantity', quantities: [-1, 2, 0], status: 400}
  ]) {
    const response = await fetch(new URL('/api/cotizar', base), {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({quantities: scenario.quantities}),
      signal: AbortSignal.timeout(5000)
    });
    assert.equal(response.status, scenario.status, scenario.name);
    const body = await response.json();
    if (scenario.status === 200) {
      assert.equal(body.total, scenario.total, scenario.name);
      assert.equal(body.currency, 'MXN');
      assert.equal(body.container, state.container);
    } else {
      assert.equal(typeof body.error, 'string');
    }
    result.checks.push({name: scenario.name, quantities: scenario.quantities, httpStatus: response.status, total: body.total ?? null});
  }
  result.status = 'success';
  console.log('Web container passed: page, $97 order, $146 order, empty order, and invalid quantity rejection.');
} catch (error) {
  result.status = 'failure';
  result.error = error.message;
  console.error(error.message);
  process.exitCode = 1;
} finally {
  await mkdir('artifacts', {recursive: true});
  await writeFile('artifacts/web-ci.json', `${JSON.stringify(result, null, 2)}\n`);
  if (process.env.GITHUB_STEP_SUMMARY) {
    const rows = result.checks.map(check => `| ${check.name} | ${check.httpStatus} | ${check.total ?? '-'} |`).join('\n');
    await appendFile(
      process.env.GITHUB_STEP_SUMMARY,
      `\n## Tienda Docker: ${result.status}\n\n| Comprobacion real | HTTP | Total MXN |\n| --- | --- | --- |\n${rows}\n\nResultados obtenidos del servidor del contenedor construido mediante esta copia de la accion.\n`
    );
  }
}
