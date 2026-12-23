import type { PuffSource } from '../towns';
import * as T from 'three';
import { R, clamp, rr } from './random';
import { tex } from './textures';

const PI = Math.PI;

/** Draw dark seas on a 16 × 16 grid. Only a cool colour is a moon, so the sun stays plain. */
const moonFace = (material: T.MeshBasicMaterial, radius: number) => {
  material.onBeforeCompile = (shader) => {
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vDisk;')
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>\nvDisk = position.xy / ${radius.toFixed(1)};`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vDisk;')
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
        if (diffuse.b > diffuse.r) {
          vec2 p = (floor(vDisk * 8.) + .5) / 8.;
          float sea = min(length(p - vec2(-.35, .3)) - .33, length(p - vec2(.2, .45)) - .2);
          sea = min(sea, min(length(p - vec2(-.5, -.15)) - .25, length(p - vec2(.35, -.45)) - .2));
          if (sea < 0.) diffuseColor.rgb *= vec3(.76, .8, .87);
        }`,
      );
  };
};

/* ---------- sky, ranges, clouds, sprites ---------- */
export const sky = (root: T.Object3D) => {
  const sg = new T.SphereGeometry(600, 20, 14),
    c = new Float32Array(sg.attributes.position.count * 3);
  sg.setAttribute('color', new T.BufferAttribute(c, 3));
  const m = new T.Mesh(
    sg,
    new T.MeshBasicMaterial({
      vertexColors: true,
      side: T.BackSide,
      fog: false,
      depthWrite: false,
    }),
  );
  m.renderOrder = -3;
  m.userData.keep = 1;
  root.add(m);
  const disk = new T.Mesh(
    new T.CircleGeometry(18, 16),
    new T.MeshBasicMaterial({ color: 0xffffff, fog: false, depthWrite: false }),
  );
  moonFace(disk.material, 18);
  // Above the stars, below the clouds.
  disk.renderOrder = -1.5;
  disk.userData.keep = 1;
  root.add(disk);
  const st: number[] = [];
  for (let i = 0; i < 500; i++) {
    const a = R() * PI * 2,
      e = Math.asin(0.06 + R() * 0.94);
    st.push(Math.cos(a) * Math.cos(e) * 560, Math.sin(e) * 560, Math.sin(a) * Math.cos(e) * 560);
  }
  const sgeo = new T.BufferGeometry();
  sgeo.setAttribute('position', new T.Float32BufferAttribute(st, 3));
  const stars = new T.Points(
    sgeo,
    new T.PointsMaterial({
      color: 0xd6deff,
      size: 1,
      sizeAttenuation: false,
      fog: false,
      depthWrite: false,
    }),
  );
  stars.renderOrder = -2;
  root.add(stars);
  return {
    dome: m,
    disk,
    stars,
    paint(top: string, hor: string, low: string) {
      const a = new T.Color(top),
        b = new T.Color(hor),
        l = new T.Color(low),
        cc = new T.Color(),
        p = sg.attributes.position;
      for (let i = 0; i < p.count; i++) {
        const y = p.getY(i) / 600;
        if (y >= 0) cc.copy(b).lerp(a, Math.pow(clamp(y * 2.4, 0, 1), 0.6));
        else cc.copy(b).lerp(l, clamp(-y * 6, 0, 1));
        c[i * 3] = cc.r;
        c[i * 3 + 1] = cc.g;
        c[i * 3 + 2] = cc.b;
      }
      sg.attributes.color.needsUpdate = true;
    },
  };
};
export const range = (
  root: T.Object3D,
  o: {
    c: string;
    k?: string;
    n: number;
    r: number;
    rv: number;
    h0: number;
    h1: number;
    a0?: number;
    cx?: number;
    cz?: number;
  },
) => {
  const m = new T.MeshBasicMaterial({ color: o.c, fog: false });
  m.userData.range = o.k;
  for (let i = 0; i < o.n; i++) {
    const a = (i / o.n) * PI * 2 + R() * 0.25 + (o.a0 || 0),
      r = o.r + R() * o.rv,
      h = rr(o.h0, o.h1);
    const geo = new T.ConeGeometry(rr(30, 70), h, 6);
    const msh = new T.Mesh(geo, m);
    msh.position.set((o.cx || 0) + Math.cos(a) * r, h / 2 - 6, (o.cz || 0) + Math.sin(a) * r);
    msh.rotation.y = R() * 6;
    msh.userData.keep = 1;
    root.add(msh);
  }
  return m;
};
export const clouds = (
  root: T.Object3D,
  n: number,
  o: { c?: number; y0?: number; y1?: number },
) => {
  const out: T.Sprite[] = [];
  for (let i = 0; i < n; i++) {
    const m = new T.SpriteMaterial({
      map: tex('cloud', '#ffffff'),
      color: o.c || 0xffffff,
      fog: false,
      transparent: true,
      alphaTest: 0.5,
      depthWrite: false,
    });
    const s = new T.Sprite(m);
    const a = R() * PI * 2,
      r = rr(220, 420);
    s.position.set(Math.cos(a) * r, rr(o.y0 || 90, o.y1 || 170), Math.sin(a) * r);
    const k = rr(50, 110);
    s.scale.set(k, k * 0.38, 1);
    s.renderOrder = -1;
    root.add(s);
    out.push(s);
  }
  return out;
};
/* rising puffs (smoke) */
export const puffs = (
  root: T.Object3D,
  pos: PuffSource['pos'],
  o: PuffSource['o'],
  list: PuffSource[],
) => {
  const ms2: T.Sprite[] = [];
  for (let i = 0; i < (o.n || 6); i++) {
    const m = new T.SpriteMaterial({
      map: tex('puff'),
      color: o.c || 0xbfb8b0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: true,
    });
    const s = new T.Sprite(m);
    root.add(s);
    ms2.push(s);
  }
  list.push({ pos, ms: ms2, o, ph: R() * 10 });
};
