"""Converts the pretrained chest X-ray model to ONNX so the backend can run it without Python.

    npm run xray:setup

Model: TorchXRayVision DenseNet121 trained on several public datasets including NIH ChestX-ray14
(https://github.com/mlmed/torchxrayvision).
The weights are downloaded from that project's GitHub releases and are not stored in this repository.
"""
import json
import sys
from pathlib import Path

import torch
import torchxrayvision as xrv

WEIGHTS = "densenet121-res224-all"
OUT = Path(__file__).resolve().parent.parent / "backend" / "xray"


class Exported(torch.nn.Module):
    """Scores for each condition, plus a 7x7 map of where in the picture each score came from."""

    def __init__(self, model, indices):
        super().__init__()
        self.model = model
        self.register_buffer("indices", torch.tensor(indices))
        self.register_buffer("thresholds", model.op_threshs[indices].float())

    def forward(self, x):
        features = torch.relu(self.model.features(x))
        probability = torch.sigmoid(self.model.classifier(features.mean(dim=(2, 3))))[:, self.indices]
        t = self.thresholds
        # Rescaled as the library does it, so that 0.5 is each condition's decision point.
        scores = torch.where(probability < t, probability / (2 * t), 1 - (1 - probability) / (2 * (1 - t)))
        weights = self.model.classifier.weight[self.indices]
        maps = torch.einsum("kc,chw->khw", weights, features[0])
        return scores[0], maps


def main():
    # The library draws its download bar with characters the Windows console cannot encode.
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
    model = xrv.models.DenseNet(weights=WEIGHTS).eval()
    indices = [i for i, name in enumerate(model.pathologies) if name]
    names = [model.pathologies[i].replace("_", " ") for i in indices]
    exported = Exported(model, indices).eval()

    OUT.mkdir(exist_ok=True)
    example = torch.zeros(1, 1, 224, 224)
    torch.onnx.export(
        exported, example, OUT / "chest.onnx",
        input_names=["image"], output_names=["scores", "maps"], opset_version=17, dynamo=False,
    )

    # The converted model must agree with the library's own answer.
    torch.manual_seed(0)
    probe = torch.rand(1, 1, 224, 224) * 2048 - 1024
    with torch.no_grad():
        difference = (model(probe)[0, indices] - exported(probe)[0]).abs().max().item()
    assert difference < 1e-4, f"export disagrees with the library by {difference}"

    (OUT / "chest.json").write_text(json.dumps({"weights": WEIGHTS, "conditions": names}, indent=2) + "\n")
    # A reference input and its answer, so the backend test can check the ONNX runtime too.
    with torch.no_grad():
        # Built from whole 0-255 pixel values, exactly as the backend receives them.
        ramp = (torch.round(torch.arange(224) / 223 * 255) / 255 * 2048 - 1024).repeat(224, 1)[None, None]
        reference = exported(ramp)[0]
    (OUT / "reference.json").write_text(json.dumps([round(v, 5) for v in reference.tolist()]) + "\n")
    print(f"Wrote {OUT / 'chest.onnx'} ({(OUT / 'chest.onnx').stat().st_size / 1e6:.0f} MB), {len(names)} conditions")


if __name__ == "__main__":
    main()
