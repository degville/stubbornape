/**
 * Build-time 1980s vector wireframe generator (Asteroids / Battlezone / Elite).
 * Projects stark 3D vertex/edge meshes into compact inline SVGs with zero runtime JS.
 */

type Vec3 = [number, number, number];
type Vec2 = [number, number];
type Edge = [number, number];

interface Camera {
  cx: number;
  cy: number;
  scale: number;
  dist: number;
  rx?: number;
  ry?: number;
  rz?: number;
}

const VIEW_W = 180;
const VIEW_H = 120;

function round1(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

function rotatePoint([x, y, z]: Vec3, rx = 0, ry = 0, rz = 0): Vec3 {
  let nx = x;
  let ny = y;
  let nz = z;

  if (ry !== 0) {
    const c = Math.cos(ry);
    const s = Math.sin(ry);
    [nx, nz] = [nx * c + nz * s, -nx * s + nz * c];
  }
  if (rx !== 0) {
    const c = Math.cos(rx);
    const s = Math.sin(rx);
    [ny, nz] = [ny * c - nz * s, ny * s + nz * c];
  }
  if (rz !== 0) {
    const c = Math.cos(rz);
    const s = Math.sin(rz);
    [nx, ny] = [nx * c - ny * s, nx * s + ny * c];
  }
  return [nx, ny, nz];
}

function project(pt: Vec3, cam: Camera): Vec2 {
  const [x, y, z] = rotatePoint(pt, cam.rx, cam.ry, cam.rz);
  const f = cam.scale / (cam.dist + z);
  return [cam.cx + x * f, cam.cy - y * f];
}

function segmentsPath(pts: Vec3[], edges: Edge[], cam: Camera): string {
  const projected = pts.map((p) => project(p, cam));
  return edges
    .map(([a, b]) => {
      const [x1, y1] = projected[a];
      const [x2, y2] = projected[b];
      return `M${round1(x1)} ${round1(y1)}L${round1(x2)} ${round1(y2)}`;
    })
    .join('');
}

function polylinePath(pts: Vec3[], cam: Camera): string {
  return pts
    .map((p, i) => {
      const [x, y] = project(p, cam);
      return `${i === 0 ? 'M' : 'L'}${round1(x)} ${round1(y)}`;
    })
    .join('');
}

function wrapSvg(label: string, layers: string[]): string {
  return `<svg class="vector-art" viewBox="0 0 ${VIEW_W} ${VIEW_H}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${layers.join('')}</svg>`;
}

function diamondAt([x, y]: Vec2, r: number): string {
  return `M${round1(x)} ${round1(y - r)}L${round1(x + r)} ${round1(y)}L${round1(x)} ${round1(y + r)}L${round1(x - r)} ${round1(y)}Z`;
}

/**
 * #012 Obsidian: open 3D wireframe octahedron (6 verts, 12 edges) with
 * 3 cyan hub diamonds and 2 internal core links.
 */
function buildGraphSvg(): string {
  const verts: Vec3[] = [
    [0, 1.15, 0],   // 0 top
    [0, -1.15, 0],  // 1 bottom
    [1.15, 0, 0],   // 2 right
    [-1.15, 0, 0],  // 3 left
    [0, 0, 1.15],   // 4 front
    [0, 0, -1.15],  // 5 back
  ];
  const edges: Edge[] = [
    [0, 2], [0, 3], [0, 4], [0, 5],
    [1, 2], [1, 3], [1, 4], [1, 5],
    [2, 4], [4, 3], [3, 5], [5, 2],
  ];
  const cam: Camera = {
    cx: 90,
    cy: 60,
    scale: 175,
    dist: 4.0,
    rx: 0.36,
    ry: 0.58,
    rz: 0.14,
  };

  const hubIds = [0, 2, 3];
  const hubEdges: Edge[] = [
    [0, 2],
    [2, 3],
  ];
  const hubNodes = hubIds.map((id) => diamondAt(project(verts[id], cam), 3.4)).join('');

  return wrapSvg('Wireframe octahedron graph', [
    `<path class="vec-primary" d="${segmentsPath(verts, edges, cam)}"/>`,
    `<path class="vec-accent" d="${segmentsPath(verts, hubEdges, cam)}${hubNodes}"/>`,
  ]);
}

/**
 * #013 EmissionControl2: 3 receding angular low-poly wave ridges with
 * 3 small cyan diamond grains floating above the central peak.
 */
function buildGranularSvg(): string {
  const cam: Camera = {
    cx: 90,
    cy: 76,
    scale: 162,
    dist: 4.1,
    rx: 0.42,
    ry: -0.2,
  };

  const ridges: Vec3[][] = [
    [[-2.0, 0, -1.0], [-1.25, 0.22, -1.0], [-0.55, 0.08, -1.0], [0.0, 1.05, -1.0], [0.6, 0.25, -1.0], [1.25, 0.52, -1.0], [2.0, 0, -1.0]],
    [[-2.0, 0, 0.0],  [-1.35, 0.08, 0.0],  [-0.7, 0.62, 0.0],   [-0.1, 1.38, 0.0], [0.48, 0.38, 0.0], [1.2, 0.72, 0.0],  [2.0, 0, 0.0]],
    [[-2.0, 0, 1.0],  [-1.2, 0.14, 1.0],   [-0.45, 0.44, 1.0],  [0.12, 0.92, 1.0], [0.75, 0.12, 1.0], [1.35, 0.28, 1.0], [2.0, 0, 1.0]],
  ];

  const grains: Array<{ p: Vec3; r: number }> = [
    { p: [-0.65, 1.48, -0.15], r: 2.6 },
    { p: [0.02, 1.88, 0.0], r: 3.1 },
    { p: [0.62, 1.34, 0.15], r: 2.4 },
  ];

  return wrapSvg('Wireframe wave ridges', [
    `<path class="vec-primary" d="${ridges.map((r) => polylinePath(r, cam)).join('')}"/>`,
    `<path class="vec-accent" d="${grains.map((g) => diamondAt(project(g.p, cam), g.r)).join('')}"/>`,
  ]);
}

/**
 * #014 Chess-TUI: 4-sided square-prism wireframe rook with corner battlements
 * and a single crisp cyan vector move arrow from the base.
 */
function buildChessSvg(): string {
  const cam: Camera = {
    cx: 86,
    cy: 88,
    scale: 170,
    dist: 4.3,
    rx: 0.38,
    ry: 0.56,
  };

  const sq = (half: number, y: number): Vec3[] => [
    [-half, y, -half],
    [half, y, -half],
    [half, y, half],
    [-half, y, half],
  ];

  const rings = [
    sq(0.56, 0),    // base bottom
    sq(0.52, 0.22), // base step
    sq(0.32, 0.34), // shaft bottom
    sq(0.28, 1.08), // shaft top
    sq(0.46, 1.24), // crown bottom
    sq(0.46, 1.54), // crown top
  ];

  const verts: Vec3[] = [];
  const edges: Edge[] = [];
  const offs: number[] = [];

  for (const r of rings) {
    const off = verts.length;
    offs.push(off);
    verts.push(...r);
    for (let i = 0; i < 4; i++) {
      edges.push([off + i, off + ((i + 1) % 4)]);
    }
  }
  for (let ri = 0; ri < rings.length - 1; ri++) {
    for (let i = 0; i < 4; i++) {
      edges.push([offs[ri] + i, offs[ri + 1] + i]);
    }
  }

  // Four simple raised corner battlements on the crown
  const crownTop = offs[rings.length - 1];
  const m = 0.46;
  const mh = 1.76;
  const battlementOff = verts.length;
  verts.push([-m, mh, -m], [m, mh, -m], [m, mh, m], [-m, mh, m]);
  for (let i = 0; i < 4; i++) {
    edges.push([crownTop + i, battlementOff + i]);
  }
  // Connect top cap edges so the 4 crenellations read clearly
  const notch = (a: Vec3, b: Vec3): [Vec3, Vec3] => [
    [a[0] + (b[0] - a[0]) * 0.28, mh, a[2] + (b[2] - a[2]) * 0.28],
    [a[0] + (b[0] - a[0]) * 0.72, mh, a[2] + (b[2] - a[2]) * 0.72],
  ];
  for (let i = 0; i < 4; i++) {
    const next = (i + 1) % 4;
    const [p1, p2] = notch(rings[5][i], rings[5][next]);
    const c1 = verts.push(p1) - 1;
    const c2 = verts.push(p2) - 1;
    const d1 = verts.push([p1[0], 1.54, p1[2]]) - 1;
    const d2 = verts.push([p2[0], 1.54, p2[2]]) - 1;
    edges.push(
      [battlementOff + i, c1], [c1, d1],
      [battlementOff + next, c2], [c2, d2],
    );
  }

  const moveStart = project([0.56, 0.02, 0.0], cam);
  const moveEnd = project([1.45, 0.02, 0.0], cam);
  const movePath = `M${round1(moveStart[0])} ${round1(moveStart[1])}L${round1(moveEnd[0])} ${round1(moveEnd[1])}${diamondAt(moveEnd, 3.6)}`;

  return wrapSvg('Wireframe chess rook', [
    `<path class="vec-primary" d="${segmentsPath(verts, edges, cam)}"/>`,
    `<path class="vec-accent" d="${movePath}"/>`,
  ]);
}

const VECTOR_BUILDERS: Record<string, () => string> = {
  graph: buildGraphSvg,
  granular: buildGranularSvg,
  chess: buildChessSvg,
};

/**
 * Returns an inline 80s wireframe SVG for keys that have a vector prototype,
 * or null to fall back to the existing ASCII spot illustration.
 */
export function getVectorArt(key: string): string | null {
  const build = VECTOR_BUILDERS[key];
  return build ? build() : null;
}
