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

function polylinePath(pts: Vec3[], cam: Camera, closed = false): string {
  const cmds = pts.map((p, i) => {
    const [x, y] = project(p, cam);
    return `${i === 0 ? 'M' : 'L'}${round1(x)} ${round1(y)}`;
  });
  if (closed) cmds.push('Z');
  return cmds.join('');
}

function wrapSvg(label: string, layers: string[]): string {
  return `<svg class="vector-art" viewBox="0 0 ${VIEW_W} ${VIEW_H}" role="img" aria-label="${label}" xmlns="http://www.w3.org/2000/svg">${layers.join('')}</svg>`;
}

function diamondAt([x, y]: Vec2, r: number): string {
  return `M${round1(x)} ${round1(y - r)}L${round1(x + r)} ${round1(y)}L${round1(x)} ${round1(y + r)}L${round1(x - r)} ${round1(y)}Z`;
}

function boxMesh(
  cx: number,
  cy: number,
  cz: number,
  hw: number,
  hh: number,
  hd: number
): { verts: Vec3[]; edges: Edge[] } {
  const verts: Vec3[] = [
    [cx - hw, cy - hh, cz - hd],
    [cx + hw, cy - hh, cz - hd],
    [cx + hw, cy + hh, cz - hd],
    [cx - hw, cy + hh, cz - hd],
    [cx - hw, cy - hh, cz + hd],
    [cx + hw, cy - hh, cz + hd],
    [cx + hw, cy + hh, cz + hd],
    [cx - hw, cy + hh, cz + hd],
  ];
  const edges: Edge[] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  return { verts, edges };
}

function ringVerts(radius: number, y: number, sides: number, cx = 0, cz = 0, phase = 0): Vec3[] {
  return Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2 + phase;
    return [cx + Math.cos(a) * radius, y, cz + Math.sin(a) * radius];
  });
}

function mergeMeshes(meshes: Array<{ verts: Vec3[]; edges: Edge[] }>): { verts: Vec3[]; edges: Edge[] } {
  const verts: Vec3[] = [];
  const edges: Edge[] = [];
  for (const m of meshes) {
    const off = verts.length;
    verts.push(...m.verts);
    for (const [a, b] of m.edges) edges.push([off + a, off + b]);
  }
  return { verts, edges };
}

/**
 * #001 MBSE BBS: tilted wireframe CRT terminal + cyan >_ prompt.
 */
function buildBbsSvg(): string {
  const cam: Camera = { cx: 90, cy: 62, scale: 185, dist: 4.4, rx: 0.2, ry: -0.44 };
  const cabinet = boxMesh(0, 0.1, 0, 1.05, 0.78, 0.78);
  const base = boxMesh(0, -0.82, 0.12, 0.92, 0.14, 0.56);
  const screen: Vec3[] = [
    [-0.82, -0.48, 0.8],
    [0.82, -0.48, 0.8],
    [0.82, 0.66, 0.8],
    [-0.82, 0.66, 0.8],
  ];
  const promptCaret: Vec3[] = [
    [-0.54, 0.22, 0.82],
    [-0.3, 0.08, 0.82],
    [-0.54, -0.06, 0.82],
  ];
  const promptCursor: Vec3[] = [
    [-0.14, -0.08, 0.82],
    [0.16, -0.08, 0.82],
  ];
  const mesh = mergeMeshes([cabinet, base]);
  return wrapSvg('Wireframe CRT terminal', [
    `<path class="vec-primary" d="${segmentsPath(mesh.verts, mesh.edges, cam)}${polylinePath(screen, cam, true)}"/>`,
    `<path class="vec-accent" d="${polylinePath(promptCaret, cam)}${polylinePath(promptCursor, cam)}"/>`,
  ]);
}

/**
 * #002 VCV Rack 2: two angled Eurorack module prisms with knobs + sweeping cyan patch cable.
 */
