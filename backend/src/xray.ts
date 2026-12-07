// Chest X-ray analysis with the pretrained model that `npm run xray:setup` puts in backend/xray/.
import { existsSync, readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';
import type { InferenceSession } from 'onnxruntime-node';
import { XRAY_SIZE as SIZE, type Box, type Finding, type XrayInfo, type XrayResult } from '../../shared/types.ts';

const file = (name: string) => fileURLToPath(new URL(`../xray/${name}`, import.meta.url));
const available = existsSync(file('chest.onnx')) && existsSync(file('chest.json'));
const names: string[] = available ? JSON.parse(readFileSync(file('chest.json'), 'utf8')).conditions : [];

// Area under the ROC curve on 20% of NIH ChestX-ray14, as published for these weights:
// https://github.com/mlmed/torchxrayvision/blob/main/BENCHMARKS.md (updated 23 July 2023).
const PUBLISHED_AUC: Record<string, number> = {
  Atelectasis: 0.76, Cardiomegaly: 0.88, Consolidation: 0.77, Edema: 0.85, Effusion: 0.85, Emphysema: 0.73,
  Fibrosis: 0.72, Hernia: 0.91, Infiltration: 0.68, Mass: 0.8, Nodule: 0.69, 'Pleural Thickening': 0.74,
  Pneumonia: 0.71, Pneumothorax: 0.75,
};

export const xrayInfo: XrayInfo = {
  available,
  conditions: names.map((name) => ({ name, auc: PUBLISHED_AUC[name] ?? null })),
};

let session: Promise<InferenceSession> | null = null;
const runtime = () => createRequire(import.meta.url)('onnxruntime-node') as typeof import('onnxruntime-node');

/** Returns the pixels, or null if the text is not one grayscale image of the expected size. */
export function decodePixels(text: unknown): Buffer | null {
  if (typeof text !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(text)) return null;
  const pixels = Buffer.from(text, 'base64');
  return pixels.length === SIZE * SIZE ? pixels : null;
}

/**
 * The part of a 7x7 map around its strongest cell that stays above 70% of that peak,
 * as fractions of the picture.
 */
export function strongestRegion(map: ArrayLike<number>, side = 7): Box | null {
  let peak = 0;
  for (let i = 1; i < side * side; i++) if (map[i] > map[peak]) peak = i;
  if (map[peak] <= 0) return null;

  const seen = new Set([peak]);
  const queue = [peak];
  while (queue.length) {
    const cell = queue.pop()!;
    const x = cell % side;
    const y = Math.floor(cell / side);
    for (const [nx, ny] of [[x - 1, y], [x + 1, y], [x, y - 1], [x, y + 1]]) {
      const next = ny * side + nx;
      if (nx < 0 || ny < 0 || nx >= side || ny >= side || seen.has(next) || map[next] < 0.7 * map[peak]) continue;
      seen.add(next);
      queue.push(next);
    }
  }
  const xs = [...seen].map((c) => c % side);
  const ys = [...seen].map((c) => Math.floor(c / side));
  const [left, top] = [Math.min(...xs), Math.min(...ys)];
  return {
    x: left / side,
    y: top / side,
    width: (Math.max(...xs) - left + 1) / side,
    height: (Math.max(...ys) - top + 1) / side,
  };
}

function summarise(findings: Finding[]): string[] {
  const flagged = findings.filter((f) => f.score >= 50);
  const notes = flagged.length
    ? [
        `${flagged.length} of ${findings.length} conditions scored at or above the model's decision point. ` +
          `Highest: ${flagged[0].condition} (${flagged[0].score}).`,
        flagged[0].auc === null
          ? `No published test result for ${flagged[0].condition} on NIH data.`
          : `In published testing the model ranks a ${flagged[0].condition.toLowerCase()} case above a case ` +
            `without it ${Math.round(flagged[0].auc * 100)}% of the time.`,
      ]
    : [`No condition reached the model's decision point. This does not rule anything out.`];
  return [...notes, 'A score is not a probability. A radiologist must read the image.'];
}

export async function analyse(pixels: Buffer): Promise<XrayResult> {
  if (!available) throw new Error('The X-ray model is not installed');
  const started = performance.now();
  const { InferenceSession, Tensor } = runtime();
  session ??= InferenceSession.create(file('chest.onnx'));

  // The model expects intensities from -1024 to 1024.
  const input = Float32Array.from(pixels, (v) => (v / 255) * 2048 - 1024);
  const output = await (await session).run({ image: new Tensor('float32', input, [1, 1, SIZE, SIZE]) });
  const scores = output.scores.data as Float32Array;
  const maps = output.maps.data as Float32Array;
  const cells = maps.length / scores.length;

  const findings = names
    .map((condition, i): Finding => {
      const score = Math.round(scores[i] * 100);
      return {
        condition,
        score,
        auc: PUBLISHED_AUC[condition] ?? null,
        box: score >= 50 ? strongestRegion(maps.subarray(i * cells, (i + 1) * cells), Math.sqrt(cells)) : null,
      };
    })
    .sort((a, b) => b.score - a.score);

  return { findings, notes: summarise(findings), milliseconds: Math.round(performance.now() - started) };
}
