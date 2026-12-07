# Disease Risk Models

Enter test results for one of four conditions and see three things: the model's estimate, which inputs
drove it, and how often that model is wrong.

**Educational demo, not a medical device.**

## Results

Accuracy on records the model did not train on (5-fold cross-validation, repeated 5 times):

| Condition | Records | Accuracy | Always guessing the common answer | Sensitivity | Specificity | ROC AUC |
| --- | --- | --- | --- | --- | --- | --- |
| Breast cancer | 569 | 97.7% | 62.7% | 95.8% | 98.9% | 0.991 |
| Heart disease | 297 | 84.5% | 53.9% | 78.8% | 89.4% | 0.905 |
| Diabetes | 768 | 76.7% | 65.1% | 56.0% | 87.8% | 0.836 |
| Liver disease | 579 | 72.0% | 71.5% | 90.8% | 24.8% | 0.747 |

- Breast cancer works well.
- Diabetes misses 44% of real cases at the default threshold.
- Liver disease is barely better than guessing. It is kept, and labelled as weak, because showing that is
  more useful than hiding it.

## The problem

A bare "High risk, 87% confident" gives a reader nothing to judge it by. This app is about the questions
that come next: *why did it say that*, and *how far should I believe it?*

- **Why:** each result lists the inputs that raised or lowered the probability the most.
- **What if:** drag any input's slider and the estimate and its reasons update as you go.
- **How far:** every model shows its accuracy next to the guessing baseline, the cases it missed and its
  false alarms. A slider shows how those change with the decision threshold.
- **When not to:** the app warns when a value is outside the training data or was filled in, and says who
  the data covers.

The metric to watch is sensitivity, not accuracy: for screening, a missed case usually costs more than a
false alarm.

## Design choices

| Choice | Reason | Cost |
| --- | --- | --- |
| Logistic regression | Random forest, gradient boosting and nearest neighbours did no better in cross-validation on any of the four datasets, and each input's effect can be read directly | Cannot learn interactions between inputs |
| Runs in the browser | No server, no cost, health values never leave the device in the default setup | The model weights are public |
| Cross-validation | The datasets are small, so one train/test split would swing by several points | |
| One scoring function for training and the app (`src/models/score.js`) | What is evaluated is what is served | |

## Limits

- The datasets are small, old and narrow. The diabetes data covers only women of Pima heritage aged 21 and
  over; the heart data is about 300 patients from one clinic.
- No testing on data from a different hospital or population.
- Which columns to use was chosen by comparing cross-validation scores, so the numbers are slightly optimistic.
- Probabilities are not separately calibrated.
- An explanation describes how the model weighs numbers, not what causes disease.

## Run it

Needs Node 18 or newer.

```
npm install
npm run dev
```

| Command | What it does |
| --- | --- |
| `npm run train` | Downloads the datasets, retrains, prints the scores, writes `src/models/*.json` |
| `npm run data:fetch` | Refreshes the sample records behind "Load a sample record" |
| `npm run typecheck`, `npm run lint`, `npm run build` | Checks and production build |

To host it, any static host works (build command `npm run build`, output folder `dist`).

## Optional: save predictions to Supabase

Run the SQL files in `supabase/migrations/` and set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
A "Save this prediction" button then stores the result, including the values entered. The older `disease_info` table is no longer
read; forms come from `src/data/catalog.json`. This path has not been tested against a live Supabase
project, and anyone with the public key can still insert rows. Do not use it for real patient data.

## Layout

```
ml/train.mjs          training and evaluation
src/models/           trained models (JSON) and scoring code
src/data/             form definitions and swappable data providers
data-plugins/         dataset sources and sample records
```

Built with React, TypeScript, Vite and Tailwind. Dataset credits are in [data-plugins/README.md](data-plugins/README.md).

## Author

Karan S