function buildModularSvg(): string {
  const cam: Camera = { cx: 90, cy: 60, scale: 182, dist: 4.5, rx: 0.22, ry: -0.42 };
  const modL = boxMesh(-0.68, 0, 0, 0.52, 0.95, 0.28);
  const modR = boxMesh(0.68, 0, 0, 0.52, 0.95, 0.28);
  const mesh = mergeMeshes([modL, modR]);

  const knobs = [
    [-0.68, 0.52, 0.3], [-0.68, 0.08, 0.3], [-0.68, -0.44, 0.3],
    [0.68, 0.52, 0.3], [0.68, 0.08, 0.3], [0.68, -0.44, 0.3],
  ] as Vec3[];
  const knobPath = knobs.map((p) => diamondAt(project(p, cam), 5.2)).join('');

  const p0 = project([-0.68, -0.44, 0.32], cam);
  const p1 = project([0.68, 0.08, 0.32], cam);
  const midX = (p0[0] + p1[0]) / 2;
  const midY = Math.max(p0[1], p1[1]) + 34;
  const cable = `M${round1(p0[0])} ${round1(p0[1])}Q${round1(midX)} ${round1(midY)} ${round1(p1[0])} ${round1(p1[1])}`;

  return wrapSvg('Wireframe modular synth patch', [
    `<path class="vec-primary" d="${segmentsPath(mesh.verts, mesh.edges, cam)}${knobPath}"/>`,
    `<path class="vec-accent" d="${cable}${diamondAt(p0, 2.8)}${diamondAt(p1, 2.8)}"/>`,
  ]);
}

/**
 * #003 Diskgraph: 4 extruded 3D wireframe I/O bars + cyan peak-hold polyline.
 */
function buildDiskgraphSvg(): string {
  const cam: Camera = { cx: 90, cy: 78, scale: 175, dist: 4.5, rx: 0.26, ry: -0.36 };
  const heights = [0.55, 1.32, 0.88, 1.64];
  const xs = [-1.08, -0.36, 0.36, 1.08];
  const bars = heights.map((h, i) => boxMesh(xs[i], h / 2, 0, 0.24, h / 2, 0.24));
  const mesh = mergeMeshes(bars);
  const peaks: Vec3[] = heights.map((h, i) => [xs[i], h + 0.24, 0.26]);

  return wrapSvg('Wireframe storage I/O bar chart', [
    `<path class="vec-primary" d="${segmentsPath(mesh.verts, mesh.edges, cam)}"/>`,
    `<path class="vec-accent" d="${polylinePath(peaks, cam)}${peaks.map((p) => diamondAt(project(p, cam), 2.5)).join('')}"/>`,
  ]);
}

/**
 * #004 Bombadillo: 3 receding nested perspective frames + corner depth rays + cyan centre diamond.
 */
function buildGopherSvg(): string {
  const cam: Camera = { cx: 90, cy: 60, scale: 168, dist: 4.1, rx: 0.08, ry: -0.22 };
  const frame = (hw: number, hh: number, z: number): Vec3[] => [
    [-hw, -hh, z], [hw, -hh, z], [hw, hh, z], [-hw, hh, z],
  ];
  const f0 = frame(1.42, 0.96, -1.0);
  const f1 = frame(1.06, 0.72, 0.1);
  const f2 = frame(0.7, 0.48, 1.2);
  const rays = [0, 1, 2, 3].map((i) => polylinePath([f0[i], f2[i]], cam)).join('');
  const centre = project([0, 0, 1.2], cam);

  return wrapSvg('Wireframe Gopher tunnel', [
    `<path class="vec-primary" d="${polylinePath(f0, cam, true)}${polylinePath(f1, cam, true)}${polylinePath(f2, cam, true)}${rays}"/>`,
    `<path class="vec-accent" d="${diamondAt(centre, 5.4)}"/>`,
  ]);
}

/**
 * #005 ASCII Patrol: 3D wireframe lunar buggy on a jagged ridge line + cyan shot diamond.
 */
