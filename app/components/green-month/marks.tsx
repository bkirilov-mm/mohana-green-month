import type {SVGProps} from 'react';

/**
 * The campaign's own marks: fine-line botanical drawings in the text's colour, decorative (`aria-hidden`) - what they
 * stand by always says it in words.
 */
type MarkProps = SVGProps<SVGSVGElement>;

function Mark({children, ...props}: MarkProps) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.5}
      strokeLinecap="round"
      strokeLinejoin="round"
      {...props}
    >
      {children}
    </svg>
  );
}

export const LeafIcon = (props: MarkProps) => (
  <Mark {...props}>
    <path d="M5 19c0-8 5-14 15-15-1 10-7 15-15 15Z" />
    <path d="M5 19 13 11" />
  </Mark>
);

export const SproutIcon = (props: MarkProps) => (
  <Mark {...props}>
    <path d="M12 21v-9" />
    <path d="M12 12C12 7 9 4 4 4c0 5 3 8 8 8Z" />
    <path d="M12 14c0-4 3-7 8-7 0 4-3 7-8 7Z" />
  </Mark>
);

export const ParcelIcon = (props: MarkProps) => (
  <Mark {...props}>
    <path d="M3.5 7.5 12 3l8.5 4.5v9L12 21l-8.5-4.5v-9Z" />
    <path d="M3.5 7.5 12 12l8.5-4.5M12 12v9" />
  </Mark>
);

export const DropIcon = (props: MarkProps) => (
  <Mark {...props}>
    <path d="M12 3s6 6.5 6 11a6 6 0 0 1-12 0c0-4.5 6-11 6-11Z" />
    <path d="M9.5 14.5a2.5 2.5 0 0 0 2.5 2.5" />
  </Mark>
);

export const CheckIcon = (props: MarkProps) => (
  <Mark strokeWidth={2} {...props}>
    <path d="m5 12.5 4.5 4.5L19 7.5" />
  </Mark>
);

export const ArrowIcon = (props: MarkProps) => (
  <Mark {...props}>
    <path d="M4 12h15M13 6l6 6-6 6" />
  </Mark>
);

/** A large sprig for a section's corner: leaves along a curving stem. */
export const Sprig = (props: MarkProps) => (
  <svg aria-hidden="true" viewBox="0 0 120 200" fill="none" stroke="currentColor" strokeWidth={1.2} {...props}>
    <path d="M60 198C58 150 52 96 70 4" strokeLinecap="round" />
    {[
      [62, 170, -1],
      [60, 140, 1],
      [61, 110, -1],
      [63, 82, 1],
      [66, 56, -1],
      [69, 32, 1],
    ].map(([x, y, side]) => (
      <path
        key={y}
        d={`M${x} ${y}c${side * 10}-4 ${side * 26}-2 ${side * 36}-18c${-side * 14}-4 ${-side * 30} 0 ${-side * 36} 18Z`}
        strokeLinejoin="round"
      />
    ))}
  </svg>
);

/** A four-pointed sparkle: the holiday offers' star, in the marquee and on the seal. */
export const StarIcon = (props: MarkProps) => (
  <Mark {...props}>
    <path d="M12 2.5c.8 5 2.6 8.7 9.5 9.5-6.9.8-8.7 4.5-9.5 9.5-.8-5-2.6-8.7-9.5-9.5 6.9-.8 8.7-4.5 9.5-9.5Z" />
  </Mark>
);

/*
 * The holiday garland: fir boughs drawn for a section's top-left corner (mirrored for the right one), their needles
 * laid along each bough's curve, coral berries, a gilt star that twinkles and a bauble that sways on its thread. Drawn
 * once, here, from a few curves - so it stays a fine line in the campaign's hand at any size.
 */
type Point = [number, number];
type Curve = [Point, Point, Point, Point];

function at([p0, p1, p2, p3]: Curve, t: number): {point: Point; tangent: Point} {
  const u = 1 - t;
  const point: Point = [
    u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0],
    u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1],
  ];
  const dx = 3 * u * u * (p1[0] - p0[0]) + 6 * u * t * (p2[0] - p1[0]) + 3 * t * t * (p3[0] - p2[0]);
  const dy = 3 * u * u * (p1[1] - p0[1]) + 6 * u * t * (p2[1] - p1[1]) + 3 * t * t * (p3[1] - p2[1]);
  const length = Math.hypot(dx, dy) || 1;
  return {point, tangent: [dx / length, dy / length]};
}

const round = (value: number) => Math.round(value * 10) / 10;

/**
 * A bough's stem and its needles: pairs pointing back along it, shorter towards the tip - a long layer and a short,
 * wider one between them, so the bough reads full.
 */
