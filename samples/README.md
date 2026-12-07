# Sample data

Real, public data for trying each page of the app without finding your own. Nothing here is made up,
and none of it is loaded into the app or its database.

| Page in the app | File | How to use it |
| --- | --- | --- |
| Breast Cancer | [breast_cancer.md](breast_cancer.md) | Type one column into the form |
| Diabetes | [diabetes.md](diabetes.md) | Type one column into the form |
| Heart Disease | [heart_disease.md](heart_disease.md) | Type one column into the form |
| Kidney Disease | [kidney_disease.md](kidney_disease.md) | Type one column into the form |
| Lung X-ray | [chest_xray.png](chest_xray.png) | Choose this file on the page |

The tables show what the dataset recorded and what the app says. The app's models were trained on these
datasets, so matching answers show the app works, not how accurate it is. Accuracy is measured by
cross-validation and shown on each page.

Regenerate the tables with `npm run samples` (needs internet).

## The chest X-ray

A real, de-identified radiograph, file `00000001_000.png` of the NIH ChestX-ray14 dataset, which labels it
**Cardiomegaly** (enlarged heart). When tested, the app's highest finding was Cardiomegaly, with the
marked region over the heart. Several other findings sat just above the decision point, so read the
ranking, not only the flags. One image is an example, not a test of accuracy.

- Data provider: NIH Clinical Center
- Download site: <https://nihcc.app.box.com/v/ChestXray-NIHCC>
- Citation: Xiaosong Wang, Yifan Peng, Le Lu, Zhiyong Lu, Mohammadhadi Bagheri, Ronald Summers,
  *ChestX-ray8: Hospital-scale Chest X-ray Database and Benchmarks on Weakly-Supervised Classification and
  Localization of Common Thorax Diseases*, IEEE CVPR, pp. 3462-3471, 2017
- Copy taken from the tests of [TorchXRayVision](https://github.com/mlmed/torchxrayvision)

## Table sources

UCI Machine Learning Repository (breast cancer, heart disease, chronic kidney disease) and the
Pima Indians Diabetes dataset. The exact download addresses are in
[../data-plugins/sources/public.mjs](../data-plugins/sources/public.mjs).