function buildArcadeSvg(): string {
  const cam: Camera = { cx: 90, cy: 68, scale: 168, dist: 4.4, rx: 0.16, ry: -0.28 };
  const hull = boxMesh(-0.18, 0.34, 0, 0.62, 0.18, 0.32);
  const cabin = boxMesh(-0.08, 0.64, 0, 0.28, 0.14, 0.22);
  const mesh = mergeMeshes([hull, cabin]);

  const wheelPos: Vec3[] = [
    [-0.58, 0.1, 0.34], [0.22, 0.1, 0.34],
    [-0.58, 0.1, -0.34], [0.22, 0.1, -0.34],
  ];
  const wheels = wheelPos.map((p) => diamondAt(project(p, cam), 5.0)).join('');
  const ridge: Vec3[] = [
    [-1.95, -0.18, -0.3], [-1.2, 0.02, -0.3], [-0.55, -0.12, -0.3],
    [0.25, -0.05, -0.3], [0.9, -0.32, -0.3], [1.45, -0.02, -0.3], [1.95, -0.16, -0.3],
  ];
  const shot = project([0.95, 0.92, 0.1], cam);
  const gun = project([0.38, 0.56, 0.0], cam);

  return wrapSvg('Wireframe lunar rover', [
    `<path class="vec-primary" d="${segmentsPath(mesh.verts, mesh.edges, cam)}${wheels}${polylinePath(ridge, cam)}"/>`,
    `<path class="vec-accent" d="M${round1(gun[0])} ${round1(gun[1])}L${round1(shot[0])} ${round1(shot[1])}${diamondAt(shot, 4.2)}"/>`,
  ]);
}

/**
 * #006 NovelWriter: open 3D wireframe book/manuscript + cyan chapter marker.
 */
function buildManuscriptSvg(): string {
  const cam: Camera = { cx: 90, cy: 62, scale: 178, dist: 4.3, rx: 0.58, ry: -0.28 };
  const pageL: Vec3[] = [
    [0, -0.04, -0.92], [-1.28, 0.24, -0.92], [-1.28, 0.24, 0.92], [0, -0.04, 0.92],
  ];
  const pageR: Vec3[] = [
    [0, -0.04, -0.92], [1.28, 0.24, -0.92], [1.28, 0.24, 0.92], [0, -0.04, 0.92],
  ];
  const spineLo: Vec3[] = [[0, -0.24, -0.92], [0, -0.24, 0.92]];
  const coverL: Vec3[] = [[-1.34, 0.06, -0.92], [-1.34, 0.06, 0.92]];
  const coverR: Vec3[] = [[1.34, 0.06, -0.92], [1.34, 0.06, 0.92]];

  const markLine: Vec3[] = [
    [0.34, 0.14, -0.58], [0.96, 0.24, -0.58],
  ];
  const ribbon: Vec3[] = [
    [-0.08, -0.02, 0.9], [-0.08, -0.18, 1.24], [0.06, -0.12, 1.1], [0.16, -0.22, 1.26], [0.14, -0.02, 0.9],
  ];

  return wrapSvg('Wireframe open manuscript', [
    `<path class="vec-primary" d="${polylinePath(pageL, cam, true)}${polylinePath(pageR, cam, true)}${polylinePath(spineLo, cam)}${polylinePath(coverL, cam)}${polylinePath(coverR, cam)}${polylinePath([pageL[1], coverL[0]], cam)}${polylinePath([pageL[2], coverL[1]], cam)}${polylinePath([pageR[1], coverR[0]], cam)}${polylinePath([pageR[2], coverR[1]], cam)}"/>`,
    `<path class="vec-accent" d="${polylinePath(markLine, cam)}${polylinePath(ribbon, cam)}"/>`,
  ]);
}

/**
 * #007 Newsboat: 3D wireframe parabolic antenna dish + 3 expanding cyan signal arcs.
 */
function buildRssSvg(): string {
  const cam: Camera = { cx: 76, cy: 68, scale: 175, dist: 4.3, rx: 0.26, ry: -0.34 };
  const dishRim = ringVerts(0.84, 0.2, 8, -0.18, 0, Math.PI / 8).map(([x, y, z]) => [x * 0.52 - 0.18, z * 0.92 + 0.1, y] as Vec3);
  const dishBase: Vec3 = [-0.62, 0.08, 0];
  const spokes = dishRim.map((v) => polylinePath([dishBase, v], cam)).join('');
  const feedTip: Vec3 = [0.22, 0.26, 0.1];
  const feedArm = polylinePath([dishBase, feedTip], cam);
  const mast = polylinePath([[-0.62, 0.08, 0], [-0.62, -0.82, 0], [-1.02, -0.96, 0]], cam);
  const mastFoot = polylinePath([[-0.62, -0.82, 0], [-0.22, -0.96, 0]], cam);

  const tip = project(feedTip, cam);
  const arc = (r: number) =>
    `M${round1(tip[0] + r * 0.55)} ${round1(tip[1] - r * 0.82)}A${r} ${r} 0 0 1 ${round1(tip[0] + r * 0.55)} ${round1(tip[1] + r * 0.82)}`;

  return wrapSvg('Wireframe RSS dish antenna', [
    `<path class="vec-primary" d="${polylinePath(dishRim, cam, true)}${spokes}${feedArm}${mast}${mastFoot}"/>`,
    `<path class="vec-accent" d="${diamondAt(tip, 3.0)}${arc(16)}${arc(29)}${arc(42)}"/>`,
  ]);
}

