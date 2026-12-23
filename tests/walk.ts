// Run in the Vite page console with (await import('/tests/walk.ts')).checkWalk()
import { NearestFilter, type Mesh } from 'three';
import { checkBake } from './bake';
import { town, view } from '../src/app/state';
import { WK, spawnAt, walkData, walkStart, walkStop, walkTick } from '../src/app/walk';
import { clearInside, setInside } from '../src/app/buildings';
import { floorSVG } from '../src/app/floorplan';
import type { Box } from '../src/engine/types';
import type { ColSeg } from '../src/interior/collision';

// Independent of the fixture array used to draw the plan. Update after reviewed asset edits.
const fixtureCounts: Record<string, number> = {
  'hollow-pine-lodge': 51,
  'store-and-post-office': 46,
  'sheriff-and-jail': 16,
  'doctor-and-barber': 17,
  schoolhouse: 28,
  'livery-stable': 18,
  'pine-knot-saloon': 66,
  'assay-and-mine-office': 16,
  smithy: 24,
  bunkhouse: 19,
  sawmill: 12,
  'widow-carrs-cabin': 11,
  'cabin-of-the-olsens': 23,
  'cabin-of-swede-pete': 6,
  chapel: 21,
};

type Point = { x: number; z: number; prev?: Point };
const inside = (b: Box, p: Point, margin = 0) =>
  p.x >= b.x0 + margin && p.x <= b.x1 - margin && p.z >= b.z0 + margin && p.z <= b.z1 - margin;

// Search each floor independently, then walk the paths through the real movement code.
function flood(start: Point, w: number, d: number, y: number, walls: ColSeg[], stair: Box | null) {
  const segs = walls.filter((s) => s[4] < y + 1.75 && s[5] > y + 0.3);
  const queue: Point[] = [start];
  const seen = new Set<number>([0]);
  for (const prev of queue) {
    for (const [dx, dz] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const x = prev.x + dx / 10,
        z = prev.z + dz / 10;
      const key = Math.round((x - start.x) * 10) * 1000 + Math.round((z - start.z) * 10);
      if (seen.has(key)) continue;
      seen.add(key);
      if (
        Math.abs(x) > w / 2 - 0.45 ||
        Math.abs(z) > d / 2 - 0.45 ||
        (stair && inside(stair, { x, z }))
      )
        continue;
      if (
        segs.some(
          ([ax, az, bx, bz]) =>
            Math.hypot(
              Math.max(0, Math.min(ax, bx) - x, x - Math.max(ax, bx)),
              Math.max(0, Math.min(az, bz) - z, z - Math.max(az, bz)),
            ) <
            0.38 - 1e-6,
        )
      )
        continue;
      queue.push({ x, z, prev });
    }
  }
  return queue;
}
// Approximate world centres in metres, and where to come from. Update after reviewed moves.
const solids: [label: string, x: number, z: number, fromX: number, fromZ: number][] = [
  ['sleigh', -23.2, 26.7, 3, 0],
  ['trough', -25.2, 15.4, 3, 0],
  ['woodpile', -48.4, -25.5, 0, 3],
  ['outhouse', -1.1, 19.8, 3, 0],
  ['chimney', -48.4, -16.2, -3, 0],
  ['street lamp post', -28.7, 5, 2, 0],
  ['hitching rail', -30.5, -53.5, 0.3, 4.5],
  ['corral', -54.9, 24.7, -2, 0],
  ['graveyard fence', 56.8, 24.4, 2, 0],
  ['grave', 51.3, 20, -2, 0],
  ['person', -32.85, -21.03, 2, 0],
  ['antler stake', 42.8, -48, 2, 0],
  ['bone figure', 36.8, -48, 0, 2],
  ['mine cart', -84.6, -59, 0, 2.5],
  ['mine rock', -90, -56, 3, 2],
  ['flume post', 2.7, -10, -2, 0],
  ['water wheel', 3.3, 1, 0, 5],
  ['rock', 63, 12.7, -4, 0],
  ['stump', -55.4, -22.7, 0, 2],
  ['porch side', -59.1, -18.9, 0, 2],
];

