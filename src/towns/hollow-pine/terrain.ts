/* The valley: river and street lines, ground heights, snow, roads and water. */
import * as T from 'three';
import * as E from '../../engine';
import { clamp, lerp, sm } from '../../engine';
import type { BuildingPlan, ColorFn, TownCtx } from '../types';

/* ---------- layout ---------- */
export const riverCenterX = (z: number) => 12 * Math.sin(z * 0.025) + 8;
export const streetCenterX = (z: number) => riverCenterX(z) - 32;
/** Change in the street's x per metre of z. */
export const streetBend = (z: number) => 0.3 * Math.cos(z * 0.025);
/** Height of the flat bench beside the river. */
export const valleyHeight = (z: number) => 2 - z * 0.035;
export const waterHeight = (z: number) => valleyHeight(z) - 1.3;

const groundNoise = (x: number, z: number) =>
  Math.sin(x * 0.07 + 1.3) * Math.cos(z * 0.06 - 0.7) +
  0.5 * Math.sin(x * 0.17 - z * 0.13 + 2) +
  0.25 * Math.sin(x * 0.41 + z * 0.37);

/** Height before the street and building pads are levelled. */
export const naturalHeight: E.HeightFn = (x, z) => {
  const offset = x - riverCenterX(z),
    fromRiver = Math.abs(offset),
    bench = valleyHeight(z);
  if (fromRiver < 5) return waterHeight(z) - 1.2 + (fromRiver / 5) ** 2 * 0.6;
  if (fromRiver < 9) return lerp(waterHeight(z) - 0.6, bench, sm((fromRiver - 5) / 4));
  const pastBank = fromRiver - 9;
  if (offset < 0)
    return (
      bench +
      pastBank * 0.07 +
      Math.max(0, pastBank - 52) * 0.75 +
      groundNoise(x, z) * 0.5 * sm(clamp(pastBank / 20, 0, 1))
    );
  return bench + pastBank * 0.22 + Math.max(0, pastBank - 30) * 0.55 + groundNoise(x, z) * 0.8;
};

export const bridgeZ = 13;
/** Half of the bridge span. */
export const bridgeReach = 11;
export const antlerCircle = { x: riverCenterX(-48) + 40, z: -48 };
export const mine = mineSite();
export const street = E.path([-68, -50, -30, -10, 10, 30].map((z) => [streetCenterX(z), z]));

function mineSite() {
  const x = streetCenterX(-56) - 52,
    z = -58,
    yaw = Math.PI / 2 + 0.3,
    y = naturalHeight(x, z);
  const [dx, dz] = E.rot2(0, 1, yaw);
  /** Drop per metre along the track. */
  const grade = (y - naturalHeight(x + dx * 11, z + dz * 11)) / 11;
  return { x, y, z, yaw, grade };
}

/** Grade the snow and track together, extending past the rails for the 2 m terrain grid. */
export function minePad(): E.Pad {
  const [dx, dz] = E.rot2(0, 1, mine.yaw);
  return {
    x: mine.x + dx * 5,
    z: mine.z + dz * 5,
    ry: mine.yaw,
    w: 6,
    d: 18,
    y0: mine.y + 4 * mine.grade,
    y1: mine.y - 14 * mine.grade,
  };
}

/* ---------- roads on the plan ---------- */
export function addRoads(ctx: TownCtx, chapel: BuildingPlan) {
  const snowTrack = '#b8aca0',
    westBankX = riverCenterX(bridgeZ) - bridgeReach,
    eastBankX = riverCenterX(bridgeZ) + bridgeReach,
    cabinPathX = streetCenterX(-48);
  const road = (pts: number[][], w: number, c: string) => ctx.lines.push({ pts, w, c });
  road(street.pts, 7, snowTrack);
  road(
    [
      [streetCenterX(bridgeZ), bridgeZ],
      [westBankX, bridgeZ],
    ],
    4,
    snowTrack,
  );
  road(
    [
      [westBankX, bridgeZ],
      [eastBankX, bridgeZ],
    ],
    4.6,
    '#9a3a2a',
  );
  road(
    [
      [eastBankX, bridgeZ],
      [chapel.x - 6, chapel.z - 1],
    ],
    3,
    snowTrack,
  );
  road(
    [
      [cabinPathX - 6, -48],
      [cabinPathX - 40, -48],
    ],
    2.5,
    snowTrack,
  );
}

/* ---------- snow ---------- */
const gridStep = 2;

