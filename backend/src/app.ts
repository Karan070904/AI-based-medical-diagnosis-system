import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import express, { type ErrorRequestHandler, type RequestHandler } from 'express';
import type { Store } from './db.ts';
import { estimate, hasModel, summaries, validate } from './models.ts';
import { currentOwner, ensureOwner } from './visitor.ts';

const frontend = fileURLToPath(new URL('../../frontend/dist', import.meta.url));

/** A fixed-window limit per address, held in memory: enough for a single server. */
function rateLimit(max: number, windowMs: number): RequestHandler {
  const hits = new Map<string, number>();
  setInterval(() => hits.clear(), windowMs).unref();
  return (req, res, next) => {
    const key = req.ip ?? 'unknown';
    const count = (hits.get(key) ?? 0) + 1;
    hits.set(key, count);
    if (count > max) res.status(429).json({ error: 'Too many requests. Wait a minute and try again.' });
    else next();
  };
}

export function createApp(store: Store, { requestsPerMinute = 600 } = {}) {
  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' });
    next();
  });

  const api = express.Router();
  api.use(rateLimit(requestsPerMinute, 60_000), express.json({ limit: '20kb' }), (_req, res, next) => {
    res.set('Cache-Control', 'no-store');
    next();
  });

  api.get('/health', (_req, res) => void res.json({ ok: true }));
  api.get('/models', (_req, res) => void res.json(summaries));

  api.post('/models/:type/estimate', (req, res) => {
    const { type } = req.params;
    if (!hasModel(type)) return void res.status(404).json({ error: 'Unknown model' });
    const checked = validate(type, req.body?.values);
    if ('error' in checked) return void res.status(400).json(checked);
    res.json(estimate(type, checked.values));
  });

  api.get('/predictions', (req, res) => {
    const owner = currentOwner(req);
    res.json(owner ? store.list(owner) : []);
  });

  api.post('/predictions', (req, res) => {
    const type = String(req.body?.disease_type);
    if (!hasModel(type)) return void res.status(404).json({ error: 'Unknown model' });
    const checked = validate(type, req.body?.values);
    if ('error' in checked) return void res.status(400).json(checked);
    // The result is worked out here; whatever the browser claims it saw is ignored.
    const { result, probability } = estimate(type, checked.values);
    const saved = store.save(ensureOwner(req, res), {
      disease_type: summaries.find((s) => s.disease_type === type)!.disease_type,
      input_data: checked.values,
      prediction_result: result,
      confidence: probability,
    });
    res.status(201).json(saved);
  });

  api.delete('/predictions/:id', (req, res) => {
    const owner = currentOwner(req);
    if (!owner || !store.remove(owner, req.params.id)) return void res.status(404).json({ error: 'Not found' });
    res.status(204).end();
  });

  api.delete('/predictions', (req, res) => {
    const owner = currentOwner(req);
    if (owner) store.clear(owner);
    res.status(204).end();
  });

  api.use((_req, res) => void res.status(404).json({ error: 'Not found' }));
  app.use('/api', api);

  // In production one process serves the built interface as well as the API.
  if (existsSync(frontend)) app.use(express.static(frontend));

  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    const status = typeof error.status === 'number' && error.status < 500 ? error.status : 500;
    if (status === 500) console.error(error);
    res.status(status).json({ error: status === 500 ? 'Something went wrong' : 'The request could not be read' });
  };
  app.use(onError);

  return app;
}