/** Walk outdoors from one point to another. */
function cross(from: Point, to: Point) {
  const pos = WK.p.clone().set(from.x, town.ctx.H(from.x, from.z), from.z);
  walkStart({ p: pos, yaw: 0 });
  return walkTo(to);
}

function checkOutdoors(check: (ok: boolean, what: string) => void) {
  for (const [label, x, z, dx, dz] of solids) {
    cross({ x: x + dx, z: z + dz }, { x, z });
    const left = Math.hypot(WK.p.x - x, WK.p.z - z);
    check(left > 0.3 && left < Math.hypot(dx, dz) - 0.2, `${label} stops at ${left.toFixed(2)} m`);
  }
  const livery = town.list.find((p) => p.n === 'Livery stable')!;
  const { x, z } = livery.model.group.position;
  const [c, s] = [Math.cos(livery.ry), Math.sin(livery.ry)];
  const local = (lx: number, lz: number) => ({ x: x + lx * c + lz * s, z: z - lx * s + lz * c });
  // The metre between the stable and the corral is the way in.
  const [outside, inside] = [local(-8, -7.5), local(-3, -7.5)];
  check(cross(outside, inside) && walkTo(outside), 'corral entrance');
  // The shafts of the sleigh lie on the snow.
  check(cross({ x: -20.3, z: 29 }, { x: -20.3, z: 25 }), 'sleigh shafts');
}

function walkTo(dest: Point) {
  const dx = dest.x - WK.p.x,
    dz = dest.z - WK.p.z;
  const distance = Math.hypot(dx, dz);
  WK.yaw = Math.atan2(-dx, -dz);
  WK.keys = { KeyW: true };
  const n = Math.ceil(distance / 0.1);
  for (let i = 0; i < n; i++) walkTick(distance / (3.2 * n));
  return Math.hypot(WK.p.x - dest.x, WK.p.z - dest.z) < 0.02;
}

