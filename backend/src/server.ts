import { fileURLToPath } from 'node:url';
import { createApp } from './app.ts';
import { openStore } from './db.ts';

// Development passes the port as an argument; hosts set PORT.
const port = Number(process.argv[2] ?? process.env.PORT ?? 3001);
const database = process.env.DATABASE_PATH ?? fileURLToPath(new URL('../data/app.db', import.meta.url));

createApp(openStore(database)).listen(port, () => console.log(`API on http://localhost:${port} (database: ${database})`));