/** Sample the same two triangles per cell as the snow mesh, including steep pad edges. */
export function snowHeight(height: E.HeightFn, x: number, z: number) {
  const x0 = Math.floor(x / gridStep) * gridStep,
    z0 = Math.floor(z / gridStep) * gridStep,
    x1 = x0 + gridStep,
    z1 = z0 + gridStep,
    u = (x - x0) / gridStep,
    v = (z - z0) / gridStep;
  return u + v <= 1
    ? height(x0, z0) * (1 - u - v) + height(x1, z0) * u + height(x0, z1) * v
    : height(x1, z1) * (u + v - 1) + height(x1, z0) * (1 - v) + height(x0, z1) * (1 - u);
}

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);
const mixColors = (a: number[], b: number[], t: number) =>
  a.map((v, i) => v + (b[i] - v) * clamp(t, 0, 1));

const colors = {
  darkRock: rgb('#6a6a70'),
  lightRock: rgb('#8a8a92'),
  thinSnow: rgb('#b8c2d0'),
  bareSlope: rgb('#7a7a80'),
  snow: rgb('#eef2fa'),
  shadedSnow: rgb('#d8e2f0'),
  street: rgb('#a89c90'),
  riverbed: rgb('#5a5a60'),
};

const groundColor: ColorFn = (x, _y, z, normalY) => {
  let color =
    normalY < 0.7
      ? mixColors(colors.darkRock, colors.lightRock, 0.5 + groundNoise(x * 2, z * 2) * 0.4)
      : normalY < 0.86
        ? mixColors(colors.thinSnow, colors.bareSlope, (0.86 - normalY) / 0.16)
        : mixColors(colors.snow, colors.shadedSnow, 0.5 + groundNoise(x * 3, z * 3) * 0.5);
  const fromStreet = E.near(street, x, z).d;
  if (fromStreet < 4.5 && normalY > 0.9)
    color = mixColors(colors.street, color, sm(fromStreet / 4.5));
  const fromRiver = Math.abs(x - riverCenterX(z));
  if (fromRiver < 6)
    color = mixColors(colors.riverbed, color, sm(clamp((fromRiver - 4) / 2, 0, 1)));
  return color.map((v) => v * 1.05);
};

/** Level the street and `ctx.pads`, set the town's height functions and add the snow mesh. */
export function addGround(ctx: TownCtx) {
  ctx.H = (x, z) => {
    let height = naturalHeight(x, z);
    const nearest = E.near(street, x, z);
    if (nearest.d < 8) {
      const t = sm(clamp((nearest.d - 5) / 3, 0, 1));
      height = lerp(naturalHeight(nearest.x, nearest.z), height, t);
    }
    return E.pads(x, z, height, ctx.pads ?? []);
  };
  ctx.W = (_x, z) => waterHeight(z);
  ctx.C = groundColor;
  const size = 440;
  E.terrain(ctx.root, { size, seg: size / gridStep, H: ctx.H, cast: true, C: ctx.C });
}

/* ---------- river ---------- */
export function addRiver(ctx: TownCtx) {
  const positions: number[] = [],
    uvs: number[] = [],
    halfWidth = 5.5,
    step = 4;
  for (let z = -220; z < 220; z += step) {
    const next = z + step;
    const corners = [
      [riverCenterX(z) - halfWidth, waterHeight(z), z],
      [riverCenterX(z) + halfWidth, waterHeight(z), z],
      [riverCenterX(next) + halfWidth, waterHeight(next), next],
      [riverCenterX(next) - halfWidth, waterHeight(next), next],
    ];
    [0, 2, 1, 0, 3, 2].forEach((i) => {
      positions.push(...corners[i]);
      uvs.push((corners[i][0] - riverCenterX(z)) / 4, corners[i][2] / 4);
    });
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('uv', new T.Float32BufferAttribute(uvs, 2));
  geometry.computeVertexNormals();
  const texture = E.tex('water', '#ffffff').clone();
  texture.needsUpdate = true;
  const material = new T.MeshPhongMaterial({
    map: texture,
    color: '#2a4a52',
    transparent: true,
    opacity: 0.88,
    specular: 0x8aa0b0,
    shininess: 40,
    side: T.DoubleSide,
  });
  const river = new T.Mesh(geometry, material);
  river.userData.keep = 1;
  ctx.root.add(river);
  ctx.water = material;
  ctx.anim.push((t) => texture.offset.set(0, -t * 0.12));
}
