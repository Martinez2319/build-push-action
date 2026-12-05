import {describe, expect, test, vi} from 'vitest';
import {reviewWithGemini, selectReviewFiles, validateReview} from '../scripts/ai-review.mjs';

const valid = {summary: 'Revisión de compatibilidad.', findings: [{file: 'src/context.ts', severity: 'medium', title: 'Agregar prueba', explanation: 'Verificar el límite de versión.'}]};
const files = ['src/context.ts'];
const options = {apiKey: 'test-only-key', model: 'test-model', patch: 'a small diff', files};
const response = (value: unknown, finishReason = 'STOP') => ({ok: true, json: async () => ({candidates: [{finishReason, content: {parts: [{text: JSON.stringify(value)}]}}]})});

describe('AI review boundaries', () => {
  test('accepts a valid review and drops unknown fields', () => {
    expect(validateReview({...valid, command: 'do not execute'}, files)).toEqual(valid);
  });
  test('accepts no findings without inventing a defect', () => {
    expect(validateReview({summary: 'Sin hallazgos.', findings: []}, files).findings).toEqual([]);
  });
  test.each([
    null,
    {summary: '', findings: []},
    {summary: 'ok', findings: 'not an array'},
    {summary: 'ok', findings: Array(13).fill(valid.findings[0])},
    {...valid, findings: [{...valid.findings[0], file: '../../secrets'}]},
    {...valid, findings: [{...valid.findings[0], severity: 'critical'}]},
    {...valid, findings: [{...valid.findings[0], explanation: 'x'.repeat(2001)}]}
  ])('rejects invalid structured output %#', value => {
    expect(() => validateReview(value, files)).toThrow(/Invalid AI/);
  });
  test('requires a secret before any network request', async () => {
    const fetchImpl = vi.fn();
    await expect(reviewWithGemini({...options, apiKey: '', fetchImpl})).rejects.toThrow('GEMINI_API_KEY');
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  test.each(['../../model', '', 'https://example.com'])('rejects invalid model identifiers %s', async model => {
    await expect(reviewWithGemini({...options, model})).rejects.toThrow('GEMINI_MODEL');
  });
  test('rejects oversized diffs before network access', async () => {
    const fetchImpl = vi.fn();
    await expect(reviewWithGemini({...options, patch: 'x'.repeat(60001), fetchImpl})).rejects.toThrow('60000');
    expect(fetchImpl).not.toHaveBeenCalled();
  });
  test('sends the key in a header and accepts complete JSON', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(response(valid));
    await expect(reviewWithGemini({...options, fetchImpl})).resolves.toEqual(valid);
    const [url, request] = fetchImpl.mock.calls[0];
    expect(url).not.toContain(options.apiKey);
    expect(request.headers['x-goog-api-key']).toBe(options.apiKey);
  });
  test('does not log provider response bodies on authentication failure', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ok: false, status: 401});
    await expect(reviewWithGemini({...options, fetchImpl})).rejects.toThrow('HTTP 401');
  });
  test('rejects a network failure without echoing sensitive error text', async () => {
    const fetchImpl = vi.fn().mockRejectedValue(new Error('sensitive provider text'));
    await expect(reviewWithGemini({...options, fetchImpl})).rejects.toThrow('Gemini request failed or timed out. No review was accepted.');
  });
  test('rejects a truncated model response', async () => {
    const fetchImpl = vi.fn().mockResolvedValue(response(valid, 'MAX_TOKENS'));
    await expect(reviewWithGemini({...options, fetchImpl})).rejects.toThrow('complete, valid JSON');
  });
  test('rejects malformed model JSON', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ok: true, json: async () => ({candidates: [{finishReason: 'STOP', content: {parts: [{text: '{broken'}]}}]})});
    await expect(reviewWithGemini({...options, fetchImpl})).rejects.toThrow('complete, valid JSON');
  });
  test('excludes generated bundles from the input and records coverage', () => {
    expect(
      selectReviewFiles([
        {filename: 'src/context.ts', patch: '+change'},
        {filename: 'dist/index.cjs', patch: '+bundle'}
      ])
    ).toEqual({files, patch: 'FILE src/context.ts\n+change', excludedFiles: ['dist/index.cjs']});
  });
  test('fails if GitHub omits a patch', () => {
    expect(() => selectReviewFiles([{filename: 'src/context.ts'}])).toThrow('no textual patch');
  });
});
