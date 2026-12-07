// Your own data: put data-plugins/input/<disease_type>.csv with a header row.
// Column names must match the form field names, plus a "label" column with the outcome.
// That folder is ignored by git. Use de-identified data only.
import { readdir, readFile } from 'node:fs/promises';
import { num, parseCsv } from '../csv-utils.mjs';

const inputDir = new URL('../input/', import.meta.url);

export default {
  async diseases() {
    const files = await readdir(inputDir).catch(() => []);
    return files.filter((f) => f.endsWith('.csv')).map((f) => f.slice(0, -4));
  },
  label: (disease) => `Local file ${disease}.csv`,
  async fetch(disease) {
    const [header, ...rows] = parseCsv(await readFile(new URL(`${disease}.csv`, inputDir), 'utf8'));
    return rows.map((row) => {
      const values = {};
      let label = '';
      header.forEach((name, i) => {
        const cell = row[i] === '?' ? '' : (row[i] ?? '');
        if (name === 'label') label = cell;
        else values[name] = num(cell) ?? cell;
      });
      return { values, label };
    });
  },
};
