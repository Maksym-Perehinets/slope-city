import * as E from '../engine';
import * as T from 'three';
import { towns } from '../towns';
import { clearInside, setInside } from './buildings';
import { debug } from './debug';
import { $, reduce } from './dom';
import { cam, oc, S, state, view } from './state';
import type { Shot, TownCtx, ViewShot } from '../towns';
import type { TownState } from './types';

/* Build a town scene, set its mood, animate and draw it, move the camera. */
export function build(i: number): TownState {
  if (S[i]) return S[i];
  const v = towns[i];
  E.seed(v.seed);
  const scene = new T.Scene();
  const ctx: TownCtx = {
    root: scene,
    H: () => 0,
    shots: [],
    lamps: [],
    anim: [],
    puffs: [],
    wisps: [],
    places: [],
    smoke: [],
  };
  const sky = E.sky(scene);
  v.build(ctx);
  v.shots = ctx.shots;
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
  E.bake(scene);
  const pool = [0, 1, 2].map(() => {
    const l = new T.PointLight(0xffc070, 0, 9, 1.2);
    scene.add(l);
    return l;
  });
  const st: TownState = { v, scene, ctx, sky, hemi, sun, cx, cz, pool };
  S[i] = st;
  return st;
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
  if (st.ctx.water) {
    st.ctx.water.color.set(m.water);
    if (st.ctx.water.emissive && st.v.id === 'sulfur')
      st.ctx.water.emissive.set(m.water).multiplyScalar(m.wi * 0.5);
  }
  st.pl = m.pl;
}
export function applyPost(st: TownState): void {
  const m = st.v.moods[st.mood!];
  (E.material('winL') as T.MeshBasicMaterial).color.set(m.win);
  const on = $<HTMLInputElement>('post').checked;
  view.post.uniforms.lv.value = on ? m.lv : 255;
  view.post.uniforms.dz.value = on ? m.dz : 0;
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
      if (e.o.mist) {
        s.position.set(
          e.pos[0] + Math.sin(t * 0.05 + i) * 3,
          e.pos[1] + age * 1.5,
          e.pos[2] + Math.cos(t * 0.04 + i) * 3,
        );
        const k = e.o.size * (0.8 + age * 0.5);
        s.scale.set(k, k * 0.3, 1);
        s.material.opacity = Math.sin(age * Math.PI) * e.o.a;
      } else {
        s.position.set(e.pos[0] + age * 2.2, e.pos[1] + age * e.o.h, e.pos[2] + age * 0.8);
        const k = e.o.size * (0.5 + age * 1.6);
        s.scale.set(k, k, 1);
        s.material.opacity = e.o.a * (1 - age) * Math.min(1, age * 6);
      }
    });
  });
  c.wisps.forEach((w) => {
    w.s.position.set(
      w.p[0] + Math.sin(t * 0.4 + w.ph) * 1.5,
      w.p[1] + Math.sin(t * 0.9 + w.ph) * 0.5,
      w.p[2] + Math.cos(t * 0.3 + w.ph) * 1.5,
    );
    w.s.material.opacity = 0.55 + 0.4 * Math.sin(t * 3 + w.ph * 7);
  });
  const pl = st.pl ?? 1;
  c.lamps.forEach((o) => {
    if (o.fl === 'p') o.l.intensity = o.b * pl * (0.7 + 0.3 * Math.sin(t * 1.6));
    else if (o.fl) o.l.intensity = o.b * pl * (0.86 + Math.random() * 0.22);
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
  if (reduce) {
    cam.position.copy(P);
    oc.target.copy(G);
    oc.update();
    return;
  }
  state.tw = { p0: cam.position.clone(), t0: oc.target.clone(), P, G, s: performance.now() };
}
/* thumbnails of a town */
export function snap(st: TownState, sh: Shot, canvas: HTMLCanvasElement): void {
  setMood(st, sh.m || 'a');
  applyPost(st);
  if (sh.ins) {
    st.list ??= st.ctx.places.filter((p) => !p.mark);
    const p = st.list.find((q) => q.n === sh.ins.n);
    if (p) setInside(st, p, sh.ins.mode, sh.ins.fl, true);
  } else place(st, sh);
  tick(st, 3);
  draw(st);
  if (sh.ins) clearInside(st);
  const c = canvas.getContext('2d')!;
  c.imageSmoothingEnabled = false;
  c.drawImage(view.r.domElement, 0, 0, canvas.width, canvas.height);
}
