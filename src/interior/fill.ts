import * as T from 'three';
import { add as ad, bx } from '../engine/geometry';
import { loadModel } from '../engine/model';
import type { HouseOpts, Room } from '../engine/types';
import { R, lerp } from '../engine/random';
import { F, W3 } from './furniture';
import { D_, W_, midPut, wallPut } from './rooms';

const PI = Math.PI;

/** A loose pile of crates, barrels and sacks near (x, z), kept out of doorways. */
function pile(c: T.Group, rm: Room, x: number, z: number, n: number) {
  const g = new T.Group();
  F.pile(g, 0, 0, n);
  midPut(c, rm, g, (x - rm.x0) / W_(rm), (z - rm.z0) / D_(rm));
}

/* ---------- fill one room ---------- */
export function fill(c: T.Group, rm: Room, o: HouseOpts) {
  const n = rm.n.toLowerCase(),
    t = rm.t.toLowerCase(),
    rw = W_(rm),
    rd = D_(rm),
    ch = o.h;
  const deco = () => {
    if (rw > 2.4 && R() < 0.8) wallPut(c, rm, F.picture(), 'B', R() < 0.5 ? 0.3 : 0.7, 0, 1.75);
  };
  if (rm.beds > 0) {
    const bunk = /bunk/.test(n + t),
      dbl = /wide/.test(t);
    let left = rm.beds;
    const items: T.Group[] = [];
    if (bunk) {
      while (left > 1) {
        items.push(F.bunk());
        left -= 2;
      }
      if (left) items.push(F.bed(false));
    } else {
      if (dbl && left >= 2) {
        items.push(F.bed(true));
        left -= 2;
      }
      while (left-- > 0) items.push(F.bed(false));
    }
    const walls = ['B', 'L', 'R'] as const,
      per = {
        B: Math.max(1, Math.floor((rw - 0.3) / 1.25)),
        L: Math.max(0, Math.floor((rd - 2.2) / 1.25)),
        R: Math.max(0, Math.floor((rd - 2.2) / 1.25)),
      };
    let wi = 0,
      cnt = 0;
    items.forEach((it) => {
      while (wi < 3 && cnt >= per[walls[wi]]) {
        wi++;
        cnt = 0;
      }
      const wl = walls[Math.min(wi, 2)],
        N = per[wl] || 1;
      wallPut(c, rm, it, wl, N > 1 ? cnt / (N - 1) : 0.5);
      cnt++;
    });
    if (!bunk && rd > 3) wallPut(c, rm, F.chest(), 'R', 0.12);
    if (rw > 2.6 && rd > 2.8) {
      const r = F.rug(Math.min(1.8, rw - 1.4), Math.min(1.2, rd - 2.6));
      midPut(c, rm, r, 0.5, 0.72);
    }
    if (rw > 2.2) wallPut(c, rm, F.wash(), rm.frontRow ? 'R' : 'F', 0.8);
    if (/stove|warm/.test(t) && rw > 2) wallPut(c, rm, F.stove(ch), 'L', 0.85);
    if (/rifle/.test(t)) wallPut(c, rm, F.rifles(), 'R', 0.3, 0, 0.2);
    if (/cradle|baby/.test(t)) midPut(c, rm, F.cradle(), 0.75, 0.75, 0.4);
    if (rw > 2.8) wallPut(c, rm, F.lampT(), 'L', 0.15);
    wallPut(c, rm, F.hooks(3), rm.frontRow ? 'L' : 'F', 0.4);
    deco();
    return;
  }
  if (/bar room|saloon/.test(n)) {
    const L = Math.min(rw * 0.55, 5);
    wallPut(c, rm, F.bottles(Math.min(L, 3.6)), 'B', 0.5);
    const ct = F.counter(L, 1);
    midPut(c, rm, ct, 0.38, 0.25, PI);
    for (const u of [0.21, 0.79]) midPut(c, rm, F.table(0.9, 0.9, 4, true), u, 0.72, R());
    midPut(c, rm, F.cardTable(), 0.5, 0.68, PI / 4);
    wallPut(c, rm, F.piano(), 'R', 0.35);
    wallPut(c, rm, F.stove(ch), 'L', 0.5);
    wallPut(c, rm, F.antlers(), 'L', 0.2, 0, 2.2);
    wallPut(c, rm, F.picture(1.2, 0.7), 'R', 0.75, 0, 1.8);
    const buckets = [0.3, 0.7].map((u) => {
      const bucket = F.bucket();
      midPut(c, rm, bucket, u, 0.92);
      return bucket;
    });
    if (o.bucketModel) {
      // Keep the measured pails out of the static bake until the model arrives.
      for (const bucket of buckets) bucket.userData.keep = true;
      loadModel(o.bucketModel)
        .then((model) => {
          model.rotation.y = PI;
          model.traverse((part) => {
            if (part instanceof T.Mesh) part.castShadow = part.receiveShadow = true;
          });
          for (const bucket of buckets) {
            bucket.clear();
            bucket.add(model.clone());
          }
        })
        .catch((error) => console.error('Could not load bar bucket', error));
    }
    return;
  }
  if (/dining/.test(n)) {
    const L = Math.min(rw - 1.6, 5.5);
    midPut(c, rm, F.benchT(L), 0.5, 0.5);
    wallPut(c, rm, F.stove(ch), 'L', 0.5);
    wallPut(c, rm, F.antlers(), 'B', 0.5, 0, 2);
    wallPut(c, rm, F.shelf(1.6, 1.1), 'R', 0.3);
    wallPut(c, rm, F.clock(), 'R', 0.8);
    wallPut(c, rm, F.picture(), 'B', 0.15, 0, 1.7);
    return;
  }
  if (/^shop|store floor/.test(n)) {
    wallPut(c, rm, F.shelf(Math.min(rw - 0.6, 4), 2.1), 'B', 0.5);
    if (rd > 3.5) wallPut(c, rm, F.shelf(Math.min(rd - 1.2, 3), 2), 'L', 0.4);
    const ct = F.counter(Math.min(rw * 0.5, 3));
    const sc = F.scale();
    sc.position.set(0.35, 1.06, 0.35);
    ct.add(sc);
    midPut(c, rm, ct, 0.62, 0.3, PI);
    pile(c, rm, lerp(rm.x0, rm.x1, 0.2), lerp(rm.z0, rm.z1, 0.8), 4);
    wallPut(c, rm, F.stove(ch), 'R', 0.75);
    midPut(c, rm, F.barrel(), 0.45, 0.75);
    midPut(c, rm, F.chair(), 0.4, 0.86, 0.5);
    midPut(c, rm, F.chair(), 0.52, 0.88, -0.6);
    return;
  }
  if (/post office/.test(n)) {
    wallPut(c, rm, F.pigeon(), 'B', 0.5);
    const ct = F.counter(Math.max(1.2, rw - 1.25));
    midPut(c, rm, ct, 0.65, 0.22, PI);
    for (let i = 0; i < 2; i++) midPut(c, rm, F.sack(), 0.3 + i * 0.4, 0.85);
    wallPut(c, rm, F.notice(), 'L', 0.6);
    return;
  }
  if (/front desk/.test(n)) {
    const ct = F.counter(Math.min(rw - 0.6, 2.4));
    midPut(c, rm, ct, 0.4, 0.22, PI);
    wallPut(c, rm, F.pigeon(), 'B', 0.3);
    wallPut(c, rm, F.clock(), 'L', 0.7);
    wallPut(c, rm, F.hooks(4), 'L', 0.25);
    return;
  }
  if (/cell/.test(n)) {
    wallPut(c, rm, F.cot(), 'B', 0.5);
    midPut(c, rm, F.bucket(), 0.8, 0.6);
    return;
  }
  if (/office|assay|mine/.test(n) && !/post/.test(n)) {
    wallPut(c, rm, F.desk(), 'B', /assay/.test(n) ? 0.75 : 0.35);
    if (/assay/.test(n)) {
      wallPut(c, rm, F.furnace(), 'L', 0.4);
      const tb = F.table(1.2, 0.6, 0);
      const sc = F.scale();
      sc.position.y = 0.79;
      tb.add(sc);
      midPut(c, rm, tb, 0.4, 0.6);
      wallPut(c, rm, F.shelf(1.4, 1.6), 'R', 0.3);
    } else {
      wallPut(c, rm, F.rifles(), 'R', 0.35, 0, 0.1);
      wallPut(c, rm, F.notice(), 'L', 0.5);
      wallPut(c, rm, F.stove(ch), 'L', 0.85);
      if (/safe|claim/.test(t)) wallPut(c, rm, F.safe(), 'R', 0.85);
      else wallPut(c, rm, F.shelf(1.2, 1.8), 'R', 0.85);
    }
    return;
  }
  if (/kitchen|cook/.test(n)) {
    wallPut(c, rm, F.range(ch), 'B', 0.25);
    if (rw > 2.4) wallPut(c, rm, F.cupboard(), 'B', 0.8);
    wallPut(c, rm, F.pots(), 'B', 0.25, 0, 0);
    if (/stair/.test(t)) {
      wallPut(c, rm, F.table(0.8, 0.7, 0), 'B', 1);
      return;
    }
    if (rd < 4) {
      wallPut(c, rm, F.table(1.2, 0.7, 1), 'L', 0.85);
      return;
    }
    midPut(c, rm, F.table(1.2, 0.7, 2), 0.55, 0.62);
    wallPut(c, rm, F.barrel(), rm.frontRow ? 'R' : 'F', 0.9);
    pile(c, rm, rm.x0 + 0.6, (rm.z0 + rm.z1) / 2, 2);
    return;
  }
  if (/forge/.test(n)) {
    wallPut(c, rm, F.forge(ch), 'L', 0.4);
    midPut(c, rm, F.anvil(), 0.45, 0.7);
    return;
  }
  if (/saw floor/.test(n)) {
    midPut(c, rm, F.saw(Math.min(rd - 1.8, 9)), 0.55, 0.4);
    pile(c, rm, rm.x0 + 0.8, rm.z1 - 1, 3);
    return;
  }
  if (/class/.test(n)) {
    wallPut(c, rm, F.blackboard(Math.min(rw - 2, 3)), 'B', 0.5);
    midPut(c, rm, F.desk(0), 0.2, 0.19);
    midPut(c, rm, F.globe(), 0.85, 0.2);
    const cols = Math.max(1, Math.floor((rw - 1.2) / 1.4)),
      rows = Math.max(1, Math.floor((rd - 3.2) / 1.15));
    for (let i = 0; i < cols; i++)
      for (let j = 0; j < rows; j++) {
        midPut(c, rm, F.schoolDesk(), (i + 0.5) / cols, (2.8 + j * 1.15) / rd, 0, true);
      }
    wallPut(c, rm, F.stove(ch), 'R', 0.5);
    wallPut(c, rm, F.picture(0.7, 0.5), 'L', 0.4, 0, 1.8);
    return;
  }
  if (/nave/.test(n)) {
    wallPut(c, rm, F.altar(), 'B', 0.5);
    for (let z = rm.z0 + 3.6; z < rm.z1 - 1.5; z += 1.05) {
      [-1, 1].forEach((v) => {
        const p = F.pew(rw / 2 - 1);
        midPut(c, rm, p, 0.5 + v * (0.25 + 0.3 / rw), (z + 0.22 - rm.z0) / rd, 0, true);
      });
    }
    wallPut(c, rm, F.organ(), 'L', 0.12);
    wallPut(c, rm, F.stove(ch), 'R', 0.6);
    return;
  }
  if (/stall/.test(n)) {
    const k = Math.max(1, Math.floor((rw - 0.4) / 2));
    for (let i = 0; i < k; i++) {
      const st = F.stall(Math.min(3.2, rd - 2.2), i % 3 !== 2);
      midPut(c, rm, st, (1.1 + i * 2) / rw, 0.35, 0, true);
    }
    pile(c, rm, rm.x1 - 1, rm.z1 - 1.2, 2);
    midPut(c, rm, F.hay(), 0.15, 0.85);
    return;
  }
  if (/tack/.test(n)) {
    wallPut(c, rm, F.saddles(), 'B', 0.5);
    wallPut(c, rm, F.shelf(1.2, 1.5), 'L', 0.6);
    midPut(c, rm, F.barrel(), 0.8, 0.7);
    return;
  }
  if (/barber/.test(n)) {
    midPut(c, rm, F.barber(), 0.5, 0.5, PI);
    wallPut(c, rm, F.wash(), 'B', 0.5);
    wallPut(c, rm, F.shelf(1, 1.2), 'L', 0.4);
    midPut(c, rm, F.chair(), 0.2, 0.8, 0.3);
    wallPut(c, rm, F.stove(ch), 'R', 0.3);
    return;
  }
  if (/surgery|treatment|doctor/.test(n)) {
    wallPut(c, rm, F.exam(), 'B', 0.35);
    wallPut(c, rm, F.cabinet(), 'R', 0.4);
    midPut(c, rm, F.chair(), 0.7, 0.7);
    wallPut(c, rm, F.desk(1), 'L', 0.75);
    return;
  }
  if (/drying/.test(n)) {
    wallPut(c, rm, F.rack(), 'B', 0.5);
    if (rd > 2.5) wallPut(c, rm, F.rack(), 'L', 0.6);
    wallPut(c, rm, F.stove(ch), 'R', 0.5);
    return;
  }
  if (/card room/.test(n)) {
    midPut(c, rm, F.cardTable(), 0.39, 0.5, PI / 4);
    wallPut(c, rm, F.lampT(), 'B', 0.15);
    wallPut(c, rm, F.picture(0.9, 0.6), 'B', 0.6, 0, 1.7);
    return;
  }
  if (/cloak/.test(n)) {
    wallPut(c, rm, F.hooks(Math.max(2, Math.floor(rw / 0.45))), 'B', 0.5);
    pile(c, rm, (rm.x0 + rm.x1) / 2, rm.z1 - 0.7, 2);
    wallPut(c, rm, F.wood(), 'L', 0.7);
    return;
  }
  if (/store|storage|lumber|coal|tool|linen|box room|filing|stores|iron/.test(n)) {
    if (rw > 1.8) wallPut(c, rm, F.shelf(Math.min(rw - 0.6, 2.4), 1.9), 'B', 0.5);
    pile(
      c,
      rm,
      lerp(rm.x0, rm.x1, 0.35),
      lerp(rm.z0, rm.z1, 0.65),
      Math.min(6, Math.round((rw * rd) / 3)),
    );
    if (/lumber/.test(n)) {
      const boards = new T.Group();
      for (let i = 0; i < 5; i++) ad(boards, bx(0.25, 0.08, rd * 0.8, W3), 0, 0.1 + i * 0.1, 0);
      midPut(c, rm, boards, 0.5, 0.5);
    }
    return;
  }
  /* living / main / one room / common / stove room */
  const hearth = /hearth/.test(t);
  wallPut(c, rm, hearth ? F.hearth(ch) : F.stove(ch), 'B', hearth ? 0.5 : 0.2);
  if (rw > 2.6 && rd > 2.6)
    midPut(
      c,
      rm,
      F.table(1.1, 0.75, /bunk|cards|card table/.test(t) ? 4 : 3),
      0.55,
      0.62,
      R() * 0.2,
    );
  if (rw > 3.2) midPut(c, rm, F.rocker(), 0.2, 0.35, 0.6);
  if (/loom/.test(t)) wallPut(c, rm, F.loom(), 'R', 0.4);
  else if (rw > 3) wallPut(c, rm, F.shelf(1.2, 1.8), 'R', 0.35);
  if (/ski|snowshoe/.test(t) || R() < 0.6) wallPut(c, rm, F.snowshoes(), 'L', 0.5, 0, 1.3);
  if (rw > 3) midPut(c, rm, F.rug(Math.min(2.2, rw - 1.4), Math.min(1.5, rd - 1.6)), 0.55, 0.62);
  wallPut(c, rm, F.wood(), 'L', 0.15);
  if (/ore|sample/.test(t)) wallPut(c, rm, F.shelf(1, 1.2), 'R', 0.8);
  if (/bunk/.test(t)) {
    const b = F.bunk();
    wallPut(c, rm, b, 'R', 0.7);
  }
  deco();
}