/**
 * #008 KnobKraft Orm: tilted 3D wireframe synth wedge + keys + cyan SysEx vector.
 */
function buildSysexSvg(): string {
  const cam: Camera = { cx: 90, cy: 66, scale: 185, dist: 4.4, rx: 0.48, ry: -0.32 };
  const verts: Vec3[] = [
    [-1.25, -0.22, -0.62], [1.25, -0.22, -0.62], [1.25, 0.34, -0.62], [-1.25, 0.34, -0.62], // back
    [-1.25, -0.22, 0.62],  [1.25, -0.22, 0.62],  [1.25, 0.04, 0.62],  [-1.25, 0.04, 0.62],  // front
  ];
  const edges: Edge[] = [
    [0, 1], [1, 2], [2, 3], [3, 0],
    [4, 5], [5, 6], [6, 7], [7, 4],
    [0, 4], [1, 5], [2, 6], [3, 7],
  ];
  // Key divider lines across the sloped front keyboard plane
  const keys = [-0.75, -0.25, 0.25, 0.75]
    .map((x) => polylinePath([[x, 0.04, 0.62], [x, 0.22, -0.05]], cam))
    .join('');
  const splitLine = polylinePath([[-1.25, 0.22, -0.05], [1.25, 0.22, -0.05]], cam);

  const p0 = project([-0.55, 0.34, -0.45], cam);
  const p1 = project([0.0, 0.92, -0.52], cam);
  const p2 = project([0.65, 0.56, -0.45], cam);

  return wrapSvg('Wireframe hardware synthesizer', [
    `<path class="vec-primary" d="${segmentsPath(verts, edges, cam)}${splitLine}${keys}"/>`,
    `<path class="vec-accent" d="M${round1(p0[0])} ${round1(p0[1])}L${round1(p1[0])} ${round1(p1[1])}L${round1(p2[0])} ${round1(p2[1])}${diamondAt(p1, 3.6)}"/>`,
  ]);
}

/**
 * #009 Shaarli: open 3D wireframe card-index box with staggered tabs + cyan bookmark diamond.
 */
function buildBookmarksSvg(): string {
  const cam: Camera = { cx: 90, cy: 66, scale: 178, dist: 4.4, rx: 0.44, ry: -0.48 };
  const tray = boxMesh(0, -0.22, 0, 0.96, 0.34, 0.88);
  const card = (z: number, h: number): Vec3[] => [
    [-0.84, -0.1, z], [0.84, -0.1, z], [0.84, h, z], [-0.84, h, z],
  ];
  const cards = [card(-0.48, 0.62), card(-0.08, 0.52), card(0.32, 0.44)]
    .map((c) => polylinePath(c, cam, true))
    .join('');
  const tagPt = project([0.42, 0.62, -0.48], cam);
  const tab: Vec3[] = [[0.2, 0.62, -0.48], [0.64, 0.62, -0.48], [0.56, 0.84, -0.48], [0.28, 0.84, -0.48]];

  return wrapSvg('Wireframe bookmark card index', [
    `<path class="vec-primary" d="${segmentsPath(tray.verts, tray.edges, cam)}${cards}"/>`,
    `<path class="vec-accent" d="${polylinePath(tab, cam, true)}${diamondAt([tagPt[0], tagPt[1] - 12], 3.0)}"/>`,
  ]);
}

/**
 * #010 Godot 4: tilted 3D cube-within-cube wireframe + cyan inner cube & node connectors.
 */
function buildEngineSvg(): string {
  const cam: Camera = { cx: 90, cy: 60, scale: 185, dist: 4.2, rx: 0.42, ry: 0.54, rz: 0.12 };
  const outer = boxMesh(0, 0, 0, 0.92, 0.92, 0.92);
  const inner = boxMesh(0, 0, 0, 0.42, 0.42, 0.42);
  const links = outer.verts.slice(0, 4).map((v, i) => polylinePath([v, inner.verts[i]], cam)).join('');

  return wrapSvg('Wireframe 3D game engine tesseract', [
    `<path class="vec-primary" d="${segmentsPath(outer.verts, outer.edges, cam)}"/>`,
    `<path class="vec-accent" d="${segmentsPath(inner.verts, inner.edges, cam)}${links}"/>`,
  ]);
}

