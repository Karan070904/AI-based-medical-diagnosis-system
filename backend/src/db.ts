// All storage lives here. To use another database, rewrite this file and keep the same functions.
import { randomUUID } from 'node:crypto';
import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import type { Finding, InputData, SavedPrediction } from '../../shared/types.ts';

// Applied in order, once each. Add to the end; never edit an entry that has shipped.
const migrations = [
  `CREATE TABLE predictions (
     id TEXT PRIMARY KEY,
     owner TEXT NOT NULL,
     disease_type TEXT NOT NULL,
     input_data TEXT NOT NULL,
     prediction_result TEXT NOT NULL,
     confidence REAL NOT NULL,
     created_at TEXT NOT NULL
   );
   CREATE INDEX predictions_by_owner ON predictions (owner, created_at);`,
  `ALTER TABLE predictions ADD COLUMN image BLOB;
   ALTER TABLE predictions ADD COLUMN findings TEXT;`,
];

export type Store = ReturnType<typeof openStore>;

/** `owner` is a hash of the visitor's cookie, so each query only reaches that visitor's rows. */
export function openStore(path: string) {
  if (path !== ':memory:') mkdirSync(dirname(path), { recursive: true });
  const db = new DatabaseSync(path);
  db.exec('PRAGMA journal_mode = WAL');

  const version = Number(db.prepare('PRAGMA user_version').get()?.user_version);
  migrations.slice(version).forEach((sql, i) => {
    db.exec(`BEGIN; ${sql} PRAGMA user_version = ${version + i + 1}; COMMIT;`);
  });

  const insert = db.prepare(
    `INSERT INTO predictions
       (id, owner, disease_type, input_data, prediction_result, confidence, created_at, image, findings)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`,
  );
  const select = db.prepare(
    `SELECT id, disease_type, input_data, prediction_result, confidence, created_at, image, findings
     FROM predictions WHERE owner = ? ORDER BY created_at DESC, rowid DESC LIMIT 50`,
  );
  const removeOne = db.prepare('DELETE FROM predictions WHERE owner = ? AND id = ?');
  const removeAll = db.prepare('DELETE FROM predictions WHERE owner = ?');

  return {
    save(owner: string, prediction: Omit<SavedPrediction, 'id' | 'created_at'>): SavedPrediction {
      const saved = { ...prediction, id: randomUUID(), created_at: new Date().toISOString() };
      insert.run(
        saved.id, owner, saved.disease_type, JSON.stringify(saved.input_data),
        saved.prediction_result, saved.confidence, saved.created_at,
        saved.image ? Buffer.from(saved.image, 'base64') : null,
        saved.findings ? JSON.stringify(saved.findings) : null,
      );
      return saved;
    },
    list(owner: string): SavedPrediction[] {
      return select.all(owner).map(({ image, findings, ...row }) => ({
        ...(row as unknown as SavedPrediction),
        input_data: JSON.parse(String(row.input_data)) as InputData,
        ...(image instanceof Uint8Array && { image: Buffer.from(image).toString('base64') }),
        ...(typeof findings === 'string' && { findings: JSON.parse(findings) as Finding[] }),
      }));
    },
    remove: (owner: string, id: string) => Number(removeOne.run(owner, id).changes) > 0,
    clear: (owner: string) => void removeAll.run(owner),
    close: () => db.close(),
  };
}
