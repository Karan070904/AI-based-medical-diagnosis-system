// Real HTTP requests against the app, with a throwaway in-memory database.
import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';
import type { Estimate, ModelSummary, SavedPrediction } from '../../shared/types.ts';
import { createApp } from '../src/app.ts';
import { openStore } from '../src/db.ts';

const store = openStore(':memory:');
const server = createApp(store).listen(0);
const base = `http://localhost:${(server.address() as AddressInfo).port}/api`;
after(() => {
  server.close();
  store.close();
});

const send = (method: string, path: string, body?: unknown, cookie?: string) =>
  fetch(base + path, {
    method,
    headers: { ...(body !== undefined && { 'Content-Type': 'application/json' }), ...(cookie && { Cookie: cookie }) },
    body: typeof body === 'string' ? body : body === undefined ? undefined : JSON.stringify(body),
  });

const models = (await (await send('GET', '/models')).json()) as ModelSummary[];

/** A complete record made of each field's typical training value (first option for choices). */
function typical(type: string) {
  const model = models.find((m) => m.disease_type === type)!;
  return Object.fromEntries(
    model.input_fields.fields.map((f) => [f.name, f.type === 'select' ? f.options![0] : model.ranges[f.name].median]),
  );
}

const save = (cookie?: string, extra: object = {}) =>
  send('POST', '/predictions', { disease_type: 'diabetes', values: typical('diabetes'), ...extra }, cookie);
const history = async (cookie?: string) =>
  (await (await send('GET', '/predictions', undefined, cookie)).json()) as SavedPrediction[];

test('every model gives an estimate with one factor per input', async () => {
  assert.equal(models.length, 4);
  for (const model of models) {
    const response = await send('POST', `/models/${model.disease_type}/estimate`, {
      values: typical(model.disease_type),
    });
    assert.equal(response.status, 200);
    const result = (await response.json()) as Estimate;
    assert.ok(result.probability >= 0 && result.probability <= 100);
    assert.equal(result.flagged, result.probability >= 50);
    assert.equal(result.factors.length, model.input_fields.fields.length);
  }
});

test('bad input is refused with a reason', async () => {
  const good = typical('heart_disease');
  const cases = [
    { ...good, age: -1 },
    { ...good, age: '54' },
    { ...good, sex: 'Other value' },
    { ...good, extra: 1 },
    Object.fromEntries(Object.entries(good).filter(([name]) => name !== 'age')),
  ];
  for (const values of cases) {
    const response = await send('POST', '/models/heart_disease/estimate', { values });
    assert.equal(response.status, 400);
    assert.ok(((await response.json()) as { error: string }).error);
  }
  assert.equal((await send('POST', '/models/heart_disease/estimate', '{not json')).status, 400);
  assert.equal((await send('POST', '/models/unknown/estimate', { values: {} })).status, 404);
});

test('a value outside the training data is reported', async () => {
  const response = await send('POST', '/models/diabetes/estimate', { values: { ...typical('diabetes'), age: 150 } });
  assert.equal(((await response.json()) as Estimate).outOfRange.length, 1);
});

test('saving works out the result on the server and keeps visitors apart', async () => {
  const first = await save(undefined, { prediction_result: 'forged', confidence: 1 });
  assert.equal(first.status, 201);
  const saved = (await first.json()) as SavedPrediction;
  assert.notEqual(saved.prediction_result, 'forged');
  const cookie = first.headers.get('set-cookie')!.split(';')[0];
  assert.match(first.headers.get('set-cookie')!, /HttpOnly.*SameSite=Strict/);

  const other = (await save()).headers.get('set-cookie')!.split(';')[0];

  assert.deepEqual((await history(cookie)).map((p) => p.id), [saved.id]);
  assert.deepEqual(await history(), []);
  assert.equal((await send('DELETE', `/predictions/${saved.id}`, undefined, other)).status, 404);
  assert.equal((await send('DELETE', `/predictions/${saved.id}`, undefined, cookie)).status, 204);
  assert.deepEqual(await history(cookie), []);

  assert.equal((await send('DELETE', '/predictions', undefined, other)).status, 204);
  assert.deepEqual(await history(other), []);
});

test('too many requests are turned away', async () => {
  const limited = createApp(store, { requestsPerMinute: 2 }).listen(0);
  const url = `http://localhost:${(limited.address() as AddressInfo).port}/api/health`;
  const statuses = [];
  for (let i = 0; i < 3; i++) statuses.push((await fetch(url)).status);
  limited.close();
  assert.deepEqual(statuses, [200, 200, 429]);
});
