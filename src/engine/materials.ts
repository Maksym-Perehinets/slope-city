import * as T from 'three';
import { tex } from './textures';

/**
 * A material key: `'kind:#rrggbb'`, e.g. `'plank:#7a5636'`, `'col:#..'` (plain),
 * `'flat:#..'` (flat shaded), `'glow:#..'` (unlit). A material object passes through.
 */
export type MatKey = string | T.Material;

/* ---------- materials ---------- */
const MC: Record<string, T.Material> = {};

/** Phong material with no specular light, for the matte pixel look. */
export const ph = (o: T.MeshPhongMaterialParameters): T.MeshPhongMaterial =>
  new T.MeshPhongMaterial({ specular: 0, shininess: 0, ...o });

const unlit = (o: T.MeshBasicMaterialParameters): T.MeshBasicMaterial => {
  const m = new T.MeshBasicMaterial(o);
  m.userData.noShadow = 1;
  return m;
};

/** Cached material for a key. The same key always returns the same material. */
export function material(k: string): T.Material;
export function material<M extends T.Material>(k: M): M;
export function material(k: MatKey): T.Material;
export function material(k: MatKey): T.Material {
  if (typeof k !== 'string') return k;
  if (MC[k]) return MC[k];
  const i = k.indexOf(':'),
    t = i < 0 ? k : k.slice(0, i),
    c = i < 0 ? '' : k.slice(i + 1);
  let m: T.Material;
  if (t === 'col') m = ph({ color: c });
  else if (t === 'flat') m = ph({ color: c, flatShading: true });
  else if (t === 'glow') m = unlit({ color: c });
  else if (t === 'winL') {
    m = unlit({ map: tex('win', 1) });
    m.userData.win = 1;
  } else if (t === 'winD') m = unlit({ map: tex('win', 0) });
  else if (t === 'black') m = unlit({ color: 0x050302 });
  else if (t === 'moss' || t === 'reed' || t === 'glyph') {
    m = ph({ map: tex(t, c), alphaTest: 0.5, side: T.DoubleSide, transparent: false });
  } else if (t === 'sign') m = ph({ map: tex('sign', c) });
  else if (t === 'hole') m = unlit({ map: tex('hole', c) });
  else if (t === 'canvas') m = ph({ map: tex('canvas', c), side: T.DoubleSide });
  else if (t === 'leafF') m = ph({ map: tex('leaf', c), flatShading: true });
  else m = ph({ map: tex(t, c) });
  return (MC[k] = m);
}