/**
 * #011 Durdraw: tilted wireframe canvas frame with 2 extruded voxel blocks + cyan stylus vector.
 */
function buildAnsiDrawSvg(): string {
  const cam: Camera = { cx: 90, cy: 62, scale: 178, dist: 4.4, rx: 0.46, ry: -0.36 };
  const frame: Vec3[] = [
    [-1.25, -0.02, -0.78], [1.25, -0.02, -0.78], [1.25, -0.02, 0.78], [-1.25, -0.02, 0.78],
  ];
  const v1 = boxMesh(-0.56, 0.24, 0.12, 0.26, 0.24, 0.26);
  const v2 = boxMesh(0.18, 0.44, -0.18, 0.26, 0.44, 0.26);
  const mesh = mergeMeshes([v1, v2]);
  const stylusTip = project([0.62, 0.02, 0.34], cam);
  const stylusTop = project([1.18, 1.05, 0.42], cam);

  return wrapSvg('Wireframe ANSI drawing canvas', [
    `<path class="vec-primary" d="${polylinePath(frame, cam, true)}${segmentsPath(mesh.verts, mesh.edges, cam)}"/>`,
    `<path class="vec-accent" d="M${round1(stylusTop[0])} ${round1(stylusTop[1])}L${round1(stylusTip[0])} ${round1(stylusTip[1])}${diamondAt(stylusTip, 3.8)}"/>`,
  ]);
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

/**
 * #015 Eureka: Doom-style wireframe sector hallway + cyan linedef vector.
 */
function buildWadSvg(): string {
  const cam: Camera = { cx: 90, cy: 60, scale: 170, dist: 3.9, rx: 0.06, ry: -0.18 };
  const octRoom = (w: number, h: number, z: number): Vec3[] => [
    [-w * 0.55, -h, z], [w * 0.55, -h, z], [w, -h * 0.35, z], [w, h * 0.65, z],
    [w * 0.55, h, z], [-w * 0.55, h, z], [-w, h * 0.65, z], [-w, -h * 0.35, z],
  ];
  const outer = octRoom(1.42, 0.96, -1.0);
  const inner = octRoom(0.68, 0.46, 1.1);
  const rays = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => polylinePath([outer[i], inner[i]], cam)).join('');
  const door: Vec3[] = [[-0.24, -0.46, 1.1], [-0.24, 0.14, 1.1], [0.24, 0.14, 1.1], [0.24, -0.46, 1.1]];

  return wrapSvg('Wireframe Doom WAD sector hallway', [
    `<path class="vec-primary" d="${polylinePath(outer, cam, true)}${polylinePath(inner, cam, true)}${rays}"/>`,
    `<path class="vec-accent" d="${polylinePath(door, cam)}"/>`,
  ]);
}

/**
 * #016 Music Radar: tilted concentric octagonal wireframe disc + cyan radial sweep & ping diamond.
 */
function buildRadarSvg(): string {
  const cam: Camera = { cx: 90, cy: 60, scale: 178, dist: 4.1, rx: 0.68, ry: -0.18 };
  const outer = ringVerts(1.25, 0, 8, 0, 0, Math.PI / 8);
  const inner = ringVerts(0.66, 0, 8, 0, 0, Math.PI / 8);
  const centre = project([0, 0, 0], cam);
  const ping = project([0.62, 0.02, -0.48], cam);

  return wrapSvg('Wireframe audio radar sweep', [
    `<path class="vec-primary" d="${polylinePath(outer, cam, true)}${polylinePath(inner, cam, true)}"/>`,
    `<path class="vec-accent" d="M${round1(centre[0])} ${round1(centre[1])}L${round1(ping[0])} ${round1(ping[1])}${diamondAt(centre, 2.4)}${diamondAt(ping, 4.4)}"/>`,
  ]);
}

/**
 * Board/fallback: craft (bevelled prism + cyan cut line).
 */
