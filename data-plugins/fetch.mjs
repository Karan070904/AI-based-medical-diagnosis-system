// Fetches records from a source plugin and writes them where the app can load them.
//   npm run data:fetch                         public datasets (needs internet)
//   npm run data:fetch -- --source=synthetic   made-up records, offline
//   npm run data:fetch -- --source=csv         your own files in data-plugins/input/
// Options: --disease=diabetes  --limit=25
import { mkdir, readdir, writeFile } from 'node:fs/promises';
import { parseArgs } from 'node:util';

const here = new URL('.', import.meta.url);
const outDir = new URL('../public/sample-data/', import.meta.url);

const { values: args } = parseArgs({
  options: {
    source: { type: 'string', default: 'public' },
    disease: { type: 'string' },
    limit: { type: 'string', default: '25' },
  },
});

// Any .mjs file in sources/ is a plugin.
const plugins = (await readdir(new URL('sources/', here)))
  .filter((file) => file.endsWith('.mjs'))
  .map((file) => file.slice(0, -4));

if (!plugins.includes(args.source)) {
  console.error(`Unknown source "${args.source}". Available: ${plugins.join(', ')}`);
  process.exit(1);
}

const limit = Number(args.limit);
if (!Number.isInteger(limit) || limit < 1) {
  console.error('--limit must be a whole number above 0');
  process.exit(1);
}

const source = (await import(new URL(`sources/${args.source}.mjs`, here))).default;
const diseases = args.disease ? [args.disease] : await source.diseases();
if (!diseases.length) console.log(`Source "${args.source}" has nothing to fetch.`);

await mkdir(outDir, { recursive: true });

for (const disease of diseases) {
  try {
    const records = await source.fetch(disease, { limit });
    if (!records.length) throw new Error('no usable records');
    const set = { source: source.label(disease), fetchedAt: new Date().toISOString(), records };
    await writeFile(new URL(`${disease}.json`, outDir), JSON.stringify(set, null, 2) + '\n');
    console.log(`ok    ${disease}: ${records.length} records`);
  } catch (error) {
    // One failing disease must not stop the others; the old file is left in place.
    console.error(`FAIL  ${disease}: ${error.message}`);
    process.exitCode = 1;
  }
}
