# Data plugins

## Training data (`data-plugins/sources/`)

```
source plugin  ->  ml/train.mjs  ->  backend/models/<disease>.json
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

Keys in `values` must match the field names in `backend/catalog.json`. A record counts as positive when its
`label` equals `outcome.datasetLabel` there.

A model file holds weights and one held-out score and outcome per record, not the input values. The scores
are sent to every visitor, so think before training on data that is not public. Restart the server after
retraining.

## Dataset credits

UCI Machine Learning Repository (Heart Disease, Breast Cancer Wisconsin Diagnostic, Chronic Kidney
Disease) and the Pima Indians Diabetes dataset (mirror: github.com/jbrownlee/Datasets).
Check each dataset's licence before reusing it.
