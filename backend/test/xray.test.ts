import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { after, test } from 'node:test';
import { XRAY_SIZE as SIZE, type SavedPrediction, type XrayResult } from '../../shared/types.ts';
import { createApp } from '../src/app.ts';
import { openStore } from '../src/db.ts';
import { analyse, strongestRegion, xrayInfo } from '../src/xray.ts';

const store = openStore(':memory:');
const server = createApp(store).listen(0);
const base = `http://localhost:${(server.address() as AddressInfo).port}/api`;
after(() => {
  server.close();
  store.close();
});

const post = (path: string, body: unknown) =>
  fetch(base + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

/** A left-to-right gradient: not an X-ray, only a fixed input with a known answer. */
const ramp = Buffer.from(Array.from({ length: SIZE * SIZE }, (_, i) => Math.round(((i % SIZE) / (SIZE - 1)) * 255)));
const skip = !xrayInfo.available && 'run "npm run xray:setup" first';

test('the strongest region covers the peak and its strong neighbours', () => {
  const map = new Array(49).fill(0);
  map[8] = 10;
  map[9] = 8;
  map[48] = 9;
  assert.deepEqual(strongestRegion(map), { x: 1 / 7, y: 1 / 7, width: 2 / 7, height: 1 / 7 });
  assert.equal(strongestRegion(new Array(49).fill(-1)), null);
});

test('the converted model agrees with the original', { skip }, async () => {
  const expected = JSON.parse(readFileSync(new URL('../xray/reference.json', import.meta.url), 'utf8')) as number[];
  const { findings } = await analyse(ramp);
  xrayInfo.conditions.forEach(({ name }, i) => {
    assert.ok(Math.abs(findings.find((f) => f.condition === name)!.score - expected[i] * 100) <= 1, name);
  });
});

test('analysis and saving work over HTTP', { skip }, async () => {
  const response = await post('/xray/analyse', { pixels: ramp.toString('base64') });
  assert.equal(response.status, 200);
  const { findings } = (await response.json()) as XrayResult;
  assert.equal(findings.length, xrayInfo.conditions.length);
  assert.ok(findings.every((f) => f.score >= 50 || f.box === null));

  const saved = await post('/predictions', { disease_type: 'chest_xray', pixels: ramp.toString('base64') });
  assert.equal(saved.status, 201);
  const cookie = saved.headers.get('set-cookie')!.split(';')[0];
  const history = (await (await fetch(base + '/predictions', { headers: { Cookie: cookie } })).json()) as SavedPrediction[];
  assert.equal(history[0].image, ramp.toString('base64'));
  assert.equal(history[0].findings!.length, xrayInfo.conditions.length);
});

test('anything but a 224 by 224 image is refused', { skip }, async () => {
  for (const pixels of ['', 'not base64!', Buffer.alloc(10).toString('base64'), 5]) {
    assert.equal((await post('/xray/analyse', { pixels })).status, 400);
  }
});
