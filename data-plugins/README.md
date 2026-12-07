# Data plugins

Two independent plug points.

## 1. Training data (`data-plugins/sources/`)

```
source plugin  ->  ml/train.mjs  ->  src/models/<disease>.json
```

```
npm run train                     # public research datasets (needs internet)
npm run train -- --source=csv     # data-plugins/input/<disease_type>.csv
```

Only the conditions the source has data for are retrained.

**Add a source:** create `sources/myname.mjs` with a default export:

```js
export default {
  diseases: async () => ['diabetes'],
  label: (disease) => 'Name of the dataset',
  fetch: async (disease) => [{ values: { glucose: 120 /* ... */ }, label: 'diabetic' }],
};
```

Keys in `values` must match the field names in `src/data/catalog.json`. A record counts as positive when its
`label` equals `outcome.datasetLabel` there.

A model file contains weights and one held-out score and outcome per record, not the input values. It ships to
every visitor, so think before training on data that is not public.

## 2. App backend (`src/data/providers/`)

Each file default-exports a `DataProvider` (see `src/data/types.ts`) and is picked up automatically.

| Provider | Used when | Can save predictions |
| --- | --- | --- |
| `supabase.ts` | `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` are set | Yes |
| `browser.ts` | nothing else is configured | No |

Set `VITE_DATA_PROVIDER=<id>` to force one. To use your own API, add a file with a higher `priority`.
A provider supplies the form definitions and, if it defines `savePrediction`, a Save button. Predictions
themselves are always computed in the browser.

## Dataset credits

UCI Machine Learning Repository (Heart Disease, Breast Cancer Wisconsin Diagnostic, Indian Liver
Patient) and the Pima Indians Diabetes dataset (mirror: github.com/jbrownlee/Datasets).
Check each dataset's licence before reusing it.
