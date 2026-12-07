const BINS = 20;
const HALF = 90;
const WIDTH = 600;

interface Props {
  scores: [number, 0 | 1][];
  threshold: number;
}

/** Held-out probabilities: records with the condition above the line, without it below. */
export default function ScoreChart({ scores, threshold }: Props) {
  const bins = Array.from({ length: BINS }, () => [0, 0]);
  for (const [p, actual] of scores) bins[Math.min(BINS - 1, Math.floor(p * BINS))][actual]++;
  const tallest = Math.max(...bins.flat());
  const step = WIDTH / BINS;

  return (
    <figure>
      <figcaption className="mb-2 flex flex-wrap gap-x-4 text-xs text-stone-600">
        <span>
          <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-[#e34948]" />
          has the condition (above)
        </span>
        <span>
          <span className="mr-1 inline-block h-2 w-2 rounded-sm bg-[#2a78d6]" />
          does not (below)
        </span>
      </figcaption>
      <svg
        viewBox={`0 0 ${WIDTH} ${HALF * 2 + 4}`}
        className="w-full"
        role="img"
        aria-label="How many records got each probability, split by whether they had the condition"
      >
        {bins.map(([without, withIt], i) => {
          const range = `${(i * 100) / BINS}–${((i + 1) * 100) / BINS}%`;
          const up = (withIt / tallest) * HALF;
          const down = (without / tallest) * HALF;
          return (
            <g key={i}>
              <rect x={i * step + 1} y={HALF - up} width={step - 2} height={up} rx="2" fill="#e34948">
                <title>{`${range}: ${withIt} with the condition`}</title>
              </rect>
              <rect x={i * step + 1} y={HALF + 2} width={step - 2} height={down} rx="2" fill="#2a78d6">
                <title>{`${range}: ${without} without it`}</title>
              </rect>
            </g>
          );
        })}
        <line x1="0" x2={WIDTH} y1={HALF + 1} y2={HALF + 1} stroke="#d6d3d1" />
        <line
          x1={threshold * WIDTH}
          x2={threshold * WIDTH}
          y1="0"
          y2={HALF * 2 + 4}
          stroke="#1c1917"
          strokeWidth="2"
          strokeDasharray="5 4"
        />
      </svg>
      <div className="mt-1 flex justify-between text-xs text-stone-500">
        <span>0%</span>
        <span>predicted probability</span>
        <span>100%</span>
      </div>
    </figure>
  );
}