function bough(curve: Curve, {count, length, spread}: {count: number; length: number; spread: number}) {
  const [p0, p1, p2, p3] = curve;
  const stem = `M${p0.join(' ')}C${p1.join(' ')} ${p2.join(' ')} ${p3.join(' ')}`;
  const layers: [string[], string[]] = [[], []];
  for (let index = 1; index < count; index++) {
    const t = index / count;
    const {point, tangent} = at(curve, t);
    const taper = 1 - 0.55 * t;
    for (const [layer, scale, widen] of [
      [0, index % 2 ? 1 : 0.84, 1],
      [1, 0.62, 1.45],
    ] as const) {
      const size = length * taper * scale;
      for (const side of [1, -1]) {
        const angle = Math.PI - side * spread * widen * (index % 3 === 0 ? 0.86 : 1);
        const cos = Math.cos(angle);
        const sin = Math.sin(angle);
        const direction: Point = [tangent[0] * cos - tangent[1] * sin, tangent[0] * sin + tangent[1] * cos];
        layers[layer].push(
          `M${round(point[0])} ${round(point[1])}l${round(direction[0] * size)} ${round(direction[1] * size)}`,
        );
      }
    }
  }
  return {stem, needles: layers[0].join(''), inner: layers[1].join('')};
}

const BOUGHS: Curve[] = [
  [
    [-12, 8],
    [90, 4],
    [200, 64],
    [318, 58],
  ],
  [
    [-8, 4],
    [18, 70],
    [20, 150],
    [44, 236],
  ],
  [
    [150, 34],
    [176, 62],
    [196, 96],
    [204, 132],
  ],
];
const DRAWN = BOUGHS.map((curve, index) =>
  bough(curve, index === 2 ? {count: 20, length: 17, spread: 0.62} : {count: 52, length: 26, spread: 0.58}),
);
const anchor = (curve: number, t: number) => at(BOUGHS[curve], t).point.map(round) as Point;
const BERRIES = [anchor(0, 0.28), anchor(0, 0.66), anchor(1, 0.42), anchor(2, 0.55)];
const STAR = anchor(0, 0.5);
const BAUBLE = anchor(0, 0.84);
const SMALL_BAUBLE = anchor(1, 0.74);

export function Garland(props: MarkProps) {
  return (
    <svg aria-hidden="true" viewBox="0 0 340 260" fill="none" strokeLinecap="round" {...props}>
      <g stroke="currentColor">
        {DRAWN.map(({stem, needles, inner}) => (
          <g key={stem}>
            <path d={stem} strokeWidth={2.4} />
            <path d={needles} strokeWidth={1.3} />
            <path d={inner} strokeWidth={1.1} stroke="var(--color-leaf-deep)" opacity={0.75} />
          </g>
        ))}
      </g>
      <g className="gm-garland-bauble" style={{transformOrigin: `${BAUBLE[0]}px ${BAUBLE[1]}px`}}>
        <path d={`M${BAUBLE[0]} ${BAUBLE[1]}v62`} stroke="var(--color-gilt)" strokeWidth={1} />
        <rect x={BAUBLE[0] - 5} y={BAUBLE[1] + 60} width={10} height={7} rx={1.5} fill="var(--color-gilt)" />
        <circle cx={BAUBLE[0]} cy={BAUBLE[1] + 84} r={18} fill="var(--color-highlight)" />
        <path
          d={`M${BAUBLE[0] - 17} ${BAUBLE[1] + 80}q17 7 34 0M${BAUBLE[0] - 16} ${BAUBLE[1] + 90}q16 7 32 0`}
          stroke="var(--color-gilt)"
          strokeWidth={1.2}
        />
        <circle cx={BAUBLE[0] - 7} cy={BAUBLE[1] + 76} r={3.5} fill="var(--color-cream)" opacity={0.7} />
      </g>
      <g
        className="gm-garland-bauble gm-garland-bauble-late"
        style={{transformOrigin: `${SMALL_BAUBLE[0]}px ${SMALL_BAUBLE[1]}px`}}
      >
        <path d={`M${SMALL_BAUBLE[0]} ${SMALL_BAUBLE[1]}h30v14`} stroke="var(--color-gilt)" strokeWidth={1} />
        <circle cx={SMALL_BAUBLE[0] + 30} cy={SMALL_BAUBLE[1] + 25} r={11} fill="var(--color-gilt)" />
        <circle cx={SMALL_BAUBLE[0] + 26} cy={SMALL_BAUBLE[1] + 21} r={2.5} fill="var(--color-cream)" opacity={0.75} />
      </g>
      <g className="gm-garland-star" style={{transformOrigin: `${STAR[0]}px ${STAR[1] + 40}px`}}>
        <path d={`M${STAR[0]} ${STAR[1]}v24`} stroke="var(--color-gilt)" strokeWidth={1} />
        <path
          transform={`translate(${STAR[0] - 16} ${STAR[1] + 24}) scale(1.35)`}
          d="M12 2.5c.8 5 2.6 8.7 9.5 9.5-6.9.8-8.7 4.5-9.5 9.5-.8-5-2.6-8.7-9.5-9.5 6.9-.8 8.7-4.5 9.5-9.5Z"
          fill="var(--color-gilt)"
        />
      </g>
      {BERRIES.map(([x, y]) => (
        <g key={`${x}-${y}`} fill="var(--color-highlight)">
          <circle cx={x} cy={y} r={5} />
          <circle cx={x + 8} cy={y + 4} r={4.2} />
          <circle cx={x + 1} cy={y + 9} r={3.8} />
          <circle cx={x - 1.5} cy={y - 1.5} r={1.4} fill="var(--color-cream)" opacity={0.8} />
        </g>
      ))}
    </svg>
  );
}
