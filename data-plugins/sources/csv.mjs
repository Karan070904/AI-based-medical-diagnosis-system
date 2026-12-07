// Your own data: put data-plugins/input/<disease_type>.csv with a header row.
// Column names must match the form field names; an optional "label" column is shown in the app.
// WARNING: output goes to public/sample-data and is visible to anyone who can open the site.
// Never use identifiable patient data.
import { readdir, readFile } from 'node:fs/promises';
import { num, parseCsv, spread } from '../csv-utils.mjs';

const inputDir = new URL('../input/', import.meta.url);

export default {
  async diseases() {
    const files = await readdir(inputDir).catch(() => []);
    return files.filter((f) => f.endsWith('.csv')).map((f) => f.slice(0, -4));
  },
  label: (disease) => `Local file ${disease}.csv`,
  async fetch(disease, { limit }) {
    const [header, ...rows] = parseCsv(await readFile(new URL(`${disease}.csv`, inputDir), 'utf8'));
    const records = rows.map((row) => {
      const values = {};
      let label = 'not provided';
      header.forEach((name, i) => {
        if (name === 'label') label = row[i];
        else values[name] = num(row[i]) ?? row[i] ?? '';
      });
      return { values, label };
    });
    return spread(records, limit);
  },
};
