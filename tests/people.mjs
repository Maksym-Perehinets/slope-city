/* The barman and the Pine Knot in Node, for residents.mjs, errands.mjs and needs.mjs. */
import { loadResidents, loadTown } from '../server/town.mjs';

export const minute = 60000;
export const hour = 60 * minute;
export const day = 24 * hour;
export const world = await loadTown();
export const building = world.buildings.find(({ id }) => id === 'pine-knot-saloon');
export const residents = await loadResidents();
export const openTown = residents.map;
export const id = 'pine-knot-barman';
export const lampId = 'pine-knot-porch-lamp';

/** Position on the floor plan of the saloon, with the height above its floor. */
export function onPlan({ x, y, z }) {
  const dx = x - building.x;
  const dz = z - building.z;
  const c = Math.cos(building.ry);
  const s = Math.sin(building.ry);
  return { x: dx * c - dz * s, y: y - building.y, z: dx * s + dz * c };
}

/** World wall from two points on the plan. */
export function wall(ax, az, bx, bz, y0, y1) {
  const c = Math.cos(building.ry);
  const s = Math.sin(building.ry);
  const at = (x, z) => [building.x + x * c + z * s, building.z - x * s + z * c];
  return [...at(ax, az), ...at(bx, bz), building.y + y0, building.y + y1];
}
export const blockedBy = (...walls) => ({ ...openTown, walls: [...openTown.walls, ...walls] });
/** A wall between the front door and the lamp. */
export const porchClosed = blockedBy(wall(-5.5, 6.6, 5.5, 6.6, 0, 3));

/** A wall in front of the range and the chair. The way through the kitchen stays free. */
export const kitchenClosed = blockedBy(wall(-5.3, -4.3, 0, -4.3, 0, 3));

/** A lamp in automatic mode. */
export const auto = (on) => ({ on, auto: true, changedAt: 0 });
/** Everyone and the lamp from one time to another. Off and automatic is the usual afternoon. */
export function run(people, from, to, tick = to - from, lamp = auto(false)) {
  const events = [];
  const poses = [];
  const observer = {
    event: (event) => events.push(event),
    pose: (_, pose) => poses.push(pose),
  };
  lamp = { ...lamp };
  for (let time = from; time < to; time += tick)
    people = residents.advance(
      people,
      time,
      Math.min(to, time + tick),
      { [lampId]: lamp },
      observer,
    );
  return { people, events, poses, lamp };
}

export const texts = ({ events }) => events.map(({ text }) => text);
export const lampTexts = (result) => texts(result).filter((text) => text.includes('lamp'));
/** A new world at `time` with its one resident and the lamp. */
export function worldAt(time, lamp) {
  const { people, lamp: now } = run(residents.start(17 * hour), 17 * hour, time, undefined, lamp);
  return { barman: people[0], lamp: now };
}

export const barmanAt = (time) => worldAt(time).barman;
/** Clock time from hours and minutes. */
export const minutes = (hours, value) => hours * hour + value * minute;
