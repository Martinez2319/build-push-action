import {mkdir, readFile, writeFile} from 'node:fs/promises';
import {reviewWithGemini} from './ai-review.mjs';

const result = {checkedAt: new Date().toISOString(), status: 'pending', model: process.env.GEMINI_MODEL, modelHttpStatus: null, review: null};

try {
  const key = process.env.GEMINI_API_KEY;
  const model = process.env.GEMINI_MODEL;
  if (!key) throw new Error('GEMINI_API_KEY is not configured.');
  if (!/^[a-zA-Z0-9][a-zA-Z0-9._-]{0,100}$/.test(model || '')) throw new Error('GEMINI_MODEL is not configured correctly.');
  const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${model}`, {
    headers: {'x-goog-api-key': key},
    signal: AbortSignal.timeout(30000)
  });
  result.modelHttpStatus = response.status;
  if (!response.ok) {
    const body = await response.json().catch(() => ({}));
    // Provider messages can contain request data. Retain only a documented status enum.
    result.providerStatus = /^[A-Z_]+$/.test(body.error?.status || '') ? body.error.status : 'UNAVAILABLE';
    throw new Error(`Gemini model lookup returned HTTP ${response.status}.`);
  }
  const metadata = await response.json();
  result.supportedMethods = metadata.supportedGenerationMethods || [];
  if (!result.supportedMethods.includes('generateContent')) throw new Error('The selected model does not advertise generateContent support.');
  const source = await readFile('src/context.ts', 'utf8');
  const start = source.indexOf('  if (inputs.call)');
  const end = source.indexOf("  if (inputs['cgroup-parent'])", start);
  if (start < 0 || end <= start) throw new Error('Compatibility code was not found for the smoke review.');
  const patch = `FILE src/context.ts\nCompatibility diagnostic excerpt:\n${source.slice(start, end)}`;
  result.review = await reviewWithGemini({apiKey: key, model, patch, files: ['src/context.ts']});
  result.status = 'success';
  console.log('Gemini accepted the configured key and returned a validated review.');
} catch (error) {
  result.status = 'failure';
  // Local errors and the review client use bounded, non-sensitive messages.
  result.error = error instanceof Error && /^(GEMINI_|Gemini |The selected model|Compatibility code)/.test(error.message) ? error.message : 'Connection failed or timed out.';
  console.error(result.error);
  process.exitCode = 1;
} finally {
  await mkdir('artifacts', {recursive: true});
  await writeFile('artifacts/gemini-connection.json', `${JSON.stringify(result, null, 2)}\n`);
}
