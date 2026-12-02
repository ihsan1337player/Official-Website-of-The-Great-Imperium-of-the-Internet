import { isVeteran, type VeteranCandidate } from '@/lib/veteran';

const MEDAL_HEIGHT_PX = 32;
// Fractions of the source image that contain the medal itself (the rest is transparent padding).
const IMAGE_SCALE = 0.914;
const MEDAL_LEFT = 0.239;
const MEDAL_TOP = 0.012;
const MEDAL_WIDTH = 0.465;

const imageSizePx = MEDAL_HEIGHT_PX / IMAGE_SCALE;

export function MedalImage({ height = MEDAL_HEIGHT_PX }: { height?: number }) {
  const size = height / IMAGE_SCALE;
  return (
    <span
      role="img"
      aria-label="Veteran medal"
      className="relative inline-block overflow-hidden"
      style={{ height, width: size * MEDAL_WIDTH }}
    >
      <img
        src="/Untitled_design_11.png"
        alt=""
        draggable={false}
        className="absolute max-w-none select-none"
        style={{
          width: size,
          height: size,
          left: -size * MEDAL_LEFT,
          top: -size * MEDAL_TOP,
        }}
      />
    </span>
  );
}

export function VeteranMedal({ member }: { member: VeteranCandidate }) {
  if (!isVeteran(member)) return null;

  return (
    <span
      role="img"
      aria-label="Veteran medal"
      title="Veteran"
      className="relative inline-block shrink-0 overflow-hidden align-middle"
      style={{ height: MEDAL_HEIGHT_PX, width: imageSizePx * MEDAL_WIDTH }}
    >
      <img
        src="/Untitled_design_11.png"
        alt=""
        draggable={false}
        className="absolute max-w-none select-none"
        style={{
          width: imageSizePx,
          height: imageSizePx,
          left: -imageSizePx * MEDAL_LEFT,
          top: -imageSizePx * MEDAL_TOP,
        }}
      />
    </span>
  );
}
