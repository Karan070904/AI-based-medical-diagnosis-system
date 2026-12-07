# Disease Risk Models

Estimates four conditions from test results and reads chest X-rays, and shows how far to trust each answer.

**For education only. Not a medical device.**

## Install on Windows

Download or clone the project, then double-click **`setup.bat`**. It installs Node.js and Python if they are
missing (through `winget`; Windows may ask you to agree), installs the packages, downloads and converts the
X-ray model, builds the app and opens it. It needs internet and a few GB of free space. Later, double-click
**`start.bat`**.

## Try it with sample data

[`samples/`](samples/README.md) has real public records to type into each form and one real chest X-ray to
upload.

## Test result models

Accuracy on records the model did not train on (5-fold cross-validation, repeated 5 times):

| Condition | Records | Accuracy | Always guessing the common answer | Sensitivity | Specificity | ROC AUC |
| --- | --- | --- | --- | --- | --- | --- |
| Breast cancer | 569 | 97.7% | 62.7% | 95.8% | 98.9% | 0.991 |
| Heart disease | 297 | 84.5% | 53.9% | 78.8% | 89.4% | 0.905 |
| Diabetes | 768 | 76.7% | 65.1% | 56.0% | 87.8% | 0.836 |
| Kidney disease | 400 | 98.8% | 62.5% | 98.0% | 100% | 0.999 |

- Diabetes misses 44% of real cases at the default threshold.
- The kidney score is too good to expect elsewhere: its sick and healthy groups are unusually easy to separate.

## Chest X-ray

A pretrained DenseNet121 from [TorchXRayVision](https://github.com/mlmed/torchxrayvision)
(`densenet121-res224-all`) scores 18 findings and marks roughly where each score came from. It runs on this
app's own server: no paid API, no key.

Published test AUC on NIH ChestX-ray14, from the model's
[authors](https://github.com/mlmed/torchxrayvision/blob/main/BENCHMARKS.md): pneumonia 0.71, consolidation
0.77, atelectasis 0.76, effusion 0.85, edema 0.85, cardiomegaly 0.88. The model was trained partly on NIH
data, and that page does not say the test images were held out.

**This project has not tested it on labelled X-rays.** It also scores pictures that are not X-rays: a plain
gray gradient puts most findings above the decision point.

The browser shrinks the picture to a 224 pixel gray square before sending it. The weights are not in this
repository (their licence is not stated); `npm run xray:setup` downloads and converts them.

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
| Pretrained X-ray model run with ONNX Runtime | Free and needs no key, unlike a cloud AI service | One-time conversion with Python; scores are not probabilities |
| Logistic regression | Random forest, gradient boosting and nearest neighbours did no better in cross-validation on any of the four datasets, and each input's effect can be read directly | Cannot learn interactions between inputs |
| Model runs on the server | Saved results cannot be forged by the browser, and the model can change without a new frontend | Needs a running server; values leave the device |
| SQLite through Node's built-in `node:sqlite` | A real database with nothing to install or pay for | One server only |
| No accounts | Saving works without a sign-up; a random HttpOnly cookie keeps each browser's history private | Clearing cookies loses the history |
| Cross-validation | The datasets are small, so one train/test split would swing by several points | |
| One scoring function for training and the app (`shared/score.js`) | What is evaluated is what is served | |

## Limits

- The datasets are small, old and narrow. The diabetes data covers only women of Pima heritage aged 21 and
  over; the heart data is about 300 patients from one clinic.
- No testing on data from a different hospital or population.
- Which columns to use was chosen by comparing cross-validation scores, so the numbers are slightly optimistic.
- Probabilities are not separately calibrated.
- An explanation describes how the model weighs numbers, not what causes disease.
- Health values and saved X-rays are stored unencrypted in the database. Do not use this for real patient data.

## Architecture

```
frontend/ (React)  --  /api  -->  backend/ (Express)  -->  SQLite (backend/data/app.db)
        |                              |
        '------ shared/ ---------------'-- models/*.json <-- ml/train.mjs <-- data-plugins/
```

| Folder | What is in it |
| --- | --- |
| `frontend/` | React, TypeScript, Vite, Tailwind. Talks to the backend only through `src/api.ts` |
| `backend/` | Express API, input validation, the trained models, storage (`src/db.ts`) and tests |
| `shared/` | API types and the scoring code used by the backend and by training |
| `ml/` | Training and evaluation |
| `data-plugins/` | Swappable training data sources |
| `samples/` | Records and an X-ray to try the app with |
| `scripts/` | Windows setup and start |

## API

| Request | What it does |
| --- | --- |
| `GET /api/health` | Liveness check |
| `GET /api/models` | Form definitions, training ranges and held-out scores |
| `POST /api/models/:type/estimate` | `{ values }` to probability, verdict and per-input effects. Stores nothing |
| `GET /api/predictions` | This browser's saved predictions |
| `POST /api/predictions` | `{ disease_type, values }`; the server works out the result and stores it |
| `GET /api/xray`, `POST /api/xray/analyse` | Whether the model is installed; `{ pixels }` to scores and regions |
| `DELETE /api/predictions/:id`, `DELETE /api/predictions` | Delete one, or all |

Inputs are validated against the form definitions, requests are limited to 600 a minute per address (30 for
X-ray analysis), and request bodies to 100 KB.

## Run it

By hand, with Node 22.18 or newer (and Python 3.10 or newer for the X-ray model):

```
npm install
npm run xray:setup
npm run dev
```

This starts the API on port 3001 and the interface on http://localhost:5173.

| Command | What it does |
| --- | --- |
| `npm test` | API tests against an in-memory database |
| `npm run typecheck`, `npm run lint` | Checks |
| `npm run build` then `npm start` | Production: one server serves the interface and the API |
| `npm run train` | Downloads the public datasets, retrains, prints the scores, writes `backend/models/*.json` |
| `npm run samples` | Rebuilds the sample tables from the public datasets |

Settings (environment variables): `PORT` (default 3001), `DATABASE_PATH` (default `backend/data/app.db`),
`NODE_ENV=production` (marks the cookie Secure, so serve it over HTTPS).

**Hosting:** it needs a host that runs a Node server; a static host is no longer enough. Saved predictions
survive restarts only if the host keeps the database file on a persistent disk.

Dataset credits are in [data-plugins/README.md](data-plugins/README.md).

## Author

Karan S
