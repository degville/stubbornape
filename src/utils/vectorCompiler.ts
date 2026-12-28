/**
 * Shared plain-text `.vec` vector compiler for stubborn ape.
 * Pure TypeScript — runs identically at Astro build time (Node) and inside
 * the dev-only `/_vectors` workbench (browser).
 *
 * Enforces one house style across every illustration:
 * - Fixed `viewBox="0 0 180 120"`
 * - Thin `non-scaling-stroke` lines mapped to theme ANSI CSS variables
 * - No inline colours or hard-coded theme assumptions
 */

export type VecColor = 'amber' | 'cyan' | 'green' | 'magenta';

export type Vec3 = [number, number, number];
export type Vec2 = [number, number];

export interface VecCamera {
  cx: number;
  cy: number;
  scale: number;
  dist: number;
  rx: number;
  ry: number;
  rz: number;
}

export interface VecNode {
  id: string;
  x: number;
  y: number;
  r: number;
  color: VecColor;
}

export interface CompileResult {
  svg: string;
  label: string;
  camera: VecCamera;
  has3d: boolean;
  nodes: VecNode[];
  errors: string[];
}

export const VEC_WIDTH = 180;
export const VEC_HEIGHT = 120;

export const DEFAULT_CAMERA: VecCamera = {
  cx: 90,
  cy: 60,
  scale: 175,
  dist: 4.2,
  rx: 0.35,
  ry: 0.5,
  rz: 0,
};

const COLOR_SET = new Set<string>(['amber', 'cyan', 'green', 'magenta']);

const LINE_CLASS: Record<VecColor, string> = {
  amber: 'vec-primary',
  cyan: 'vec-accent',
  green: 'vec-green',
  magenta: 'vec-magenta',
};

const DOT_CLASS: Record<VecColor, string> = {
  amber: 'vec-dot--amber',
  cyan: 'vec-dot--cyan',
  green: 'vec-dot--green',
  magenta: 'vec-dot--magenta',
};

function isColor(tok: string | undefined): tok is VecColor {
  return Boolean(tok && COLOR_SET.has(tok));
}

function round1(n: number): string {
  const r = Math.round(n * 10) / 10;
  return Number.isInteger(r) ? String(r) : r.toFixed(1);
}

