import { Mesh, type Group } from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';
import { material } from './materials';

const templates = new Map<string, Group>();

/** Fetch the town's self-contained GLBs together. Retry only missing templates. */
export async function loadModels(assets: Record<string, string>): Promise<void> {
  const loader = new GLTFLoader();
  const results = await Promise.allSettled(
    Object.entries(assets).map(async ([path, url]) => {
      const file = path.slice(path.lastIndexOf('/') + 1);
      const id = file.slice(0, -4);
      if (templates.has(id)) return;
      try {
        const response = await fetch(url, { signal: AbortSignal.timeout(15000) });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const data = await response.arrayBuffer();
        const scene = await new Promise<Group>((resolve, reject) => {
          loader.parse(data, '', (gltf) => resolve(gltf.scene), reject);
        });
        templates.set(id, scene);
      } catch (cause) {
        throw new Error(`Could not load ${file}.`, { cause });
      }
    }),
  );
  for (const result of results) if (result.status === 'rejected') throw result.reason;
}

export function hasModel(id: string): boolean {
  return templates.has(id);
}

/** Resolve palette keys in placement order so network timing cannot change seeded textures. */
export function model(id: string): Group {
  const template = templates.get(id);
  if (!template) throw new Error(`Missing model ${id}.glb.`);
  const group = template.clone();
  group.traverse((part) => {
    if (part instanceof Mesh) part.material = material(part.material.name);
  });
  return group;
}
