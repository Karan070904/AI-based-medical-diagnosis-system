# Data plugins

Two independent plug points. Neither one trains or runs a model: predictions are still simulated.

## 1. Sample records (`data-plugins/`)

```
source plugin  ->  fetch.mjs  ->  public/sample-data/<disease>.json  ->  "Load sample record" button
```

```
npm run data:fetch                                    # public research datasets
npm run data:fetch -- --source=synthetic              # random records, offline
npm run data:fetch -- --source=csv                    # data-plugins/input/<disease>.csv
npm run data:fetch -- --source=synthetic --disease=kidney_disease --limit=10
```

Kidney disease has no public source configured, so fill it with `synthetic` or `csv`.

**Add a source:** create `sources/myname.mjs` with a default export:

```js
export default {
  diseases: async () => ['diabetes'],
  label: (disease) => 'Shown in the app',
  fetch: async (disease, { limit }) => [{ values: { glucose: 120 }, label: 'outcome' }],
};
```

Keys in `values` must match the field names in `disease_info.input_fields`.

**Privacy:** everything in `public/` is downloadable by anyone. Only use public or synthetic data.

## 2. App backend (`src/data/providers/`)

Each file default-exports a `DataProvider` (see `src/data/types.ts`) and is picked up automatically.

| Provider | Used when | Stores data |
| --- | --- | --- |
| `supabase.ts` | `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set | Yes |
| `virtual.ts` | nothing else is configured | No |

Set `VITE_DATA_PROVIDER=<id>` to force one. To use your own API, add a file with a higher `priority`.

## Removing the sample data

Delete `data-plugins/` and `public/sample-data/`, and remove the `data:fetch` line in `package.json`.
The app still builds and runs; the sample button disappears.

To also remove demo mode, delete `src/data/providers/virtual.ts` and `src/data/virtual-catalog.json`.
(`sources/synthetic.mjs` reads that catalog, so remove it too if you keep the other sources.)

## Dataset credits

UCI Machine Learning Repository (Heart Disease, Breast Cancer Wisconsin Diagnostic, Indian Liver
Patient) and the Pima Indians Diabetes dataset (mirror: github.com/jbrownlee/Datasets).
Check each dataset's licence before any use beyond a demo.