function buildCraftSvg(): string {
  const cam: Camera = { cx: 90, cy: 60, scale: 178, dist: 4.2, rx: 0.38, ry: 0.56 };
  const m = boxMesh(0, 0, 0, 0.96, 0.62, 0.72);
  const cut: Vec3[] = [[-0.96, 0.62, 0.72], [0.96, -0.62, 0.72]];
  return wrapSvg('Wireframe bevelled block', [
    `<path class="vec-primary" d="${segmentsPath(m.verts, m.edges, cam)}"/>`,
    `<path class="vec-accent" d="${polylinePath(cut, cam)}${diamondAt(project([0, 0, 0.72], cam), 3.6)}"/>`,
  ]);
}

/**
 * Board/fallback: tools (hexagonal nut/ring prism + cyan inner bore).
 */
function buildToolsSvg(): string {
  const cam: Camera = { cx: 90, cy: 60, scale: 178, dist: 4.2, rx: 0.44, ry: -0.44 };
  const outerTop = ringVerts(1.05, 0.34, 6);
  const outerBot = ringVerts(1.05, -0.34, 6);
  const innerTop = ringVerts(0.52, 0.34, 6);
  const sides = [0, 1, 2, 3, 4, 5].map((i) => polylinePath([outerTop[i], outerBot[i]], cam)).join('');
  return wrapSvg('Wireframe hex tool ring', [
    `<path class="vec-primary" d="${polylinePath(outerTop, cam, true)}${polylinePath(outerBot, cam, true)}${sides}"/>`,
    `<path class="vec-accent" d="${polylinePath(innerTop, cam, true)}"/>`,
  ]);
}

/**
 * Board/fallback: culture (wireframe bipyramid + cyan equatorial ring).
 */
function buildCultureSvg(): string {
  const cam: Camera = { cx: 90, cy: 60, scale: 178, dist: 4.2, rx: 0.34, ry: 0.46 };
  const eq = ringVerts(1.05, 0, 6);
  const top: Vec3 = [0, 1.12, 0];
  const bot: Vec3 = [0, -1.12, 0];
  const spokes = eq.map((p) => `${polylinePath([top, p], cam)}${polylinePath([bot, p], cam)}`).join('');
  return wrapSvg('Wireframe bipyramid', [
    `<path class="vec-primary" d="${spokes}"/>`,
    `<path class="vec-accent" d="${polylinePath(eq, cam, true)}"/>`,
  ]);
}

/**
 * Generic fallback: stark 3D tetrahedron + cyan apex diamond.
 */
function buildDefaultSvg(): string {
  const cam: Camera = { cx: 90, cy: 62, scale: 185, dist: 4.0, rx: 0.36, ry: 0.5 };
  const verts: Vec3[] = [
    [0, 1.12, 0],
    [-1.08, -0.78, 0.72],
    [1.08, -0.78, 0.72],
    [0, -0.78, -1.06],
  ];
  const edges: Edge[] = [
    [0, 1], [0, 2], [0, 3],
    [1, 2], [2, 3], [3, 1],
  ];
  return wrapSvg('Wireframe tetrahedron', [
    `<path class="vec-primary" d="${segmentsPath(verts, edges, cam)}"/>`,
    `<path class="vec-accent" d="${diamondAt(project(verts[0], cam), 4.0)}"/>`,
  ]);
}

const VECTOR_BUILDERS: Record<string, () => string> = {
  bbs: buildBbsSvg,
  modular: buildModularSvg,
  diskgraph: buildDiskgraphSvg,
  gopher: buildGopherSvg,
  arcade: buildArcadeSvg,
  manuscript: buildManuscriptSvg,
  rss: buildRssSvg,
  sysex: buildSysexSvg,
  bookmarks: buildBookmarksSvg,
  engine: buildEngineSvg,
  'ansi-draw': buildAnsiDrawSvg,
  graph: buildGraphSvg,
  granular: buildGranularSvg,
  chess: buildChessSvg,
  wad: buildWadSvg,
  radar: buildRadarSvg,
  craft: buildCraftSvg,
  tools: buildToolsSvg,
  culture: buildCultureSvg,
  default: buildDefaultSvg,
};

/**
 * Returns a stark inline 80s wireframe SVG for a post key (falling back to
 * the generic tetrahedron for unknown non-owl keys).
 */
export function getVectorArt(key: string): string {
  const build = VECTOR_BUILDERS[key] ?? VECTOR_BUILDERS.default;
  return build();
}
