// Writes samples/<condition>.md: real records from the public datasets, ready to type into the forms.
//   npm run samples        (needs internet)
//
// The first two complete records of each outcome are taken, whether or not the model gets them right.
import { writeFile } from 'node:fs/promises';
import source from '../data-plugins/sources/public.mjs';
import { estimate, summaries } from '../backend/src/models.ts';

const PER_OUTCOME = 2;
// Rounded the way the app shows it.
const percent = (p) => (p >= 99.5 ? '>99' : p < 0.5 ? '<1' : String(Math.round(p)));

for (const model of summaries) {
  const id = model.disease_type;
  const fields = model.input_fields.fields;
  const records = (await source.fetch(id)).filter((r) => fields.every((f) => r.values[f.name] !== ''));
  const isPositive = (r) => r.label === model.outcome.datasetLabel;
  const chosen = [true, false].flatMap((positive) => records.filter((r) => isPositive(r) === positive).slice(0, PER_OUTCOME));

  const results = chosen.map((r) => ({ ...r, result: estimate(id, r.values) }));
  const row = (name, cells) => `| ${name} | ${cells.join(' | ')} |`;
  const text = `# ${model.name} sample records

Real records from the ${source.label(id)}. Open **${model.name}** in the app and type one column into the form.
The app's final model trained on all records, including these, so a right answer here is not a test of accuracy.

${row('Field', results.map((_, i) => `Record ${i + 1}`))}
${row('---', results.map(() => '---'))}
${fields.map((f) => row(f.unit ? `${f.label} (${f.unit})` : f.label, results.map((r) => r.values[f.name]))).join('\n')}
${row('**Outcome in the dataset**', results.map((r) => (isPositive(r) ? model.outcome.datasetLabel : `not ${model.outcome.datasetLabel}`)))}
${row('**What the app says**', results.map((r) => `${percent(r.result.probability)}%, ${r.result.result}`))}
${row('**Right?**', results.map((r) => (r.result.flagged === isPositive(r) ? 'Yes' : '**No**')))}
`;
  await writeFile(new URL(`../samples/${id}.md`, import.meta.url), text);
  console.log(`${id}: ${results.map((r) => (r.result.flagged === isPositive(r) ? 'right' : 'wrong')).join(', ')}`);
}
