# Data plugins

Two independent plug points. `ml/train.mjs` also downloads its training data through `sources/public.mjs`.

## 1. Sample records (`data-plugins/`)

```
source plugin  ->  fetch.mjs  ->  public/sample-data/<disease>.json  ->  "Load sample record" button
```

```
npm run data:fetch                                    # public research datasets
npm run data:fetch -- --source=synthetic              # random records, offline
npm run data:fetch -- --source=csv                    # data-plugins/input/<disease>.csv
npm run data:fetch -- --source=synthetic --disease=diabetes --limit=10
```

**Add a source:** create `sources/myname.mjs` with a default export:

```js
export default {
  diseases: async () => ['diabetes'],
  label: (disease) => 'Shown in the app',
  fetch: async (disease, { limit }) => [{ values: { glucose: 120 }, label: 'outcome' }],
};
```

Keys in `values` must match the field names in `src/data/catalog.json`.

**Privacy:** everything in `public/` is downloadable by anyone. Only use public or synthetic data.

## 2. App backend (`src/data/providers/`)

Each file default-exports a `DataProvider` (see `src/data/types.ts`) and is picked up automatically.

| Provider | Used when | Can save predictions |
| --- | --- | --- |
| `supabase.ts` | `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set | Yes |
| `virtual.ts` | nothing else is configured | No |

Set `VITE_DATA_PROVIDER=<id>` to force one. To use your own API, add a file with a higher `priority`.
A provider supplies the form definitions and, if it defines `savePrediction`, a Save button. Predictions
themselves are always computed in the browser.

## Removing the sample data

Delete `public/sample-data/` and the app hides the sample button. To drop the sources as well, delete
`data-plugins/` and the `data:fetch` line in `package.json`. The trained models keep working, but
`npm run train` needs `sources/public.mjs`, or your own replacement for it.

To also remove demo mode, delete `src/data/providers/virtual.ts`.

## Dataset credits

UCI Machine Learning Repository (Heart Disease, Breast Cancer Wisconsin Diagnostic, Indian Liver
Patient) and the Pima Indians Diabetes dataset (mirror: github.com/jbrownlee/Datasets).
Check each dataset's licence before any use beyond a demo.