export function checkWalk() {
  const issues = checkBake();
  const check = (ok: boolean, what: string) => {
    if (!ok) issues.push(what);
  };
  const data = walkData(town);
  let beds = 0,
    rooms = 0,
    climbs = 0,
    cells = 0,
    rails = 0,
    furniture = 0;
  const canvas = view.r.domElement;
  check(
    canvas.width === 560 &&
      canvas.height === 315 &&
      view.rt.width === 560 &&
      view.rt.height === 315 &&
      view.post.uniforms.dz.value > 0,
    'display',
  );
  const { texture } = view.rt;
  check(texture.magFilter === NearestFilter && texture.minFilter === NearestFilter, 'filtering');
  const mood = town.v.moods[town.mood!];
  check(view.post.uniforms.lv.value === mood.lv && view.post.uniforms.dz.value === mood.dz, 'mood');
  for (const b of data.blds) {
    const { p, g, w, d, stair: s } = b;
    const test = (ok: boolean, label: string) => check(ok, p.n + ' ' + label);
    const { fixtures, col, sleeps } = p.data;
    const interior = town.v.interiors.buildings[p.n];
    const expected = fixtureCounts[interior.building];
    if (!Array.isArray(fixtures)) {
      test(false, 'missing fixture metadata');
    } else {
      test(fixtures.length === expected, 'fixtures ' + fixtures.length + ' expected ' + expected);
      for (const [fi, floor] of interior.fl.entries()) {
        const { svg } = floorSVG(p, floor, fi, 0);
        const plan = new DOMParser().parseFromString(svg, 'image/svg+xml');
        const items = fixtures.filter((item) => item.fi === fi);
        const symbols = Array.from(plan.querySelectorAll('[data-fixture]'));
        test(symbols.length === items.length, 'plan item count');
        for (const item of items) {
          const shape = symbols.find(
            (element) => element.getAttribute('data-fixture') === item.id,
          )?.firstElementChild;
          const circle = shape?.localName === 'circle';
          const x = circle ? (item.x0 + item.x1) / 2 : item.x0;
          const z = circle ? (item.z0 + item.z1) / 2 : item.z0;
          test(
            shape?.getAttribute(circle ? 'cx' : 'x') === x.toFixed(2) &&
              shape.getAttribute(circle ? 'cy' : 'y') === z.toFixed(2),
            'plan position ' + item.id,
          );
        }
      }
    }
    test(sleeps === p.beds && sleeps === b.rooms.reduce((n, r) => n + r.beds, 0), 'beds ' + sleeps);
    beds += sleeps;
    for (const r of b.rooms) {
      const used = r.used ?? [];
      if (r.n === 'Barber shop' || r.n === 'Card room' || r.n === 'Dining hall')
        test(
          used.some((a) => a.z1 - a.z0 > 0.8 && a.x1 - a.x0 > 0.6),
          r.n + ' furniture missing',
        );
      used.forEach((a, i) => {
        furniture++;
        const edges = col.filter(
          ([x, z, X, Z, y]) => y === r.y && inside(a, { x, z }) && inside(a, { x: X, z: Z }),
        );
        test(edges.length >= 4, r.n + ' furniture collision');
        test(
          inside(r, { x: a.x0, z: a.z0 }) &&
            inside(r, { x: a.x1, z: a.z1 }) &&
            ![...used.slice(0, i), ...(r.keep ?? [])].some(
              (q) => a.x0 < q.x1 && a.x1 > q.x0 && a.z0 < q.z1 && a.z1 > q.z0,
            ),
          r.n + ' overlap',
        );
      });
    }
    const spawn = spawnAt(p);
    const world = ({ x, z }: Point) =>
      spawn.p.clone().set(b.gx + x * b.c + z * b.s, b.gy, b.gz - x * b.s + z * b.c);
    for (const x of [-w / 2, 0, w / 2])
      for (const z of [-d / 2, 0, d / 2]) {
        const q = world({ x, z }),
          ground = town.ctx.H(q.x, q.z);
        test(ground < q.y && q.y - ground < 1 && ground > town.ctx.W!(q.x, q.z), 'foundation');
      }
    const move = (q: Point) => walkTo(world(q));
    const door = { x: p.o.door || 0, z: d / 2 - 1.2 };
    const outside = { x: door.x, z: d / 2 + (p.o.porch?.d ?? 0) + (p.o.ff ? 0.38 : 0) + 1.4 };
    const pos = world(outside);
    pos.y = town.ctx.H(pos.x, pos.z);
    walkStart({ p: pos, yaw: p.ry });
    test(move(door) && WK.p.distanceTo(spawn.p) < 0.03, 'entrance');
    const visit = (dest: Point, reverse = false) => {
      const path: Point[] = [];
      for (let q: Point | undefined = dest; q; q = q.prev) path.push(q);
      return (reverse ? path : path.reverse()).every((q) => move(q));
    };
    function floor(fi: number, start: Point) {
      const points = flood(start, w, d, fi * b.h + 0.03, col, s);
      for (const r of b.rooms.filter((r) => r.fi === fi)) {
        const dest = points.find((q) => inside(r, q, 0.65));
        if (/^Cell /.test(r.n)) {
          cells++;
          test(!dest, r.n + ' unlocked');
          continue;
        }
        if (!dest) {
          issues.push(p.n + ' blocked ' + r.n);
          continue;
        }
        test(visit(dest) && visit(dest, true), r.n + ' path');
        rooms++;
      }
      return points;
    }
    const points = floor(0, door);
    if (s) {
      const x = (s.x0 + s.x1) / 2;
      const foot = points.find(
        (q) => Math.abs(q.x - x) < 0.06 && Math.abs(q.z - s.z1 - 0.45) < 0.06,
      );
      if (!foot) {
        issues.push(p.n + ' stair foot blocked');
        continue;
      }
      const top = { x, z: s.z0 - 0.4 };
      test(
        visit(foot) && move({ x, z: foot.z }) && move(top) && Math.abs(WK.p.y - b.gy - b.h) < 0.06,
        'climb',
      );
      floor(1, top);
      test(
        move({ x, z: foot.z }) && Math.abs(WK.p.y - b.gy) < 0.06 && visit(foot, true),
        'descent',
      );
      climbs++;
    }
    test(move(outside), 'exit');
    const dining = b.rooms.find((r) => r.n === 'Dining hall');
    if (dining) {
      // Approach the long table, jump onto it, then step back down.
      const table = dining.used!.find((a) => a.x1 - a.x0 > 4)!;
      const x = (table.x0 + table.x1) / 2;
      const approach = { x, z: table.z1 + 0.55 };
      const pos = world(approach);
      pos.y += 0.04;
      walkStart({ p: pos, yaw: p.ry });
      test(!move({ x, z: table.z1 - 0.4 }), 'table collision');
      WK.keys = { Space: true };
      walkTick(1 / 60);
      move({ x, z: (table.z0 + table.z1) / 2 });
      WK.keys = {};
      for (let i = 0; i < 60; i++) walkTick(1 / 60);
      test(
        WK.ground && WK.p.y > b.gy + 0.7 && inside(table, g.worldToLocal(WK.p.clone())),
        'table landing',
      );
      test(move(approach), 'table dismount');
    }
    if (s) {
      const x = (s.x0 + s.x1) / 2;
      // Probe the open side and the closed end, without relying on nearby furniture.
      const railX = s.x0 - 0.05,
        mid = (s.z0 + s.z1) / 2;
      for (const [from, to] of [
        [
          { x: railX - 0.42, z: mid },
          { x, z: mid },
        ],
        [
          { x, z: s.z1 + 0.42 },
          { x, z: mid },
        ],
      ]) {
        const pos = world(from);
        pos.y += b.h + 0.02;
        walkStart({ p: pos, yaw: p.ry });
        rails++;
        test(!move(to) && WK.p.distanceTo(pos) < 0.08, 'guardrail ' + JSON.stringify(from));
      }
    }
  }
  const bridge = data.wsurf[0];
  for (const sign of [-1, 1]) {
    const { x, y, z } = bridge,
      edge = bridge.d / 2 + 1;
    const pos = WK.p.clone().set(x - sign * edge, 0, z);
    pos.y = town.ctx.H(pos.x, z);
    walkStart({ p: pos, yaw: 0 });
    check(
      walkTo({ x, z }) &&
        Math.abs(WK.p.y - y) < 0.01 &&
        walkTo({ x: x + sign * edge, z }) &&
        WK.ground,
      'bridge ' + sign,
    );
  }
  checkOutdoors(check);
  walkStop();
  const lighting = () =>
    JSON.stringify(
      town.pool.filter((l) => l.intensity).map((l) => [l.position, l.distance, l.intensity]),
    );
  for (const b of data.blds) {
    for (let fi = 0; fi < b.fl; fi++) {
      if (!b.rooms.some((r) => r.fi === fi)) continue;
      setInside(town, b.p, 'eye', fi);
      const eye = lighting();
      setInside(town, b.p, 'cut', fi);
      check(eye !== '[]' && lighting() === eye, b.p.n + ' floor ' + fi + ' lighting');
      const showUpper = fi > 0;
      const { roof, up } = b.p.model;
      const roofs: Mesh[] = roof.userData.baked ?? [];
      const upper: Mesh[] = up.userData.baked ?? [];
      check(
        roofs.length > 0 &&
          roofs.every((m) => !m.visible) &&
          (b.fl === 1 || upper.length > 0) &&
          upper.every((m) => m.visible === showUpper),
        b.p.n + ' floor ' + fi + ' cutaway',
      );
      clearInside(town);
      check(
        [...roofs, ...upper].every((m) => m.visible),
        b.p.n + ' visibility after exit',
      );
      check(lighting() === '[]', b.p.n + ' lights after exit');
    }
  }
  check(
    data.blds.length === 15 &&
      rooms === 55 &&
      cells === 2 &&
      climbs === 4 &&
      rails === 8 &&
      beds === 37,
    'totals',
  );
  return { issues, buildings: data.blds.length, rooms, cells, climbs, rails, beds, furniture };
}
