import { useMemo } from 'react';
import type { Box } from '../../../shared/types';
import { pixelsToDataUrl } from '../xrayImage';

/** The picture as the model saw it, with the region behind one condition outlined. */
export default function XrayPicture({ pixels, box, label }: { pixels: string; box?: Box | null; label?: string }) {
  const src = useMemo(() => pixelsToDataUrl(pixels), [pixels]);
  return (
    <div className="relative overflow-hidden rounded-xl bg-black">
      <img src={src} alt="The X-ray as the model sees it" className="block aspect-square w-full" />
      {box && (
        <div
          role="img"
          aria-label={`Area behind the ${label} score`}
          className="absolute rounded border-2 border-[#e34948] bg-[#e34948]/10"
          style={{
            left: `${box.x * 100}%`,
            top: `${box.y * 100}%`,
            width: `${box.width * 100}%`,
            height: `${box.height * 100}%`,
          }}
        />
      )}
    </div>
  );
}
