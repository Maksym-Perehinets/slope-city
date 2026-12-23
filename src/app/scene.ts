import { snowfall } from './snow';
import * as E from '../engine';
import * as T from 'three';
import v from '../towns/hollow-pine/town';
import { debug } from './debug';
import { reduce } from './dom';
import { endFollow } from './follow';
import { allowSinking } from './see-through';
import { cam, oc, state, view } from './state';
import type { TownCtx, ViewShot } from '../towns';
import type { TownState } from './types';

/* Build a town scene, set its mood, animate and draw it, move the camera. */
export function build(): TownState {
  E.seed(v.seed);
  const scene = new T.Scene();
  const ctx: TownCtx = {
    root: scene,
    H: () => 0,
    C: () => [0.7, 0.6, 0.45],
    trees: [],
    obst: [],
    lines: [],
    shots: [],
    lamps: [],
    anim: [],
    puffs: [],
    places: [],
    smoke: [],
  };
  const sky = E.sky(scene);
  v.build(ctx);
  if (debug.DEBUGNAN)
    scene.traverse((obj) => {
      const o = obj as T.Mesh;
      if (o.geometry && o.geometry.attributes.position) {
        const a = o.geometry.attributes.position.array;
        for (let q = 0; q < a.length; q++)
          if (isNaN(a[q])) {
            console.error(
              'NAN',
              o.type,
              o.geometry.type,
              JSON.stringify(o.position),
              o.parent && o.parent.type,
              JSON.stringify(o.parent && o.parent.position),
            );
            break;
          }
      }
      if (
        ((o as T.Mesh).isMesh || (obj as T.Group).isGroup) &&
        (isNaN(o.position.x) || isNaN(o.position.y) || isNaN(o.position.z))
      )
        console.error(
          'NANPOS',
          o.type,
          o.geometry && o.geometry.type,
          JSON.stringify(o.position),
          o.parent && JSON.stringify(o.parent.position),
        );
    });
  const hemi = new T.HemisphereLight(0xffffff, 0x000000, 0.5);
  scene.add(hemi);
  const sun = new T.DirectionalLight(0xffffff, 1);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  Object.assign(sun.shadow.camera, {
    left: -v.sun,
    right: v.sun,
    top: v.sun,
    bottom: -v.sun,
    near: 1,
    far: 700,
  });
  sun.shadow.bias = -0.0012;
  sun.shadow.normalBias = 0.02;
  const cx = v.ext.x0 + v.ext.size / 2,
    cz = v.ext.z0 + v.ext.size / 2;
  sun.target.position.set(cx, 0, cz);
  scene.add(sun);
  scene.add(sun.target);
  ctx.smoke.forEach((p) =>
    E.puffs(
      scene,
      [p.x, p.y, p.z],
      { n: 6, c: 0xcfc8bf, size: 2.4, h: 10, a: 0.5, sp: 0.07 },
      ctx.puffs,
    ),
  );
  const snow = snowfall(ctx);
  E.bake(scene);
  allowSinking(scene);
  const pool = [0, 1, 2].map(() => {
    const l = new T.PointLight(0xffc070, 0, 9, 1.2);
    scene.add(l);
    return l;
  });
  const list = ctx.places.filter((p) => p.kind === 'building');
  return { v, scene, ctx, sky, hemi, sun, cx, cz, pool, snow, list };
}

export function vec(st: TownState, a: number[], abs?: boolean): T.Vector3 {
  const H = st.ctx.H,
    W = st.ctx.W;
  const g = Math.max(H(a[0], a[2]), W ? W(a[0], a[2]) : -1e9);
  return new T.Vector3(a[0], abs ? a[1] : a[1] + g, a[2]);
}
export function setMood(st: TownState, k: string): void {
  const m = st.v.moods[k];
  st.mood = k;
  st.sky.paint(m.top, m.hor, m.low);
  st.scene.fog = new T.Fog(m.fog, m.fn, m.ff);
  st.scene.background = new T.Color(m.fog);
  const d = new T.Vector3(...m.sd).normalize();
  st.sun.color.set(m.sun);
  st.sun.intensity = m.si;
  st.sun.position.copy(st.sun.target.position).addScaledVector(d, 300);
  st.hemi.color.set(m.hs);
  st.hemi.groundColor.set(m.hg);
  st.hemi.intensity = m.hi;
  st.ctx.lamps.forEach((o) => (o.l.intensity = o.b * m.pl));
  st.dir = d;
  st.sky.disk.visible = !!m.disk;
  if (m.disk) st.sky.disk.material.color.set(m.disk);
  st.sky.stars.visible = !!m.stars;
  if (st.ctx.rn) st.ctx.rn.color.set(m.rn);
  if (st.ctx.rf) st.ctx.rf.color.set(m.rf);
  (st.ctx.cl || []).forEach((c) => c.material.color.set(m.cl));
  st.ctx.water?.color.set(m.water);
  st.pl = m.pl;
  (E.material('winL') as T.MeshBasicMaterial).color.set(m.win);
  view.post.uniforms.lv.value = m.lv;
  view.post.uniforms.dz.value = m.dz;
  view.post.uniforms.lift.value.set(...m.lift);
  view.post.uniforms.sat.value = m.sat;
  view.r.shadowMap.needsUpdate = true;
}
export function tick(st: TownState, t: number): void {
  const c = st.ctx;
  c.anim.forEach((f) => f(t));
  c.puffs.forEach((e) => {
    const n = e.ms.length;
    e.ms.forEach((s, i) => {
      const age = (((t * e.o.sp + i / n + e.ph) % 1) + 1) % 1;
      s.position.set(e.pos[0] + age * 2.2, e.pos[1] + age * e.o.h, e.pos[2] + age * 0.8);
      const k = e.o.size * (0.5 + age * 1.6);
      s.scale.set(k, k, 1);
      s.material.opacity = e.o.a * (1 - age) * Math.min(1, age * 6);
    });
  });
  const pl = st.pl ?? 1;
  c.lamps.forEach((o, i) => {
    if (!o.fl) return;
    const pulse = o.fl === 'p' ? 0.08 * Math.sin(t * 1.6) : 0.035 * Math.sin(t * 2.4 + i * 2);
    o.l.intensity = o.b * pl * (1 + pulse);
  });
}
export function draw(st: TownState): void {
  const s = st.sky;
  s.dome.position.copy(cam.position);
  s.stars.position.copy(cam.position);
  if (st.dir) {
    s.disk.position.copy(cam.position).addScaledVector(st.dir, 520);
    s.disk.lookAt(cam.position);
  }
  view.draw(st.scene, cam);
}
export function place(st: TownState, sh: ViewShot): void {
  cam.position.copy(vec(st, sh.p, sh.abs));
  oc.target.copy(vec(st, sh.g, sh.abs));
  oc.update();
}
export function fly(P: T.Vector3, G: T.Vector3): void {
  endFollow();
  if (reduce) {
    cam.position.copy(P);
    oc.target.copy(G);
    oc.update();
    return;
  }
  state.tw = { p0: cam.position.clone(), t0: oc.target.clone(), P, G, s: performance.now() };
}
