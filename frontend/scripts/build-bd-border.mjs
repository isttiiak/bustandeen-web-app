// Builds the outline of Bangladesh that corrects the coarse zone map near the border (WEB-12):
// packages/core/src/bangladeshBorder.generated.ts. Run on demand with `npm run data:bd-border`; the output is
// checked in.
//
// Source: `geo-tz` (timezone-boundary-builder, from OpenStreetMap, ODbL 1.0): the zone Asia/Dhaka is Bangladesh
// with its territorial sea. It is read on a grid of 0.001 degrees (about 110 m), its edge is traced, and the trace is
// simplified by at most TOLERANCE_KM. The outline is a database derived from OpenStreetMap, so it stays under the
// ODbL and names its source (see NOTICE).
import { writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { fileURLToPath } from 'url';
import { find as findTz } from 'geo-tz';

const OUT = join(
  dirname(fileURLToPath(import.meta.url)),
  '../../packages/core/src/bangladeshBorder.generated.ts'
);
const TOLERANCE_KM = 0.2;
/** Specks smaller than this are left out; Dahagram (about 19 km2) stays. */
const MIN_RING_KM2 = 1;

// Thousandths of a degree, so every traced corner is a whole number and nothing is rounded.
const SOUTH = 20200;
const NORTH = 26800;
const WEST = 87900;
const EAST = 92900;
const W = EAST - WEST;
const H = NORTH - SOUTH;
const KM = 0.111195;
const COS = Math.cos((23.8 * Math.PI) / 180);

/** Blocks of 8 x 8 cells (about 0.7 km2, less than the smallest ring kept): when every cell on the four grid lines
 * around a block is on one side, the block is too, so only the blocks on the border are read cell by cell. */
const BLOCK = 8;
const inside = new Uint8Array(W * H);
const read = (y, x) => {
  const zone = findTz((SOUTH + y + 0.5) / 1000, (WEST + x + 0.5) / 1000)[0];
  inside[y * W + x] = zone === 'Asia/Dhaka' ? 1 : 0;
};
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x += y % BLOCK ? BLOCK : 1) read(y, x);
}
for (let top = 0; top < H; top += BLOCK) {
  for (let left = 0; left < W; left += BLOCK) {
    const bottom = top + BLOCK;
    const right = left + BLOCK;
    const first = inside[top * W + left];
    let mixed = bottom >= H || right >= W;
    for (let i = 0; i <= BLOCK && !mixed; i++) {
      mixed =
        inside[top * W + left + i] !== first ||
        inside[bottom * W + left + i] !== first ||
        inside[(top + i) * W + left] !== first ||
        inside[(top + i) * W + right] !== first;
    }
    for (let y = top + 1; y < Math.min(bottom, H); y++) {
      for (let x = left + 1; x < Math.min(right, W); x++) {
        if (mixed) read(y, x);
        else inside[y * W + x] = first;
      }
    }
  }
}

// The edges between inside and outside cells, each with Bangladesh on the same side, joined into rings.
const at = (y, x) => y >= 0 && x >= 0 && y < H && x < W && inside[y * W + x] === 1;
const id = (y, x) => y * (W + 1) + x;
const next = new Map();
const edge = (a, b) => (next.has(a) ? next.get(a).push(b) : next.set(a, [b]));
for (let y = 0; y < H; y++) {
  for (let x = 0; x < W; x++) {
    if (!at(y, x)) continue;
    if (!at(y - 1, x)) edge(id(y, x), id(y, x + 1));
    if (!at(y, x + 1)) edge(id(y, x + 1), id(y + 1, x + 1));
    if (!at(y + 1, x)) edge(id(y + 1, x + 1), id(y + 1, x));
    if (!at(y, x - 1)) edge(id(y + 1, x), id(y, x));
  }
}
const rings = [];
for (const start of next.keys()) {
  while (next.get(start).length) {
    const ring = [];
    let c = start;
    do {
      ring.push([WEST + (c % (W + 1)), SOUTH + Math.floor(c / (W + 1))]);
      c = next.get(c).pop();
    } while (c !== start);
    rings.push(ring);
  }
}

const areaKm2 = (ring) => {
  let sum = 0;
  ring.forEach(([x1, y1], i) => {
    const [x2, y2] = ring[(i + 1) % ring.length];
    sum += x1 * y2 - x2 * y1;
  });
  return (Math.abs(sum) / 2) * KM * KM * COS;
};

/** Douglas-Peucker on a closed ring, split at its first point and the point furthest from it. */
function simplify(open) {
  const p = [...open, open[0]].map(([x, y]) => [x * COS * KM, y * KM]);
  const last = p.length - 1;
  let far = 0;
  p.forEach((q, i) => {
    if (dist(q, p[0]) > dist(p[far], p[0])) far = i;
  });
  const keep = new Set([0, far]);
  const todo = [
    [0, far],
    [far, last],
  ];
  while (todo.length) {
    const [a, b] = todo.pop();
    let worst = TOLERANCE_KM;
    let split = -1;
    for (let i = a + 1; i < b; i++) {
      const d = toSegment(p[i], p[a], p[b]);
      if (d > worst) {
        worst = d;
        split = i;
      }
    }
    if (split >= 0) {
      keep.add(split);
      todo.push([a, split], [split, b]);
    }
  }
  return open.filter((_, i) => keep.has(i));
}
function dist(a, b) {
  return Math.hypot(a[0] - b[0], a[1] - b[1]);
}
function toSegment(q, a, b) {
  const dx = b[0] - a[0];
  const dy = b[1] - a[1];
  const len = dx * dx + dy * dy;
  const t = len ? Math.max(0, Math.min(1, ((q[0] - a[0]) * dx + (q[1] - a[1]) * dy) / len)) : 0;
  return dist(q, [a[0] + t * dx, a[1] + t * dy]);
}

const kept = rings
  .filter((r) => areaKm2(r) >= MIN_RING_KM2)
  .sort((a, b) => areaKm2(b) - areaKm2(a))
  .map(simplify);

/** Each point as its step from the one before: short numbers, a small file. */
const encode = (ring) => {
  let px = 0;
  let py = 0;
  return ring
    .map(([x, y]) => {
      const step = `${x - px},${y - py}`;
      px = x;
      py = y;
      return step;
    })
    .join(' ');
};

writeFileSync(
  OUT,
  `// Generated by frontend/scripts/build-bd-border.mjs (npm run data:bd-border). Do not edit.
//
// The outline of Bangladesh, with its territorial sea. Contains information from OpenStreetMap
// (c) OpenStreetMap contributors, https://www.openstreetmap.org/copyright, made available here under the Open
// Database License 1.0, https://opendatacommons.org/licenses/odbl/1-0/. This file is NOT under the MIT licence.
//
// One string per ring: "lng,lat" steps in thousandths of a degree, each from the point before.
// prettier-ignore
export const BANGLADESH_RINGS: readonly string[] = [
${kept.map((r) => `  '${encode(r)}',`).join('\n')}
];
`
);
process.stdout.write(
  `Rings: ${kept.length} of ${rings.length}, points: ${kept.reduce((n, r) => n + r.length, 0)}, ` +
    `left out: ${
      rings
        .filter((r) => areaKm2(r) < MIN_RING_KM2)
        .map((r) => areaKm2(r).toFixed(2))
        .join(' ') || 'none'
    } km2\n`
);