function escapeAttr(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function rotatePoint([x, y, z]: Vec3, rx: number, ry: number, rz: number): Vec3 {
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

function project(pt: Vec3, cam: VecCamera): Vec2 {
  const [x, y, z] = rotatePoint(pt, cam.rx, cam.ry, cam.rz);
  const denom = Math.max(0.25, cam.dist + z);
  const f = cam.scale / denom;
  return [cam.cx + x * f, cam.cy - y * f];
}

function parseVec3(token: string): Vec3 | null {
  const parts = token.split(',').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) return null;
  return [parts[0], parts[1], parts[2]];
}

function parseKV(tokens: string[]): Map<string, string> {
  const out = new Map<string, string>();
  for (const tok of tokens) {
    const eq = tok.indexOf('=');
    if (eq > 0) out.set(tok.slice(0, eq).toLowerCase(), tok.slice(eq + 1));
  }
  return out;
}

function parseNumber(val: string | undefined, fallback: number): number {
  if (val === undefined) return fallback;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

function ringPoints(
  cx: number,
  cy: number,
  cz: number,
  radius: number,
  sides: number,
  phase: number,
  plane: 'xz' | 'xy' | 'yz'
): Vec3[] {
  return Array.from({ length: sides }, (_, i) => {
    const a = (i / sides) * Math.PI * 2 + phase;
    const u = Math.cos(a) * radius;
    const v = Math.sin(a) * radius;
    if (plane === 'xy') return [cx + u, cy + v, cz];
    if (plane === 'yz') return [cx, cy + v, cz + u];
    return [cx + u, cy, cz + v];
  });
}

function diamondPath([x, y]: Vec2, r: number): string {
  return `M${round1(x)} ${round1(y - r)}L${round1(x + r)} ${round1(y)}L${round1(x)} ${round1(y + r)}L${round1(x - r)} ${round1(y)}Z`;
}

function segPath([x1, y1]: Vec2, [x2, y2]: Vec2): string {
  return `M${round1(x1)} ${round1(y1)}L${round1(x2)} ${round1(y2)}`;
}

function polyPath(pts: Vec2[], closed = false): string {
  if (pts.length === 0) return '';
  const cmds = pts.map(([x, y], i) => `${i === 0 ? 'M' : 'L'}${round1(x)} ${round1(y)}`);
  if (closed) cmds.push('Z');
  return cmds.join('');
}

const ASCII_COLOR_MAP: Record<string, VecColor> = {
  a: 'amber',
  A: 'amber',
  c: 'cyan',
  C: 'cyan',
  g: 'green',
  G: 'green',
  m: 'magenta',
  M: 'magenta',
};

const ASCII_DIRS: Array<{ dr: number; dc: number; chars: Set<string> }> = [
  { dr: 0, dc: 1, chars: new Set(['-']) },
  { dr: 1, dc: 0, chars: new Set(['|']) },
  { dr: 1, dc: 1, chars: new Set(['\\']) },
  { dr: 1, dc: -1, chars: new Set(['/']) },
];

/**
 * Parses an ASCII node/edge graph where a/c/g/m are nodes (uppercase = hub)
 * and -, |, /, \ trace links between neighbouring nodes.
 */
function parseAsciiGraph(
  lines: string[],
  startLineNo: number,
  addEdge: (color: VecColor, d: string) => void,
  nodesOut: VecNode[],
  errors: string[]
): void {
  const height = lines.length;
  const width = lines.reduce((max, l) => Math.max(max, l.length), 0);
  if (height === 0 || width === 0) {
    errors.push(`Line ${startLineNo}: empty ascii-graph block`);
    return;
  }

  const grid = lines.map((l) => l.padEnd(width, ' '));
  const nodeAt = new Map<string, { id: string; r: number; c: number; color: VecColor; radius: number }>();
  let idx = 0;

  for (let r = 0; r < height; r++) {
    for (let c = 0; c < width; c++) {
      const ch = grid[r][c];
      const color = ASCII_COLOR_MAP[ch];
      if (!color) continue;
      const isHub = ch === ch.toUpperCase();
      nodeAt.set(`${r},${c}`, {
        id: `ag${idx++}`,
        r,
        c,
        color,
        radius: isHub ? 3.1 : 1.8,
      });
    }
  }

  if (nodeAt.size === 0) {
    errors.push(`Line ${startLineNo}: ascii-graph has no node letters (use a/c/g/m or A/C/G/M)`);
    return;
  }

  // Fit ASCII canvas into 180x120 with comfortable margins
  const padX = 20;
  const padY = 16;
  const spanC = Math.max(1, width - 1);
  const spanR = Math.max(1, height - 1);
  const cellW = (VEC_WIDTH - padX * 2) / spanC;
  const cellH = (VEC_HEIGHT - padY * 2) / spanR;

  const toXY = (r: number, c: number): Vec2 => [
    Math.round((padX + c * cellW) * 10) / 10,
    Math.round((padY + r * cellH) * 10) / 10,
  ];

  // Trace connectors in 4 forward directions to avoid duplicate links
  const seen = new Set<string>();
  for (const src of nodeAt.values()) {
    for (const dir of ASCII_DIRS) {
      let nr = src.r + dir.dr;
      let nc = src.c + dir.dc;
      let steps = 0;
      while (nr >= 0 && nr < height && nc >= 0 && nc < width) {
        const ch = grid[nr][nc];
        const dst = nodeAt.get(`${nr},${nc}`);
        if (dst) {
          if (steps > 0) {
            const pair = `${src.id}-${dst.id}`;
            if (!seen.has(pair)) {
              seen.add(pair);
              addEdge(src.color, segPath(toXY(src.r, src.c), toXY(dst.r, dst.c)));
            }
          }
          break;
        }
        if (!dir.chars.has(ch)) break;
        nr += dir.dr;
        nc += dir.dc;
        steps++;
      }
    }
  }

  for (const n of nodeAt.values()) {
    const [x, y] = toXY(n.r, n.c);
    nodesOut.push({ id: n.id, x, y, r: n.radius, color: n.color });
  }
}

/**
 * Parses an ASCII digit heightmap (0-9 or .) into receding 3D wireframe ridges.
 */
function parseAsciiTerrain(
  lines: string[],
  opts: Map<string, string>,
  color: VecColor,
  cam: VecCamera,
  startLineNo: number,
  addStroke: (color: VecColor, d: string) => void,
  errors: string[]
): void {
  const rows = lines
    .map((l) => l.trim().replace(/\s+/g, ''))
    .filter((l) => l.length > 0);
  if (rows.length === 0) {
    errors.push(`Line ${startLineNo}: empty ascii-terrain block`);
    return;
  }

  const zSpan = parseNumber(opts.get('zspan'), 2.0);
  const xSpan = parseNumber(opts.get('xspan'), 4.0);
  const maxH = parseNumber(opts.get('height'), 1.4);
  const zCount = rows.length;

  for (let zi = 0; zi < zCount; zi++) {
    const row = rows[zi];
    const xCount = row.length;
    if (xCount < 2) {
      errors.push(`Line ${startLineNo + zi + 1}: terrain row needs at least 2 digits`);
      continue;
    }
    const z = zCount === 1 ? 0 : -zSpan / 2 + (zi / (zCount - 1)) * zSpan;
    const pts: Vec2[] = [];
    for (let xi = 0; xi < xCount; xi++) {
      const ch = row[xi];
      const digit = ch === '.' ? 0 : Number(ch);
      if (!Number.isFinite(digit) || digit < 0 || digit > 9) {
        errors.push(`Line ${startLineNo + zi + 1}: invalid terrain digit "${ch}" (use 0-9 or .)`);
        continue;
      }
      const x = -xSpan / 2 + (xi / (xCount - 1)) * xSpan;
      const y = (digit / 9) * maxH;
      pts.push(project([x, y, z], cam));
    }
    addStroke(color, polyPath(pts));
  }
}

export function compileVec(source: string, fallbackLabel = 'Wireframe vector'): CompileResult {
  const lines = source.split(/\r?\n/);
  const cam: VecCamera = { ...DEFAULT_CAMERA };
  let label = fallbackLabel;
  let has3d = false;

  const strokes: Record<VecColor, string[]> = { amber: [], cyan: [], green: [], magenta: [] };
  const edges: Record<VecColor, string[]> = { amber: [], cyan: [], green: [], magenta: [] };
  const verts3d = new Map<string, Vec3>();
  const nodes2d = new Map<string, VecNode>();
  const errors: string[] = [];

  const addStroke = (c: VecColor, d: string) => {
    if (d) strokes[c].push(d);
  };
  const addEdge = (c: VecColor, d: string) => {
    if (d) edges[c].push(d);
  };

  const resolvePoint3 = (tok: string): Vec3 | null => {
    const named = verts3d.get(tok);
    if (named) return named;
    return parseVec3(tok);
  };

  for (let i = 0; i < lines.length; i++) {
    const lineNo = i + 1;
    const trimmed = lines[i].trim();
    if (!trimmed || trimmed.startsWith('#')) continue;

    // Strip inline comments starting with ` #`
    const hashIdx = trimmed.indexOf(' #');
    const clean = (hashIdx >= 0 ? trimmed.slice(0, hashIdx) : trimmed).trim();
    const tokens = clean.split(/\s+/);
    const cmd = tokens[0].toLowerCase();
    const args = tokens.slice(1);

    if (cmd === 'label') {
      label = args.join(' ').trim() || fallbackLabel;
      continue;
    }

    if (cmd === 'camera') {
      has3d = true;
      const kv = parseKV(args);
      cam.rx = parseNumber(kv.get('rx'), cam.rx);
      cam.ry = parseNumber(kv.get('ry'), cam.ry);
      cam.rz = parseNumber(kv.get('rz'), cam.rz);
      cam.dist = Math.max(0.5, parseNumber(kv.get('dist'), cam.dist));
      cam.scale = parseNumber(kv.get('scale'), cam.scale);
      cam.cx = parseNumber(kv.get('cx'), cam.cx);
      cam.cy = parseNumber(kv.get('cy'), cam.cy);
      continue;
    }

    if (cmd === 'ascii-graph') {
      const block: string[] = [];
      let closed = false;
      while (++i < lines.length) {
        if (lines[i].trim().toLowerCase() === 'end') {
          closed = true;
          break;
        }
        block.push(lines[i]);
      }
      if (!closed) errors.push(`Line ${lineNo}: ascii-graph block missing "end"`);
      const parsed: VecNode[] = [];
      parseAsciiGraph(block, lineNo, addEdge, parsed, errors);
      for (const n of parsed) nodes2d.set(n.id, n);
      continue;
    }

    if (cmd === 'ascii-terrain') {
      has3d = true;
      const kv = parseKV(args);
      const rawColor = kv.get('color');
      const color: VecColor = isColor(rawColor) ? rawColor : 'amber';
      const block: string[] = [];
      let closed = false;
      while (++i < lines.length) {
        if (lines[i].trim().toLowerCase() === 'end') {
          closed = true;
          break;
        }
        block.push(lines[i]);
      }
      if (!closed) errors.push(`Line ${lineNo}: ascii-terrain block missing "end"`);
      parseAsciiTerrain(block, kv, color, cam, lineNo, addStroke, errors);
      continue;
    }

    if (cmd === 'v') {
      has3d = true;
      if (args.length < 2) {
        errors.push(`Line ${lineNo}: v requires <id> <x,y,z>`);
        continue;
      }
      const p = parseVec3(args[1]);
      if (!p) {
        errors.push(`Line ${lineNo}: invalid 3D point "${args[1]}"`);
        continue;
      }
      verts3d.set(args[0], p);
      continue;
    }

    if (cmd === 'e') {
      has3d = true;
      const p1 = resolvePoint3(args[0] ?? '');
      const p2 = resolvePoint3(args[1] ?? '');
      if (!p1 || !p2) {
        errors.push(`Line ${lineNo}: e requires two valid vertices`);
        continue;
      }
      const color: VecColor = isColor(args[2]) ? args[2] : 'amber';
      addStroke(color, segPath(project(p1, cam), project(p2, cam)));
      continue;
    }

    if (cmd === 'box') {
      has3d = true;
      if (args.length < 2) {
        errors.push(`Line ${lineNo}: box requires <cx,cy,cz> <hw,hh,hd> [color]`);
        continue;
      }
      const c = parseVec3(args[0]);
      const h = parseVec3(args[1]);
      if (!c || !h) {
        errors.push(`Line ${lineNo}: invalid box coordinates`);
        continue;
      }
      const color: VecColor = isColor(args[2]) ? args[2] : 'amber';
      const [cx, cy, cz] = c;
      const [hw, hh, hd] = h;
      const bv: Vec3[] = [
        [cx - hw, cy - hh, cz - hd], [cx + hw, cy - hh, cz - hd],
        [cx + hw, cy + hh, cz - hd], [cx - hw, cy + hh, cz - hd],
        [cx - hw, cy - hh, cz + hd], [cx + hw, cy - hh, cz + hd],
        [cx + hw, cy + hh, cz + hd], [cx - hw, cy + hh, cz + hd],
      ];
      const pv = bv.map((p) => project(p, cam));
      const be = [
        [0, 1], [1, 2], [2, 3], [3, 0],
        [4, 5], [5, 6], [6, 7], [7, 4],
        [0, 4], [1, 5], [2, 6], [3, 7],
      ];
      addStroke(color, be.map(([a, b]) => segPath(pv[a], pv[b])).join(''));
      continue;
    }

    if (cmd === 'line') {
      has3d = true;
      const arrowIdx = args.indexOf('->');
      if (arrowIdx < 1 || arrowIdx + 1 >= args.length) {
        errors.push(`Line ${lineNo}: line requires <p1> -> <p2> [color]`);
        continue;
      }
      const p1 = resolvePoint3(args[0]);
      const p2 = resolvePoint3(args[arrowIdx + 1]);
      if (!p1 || !p2) {
        errors.push(`Line ${lineNo}: invalid line coordinates`);
        continue;
      }
      const color: VecColor = isColor(args[arrowIdx + 2]) ? args[arrowIdx + 2] : 'amber';
      addStroke(color, segPath(project(p1, cam), project(p2, cam)));
      continue;
    }

    if (cmd === 'poly') {
      has3d = true;
      let closed = false;
      let color: VecColor = 'amber';
      const pts: Vec3[] = [];
      for (const tok of args) {
        if (tok === 'closed') {
          closed = true;
        } else if (isColor(tok)) {
          color = tok;
        } else {
          const p = resolvePoint3(tok);
          if (!p) {
            errors.push(`Line ${lineNo}: invalid poly point "${tok}"`);
            continue;
          }
          pts.push(p);
        }
      }
      if (pts.length < 2) {
        errors.push(`Line ${lineNo}: poly requires at least 2 points`);
        continue;
      }
      addStroke(color, polyPath(pts.map((p) => project(p, cam)), closed));
      continue;
    }

    if (cmd === 'ring') {
      has3d = true;
      if (args.length < 3) {
        errors.push(`Line ${lineNo}: ring requires <cx,cy,cz> <radius> <sides> [phase=] [plane=] [color]`);
        continue;
      }
      const c = parseVec3(args[0]);
      const radius = Number(args[1]);
      const sides = Math.max(3, Math.round(Number(args[2])));
      if (!c || !Number.isFinite(radius) || !Number.isFinite(sides)) {
        errors.push(`Line ${lineNo}: invalid ring arguments`);
        continue;
      }
      const kv = parseKV(args.slice(3));
      const phase = parseNumber(kv.get('phase'), 0);
      const planeRaw = kv.get('plane');
      const plane: 'xz' | 'xy' | 'yz' = planeRaw === 'xy' || planeRaw === 'yz' ? planeRaw : 'xz';
      const colorTok = args.slice(3).find((t) => isColor(t));
      const color: VecColor = isColor(colorTok) ? colorTok : 'amber';
      const pts = ringPoints(c[0], c[1], c[2], radius, sides, phase, plane).map((p) => project(p, cam));
      addStroke(color, polyPath(pts, true));
      continue;
    }

    if (cmd === 'loft') {
      has3d = true;
      const specs: Array<{ r: number; y: number }> = [];
      const rest: string[] = [];
      for (const tok of args) {
        const at = tok.indexOf('@');
        if (at > 0 && !tok.includes('=')) {
          const r = Number(tok.slice(0, at));
          const y = Number(tok.slice(at + 1));
          if (Number.isFinite(r) && Number.isFinite(y)) {
            specs.push({ r, y });
            continue;
          }
        }
        rest.push(tok);
      }
      if (specs.length < 2) {
        errors.push(`Line ${lineNo}: loft requires at least two r@y rings`);
        continue;
      }
      const kv = parseKV(rest);
      const sides = Math.max(3, Math.round(parseNumber(kv.get('sides'), 4)));
      const cx = parseNumber(kv.get('cx'), 0);
      const cz = parseNumber(kv.get('cz'), 0);
      const phase = parseNumber(kv.get('phase'), Math.PI / sides);
      const colorTok = rest.find((t) => isColor(t));
      const color: VecColor = isColor(colorTok) ? colorTok : 'amber';

      const rings = specs.map((s) => ringPoints(cx, s.y, cz, s.r, sides, phase, 'xz').map((p) => project(p, cam)));
      const parts: string[] = [];
      for (const r of rings) parts.push(polyPath(r, true));
      for (let ri = 0; ri < rings.length - 1; ri++) {
        for (let si = 0; si < sides; si++) {
          parts.push(segPath(rings[ri][si], rings[ri + 1][si]));
        }
      }
      addStroke(color, parts.join(''));
      continue;
    }

    if (cmd === 'diamond') {
      has3d = true;
      const p = resolvePoint3(args[0] ?? '');
      if (!p) {
        errors.push(`Line ${lineNo}: diamond requires <id|x,y,z> [r=] [color]`);
        continue;
      }
      const kv = parseKV(args.slice(1));
      const r = parseNumber(kv.get('r'), 3.5);
      const colorTok = args.slice(1).find((t) => isColor(t));
      const color: VecColor = isColor(colorTok) ? colorTok : 'cyan';
      addStroke(color, diamondPath(project(p, cam), r));
      continue;
    }

    if (cmd === 'quad') {
      has3d = true;
      const arrowIdx = args.indexOf('->');
      if (arrowIdx < 1 || arrowIdx + 1 >= args.length) {
        errors.push(`Line ${lineNo}: quad requires <p1> -> <p2> [droop=] [color]`);
        continue;
      }
      const p1 = resolvePoint3(args[0]);
      const p2 = resolvePoint3(args[arrowIdx + 1]);
      if (!p1 || !p2) {
        errors.push(`Line ${lineNo}: invalid quad points`);
        continue;
      }
      const rest = args.slice(arrowIdx + 2);
      const kv = parseKV(rest);
      const droop = parseNumber(kv.get('droop'), 30);
      const colorTok = rest.find((t) => isColor(t));
      const color: VecColor = isColor(colorTok) ? colorTok : 'cyan';
      const a = project(p1, cam);
      const b = project(p2, cam);
      const midX = (a[0] + b[0]) / 2;
      const midY = Math.max(a[1], b[1]) + droop;
      addStroke(color, `M${round1(a[0])} ${round1(a[1])}Q${round1(midX)} ${round1(midY)} ${round1(b[0])} ${round1(b[1])}`);
      continue;
    }

    if (cmd === 'arc') {
      has3d = true;
      const p = resolvePoint3(args[0] ?? '');
      if (!p) {
        errors.push(`Line ${lineNo}: arc requires <id|x,y,z> r=<px> [from=] [to=] [color]`);
        continue;
      }
      const kv = parseKV(args.slice(1));
      const r = parseNumber(kv.get('r'), 20);
      const fromDeg = parseNumber(kv.get('from'), -55);
      const toDeg = parseNumber(kv.get('to'), 55);
      const colorTok = args.slice(1).find((t) => isColor(t));
      const color: VecColor = isColor(colorTok) ? colorTok : 'cyan';
      const c = project(p, cam);
      const rad1 = (fromDeg * Math.PI) / 180;
      const rad2 = (toDeg * Math.PI) / 180;
      const x1 = c[0] + Math.cos(rad1) * r;
      const y1 = c[1] + Math.sin(rad1) * r;
      const x2 = c[0] + Math.cos(rad2) * r;
      const y2 = c[1] + Math.sin(rad2) * r;
      const large = Math.abs(toDeg - fromDeg) > 180 ? 1 : 0;
      const sweep = toDeg >= fromDeg ? 1 : 0;
      addStroke(
        color,
        `M${round1(x1)} ${round1(y1)}A${round1(r)} ${round1(r)} 0 ${large} ${sweep} ${round1(x2)} ${round1(y2)}`
      );
      continue;
    }

    if (cmd === 'node') {
      if (args.length < 3) {
        errors.push(`Line ${lineNo}: node requires <id> <x> <y> [r] [color]`);
        continue;
      }
      const id = args[0];
      const x = Number(args[1]);
      const y = Number(args[2]);
      if (!Number.isFinite(x) || !Number.isFinite(y)) {
        errors.push(`Line ${lineNo}: invalid node coordinates`);
        continue;
      }
      const r = args[3] && Number.isFinite(Number(args[3])) ? Number(args[3]) : 2.4;
      const colorTok = isColor(args[4]) ? args[4] : isColor(args[3]) ? args[3] : 'amber';
      nodes2d.set(id, { id, x, y, r, color: colorTok });
      continue;
    }

    if (cmd === 'link') {
      if (args.length < 2) {
        errors.push(`Line ${lineNo}: link requires <id1> <id2> [color]`);
        continue;
      }
      const a = nodes2d.get(args[0]);
      const b = nodes2d.get(args[1]);
      if (!a || !b) {
        errors.push(`Line ${lineNo}: link references unknown node "${!a ? args[0] : args[1]}"`);
        continue;
      }
      const color: VecColor = isColor(args[2]) ? args[2] : a.color;
      addEdge(color, segPath([a.x, a.y], [b.x, b.y]));
      continue;
    }

    errors.push(`Line ${lineNo}: unknown directive "${cmd}"`);
  }

  const layers: string[] = [];
  const order: VecColor[] = ['green', 'cyan', 'magenta', 'amber'];

  for (const c of order) {
    if (edges[c].length > 0) {
      layers.push(`<path class="${LINE_CLASS[c]} vec-edge" d="${edges[c].join('')}"/>`);
    }
  }
  for (const c of ['amber', 'green', 'magenta', 'cyan'] as VecColor[]) {
    if (strokes[c].length > 0) {
      layers.push(`<path class="${LINE_CLASS[c]}" d="${strokes[c].join('')}"/>`);
    }
  }
  const nodes = Array.from(nodes2d.values());
  for (const n of nodes) {
    layers.push(
      `<circle class="${DOT_CLASS[n.color]}" data-node-id="${escapeAttr(n.id)}" cx="${round1(n.x)}" cy="${round1(n.y)}" r="${round1(n.r)}"/>`
    );
  }

  const svg = `<svg class="vector-art" viewBox="0 0 ${VEC_WIDTH} ${VEC_HEIGHT}" role="img" aria-label="${escapeAttr(label)}" xmlns="http://www.w3.org/2000/svg">${layers.join('')}</svg>`;

  return { svg, label, camera: cam, has3d, nodes, errors };
}
