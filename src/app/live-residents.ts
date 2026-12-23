import * as E from '../engine';
import type { Activity, Pose, ResidentView } from '../sim/residents';
import { setInside, showB } from './buildings';
import { $, cap, reduce, showStage } from './dom';
import { town } from './state';

/* Residents of the shared world. The server moves them. The page replays their last steps. */

interface Snapshot {
  time: number;
  paused: boolean;
  fast: boolean;
  /** `trail` holds the poses of the last seconds, oldest first. */
  residents: (ResidentView & { trail: Pose[] })[];
}

const TEXT: Record<Activity, string> = {
  asleep: 'Asleep in bed',
  toWork: 'Walking to the bar',
  opening: 'Getting the bar ready',
  working: 'Behind the bar',
  toBed: 'Walking to bed',
};

/** Fixed looks, so drawing him takes nothing from the seeded random numbers. */
export const BARMAN: E.PersonOpts = {
  coat: '#5a2a24',
  pants: '#2a2a30',
  skin: '#c89a7a',
  hair: '#3a2416',
  apron: '#d8ceb8',
  hat: '#000000',
  nohat: true,
  long: false,
  arms: 0,
  s: 0.96,
};

/** The view runs this many milliseconds late, so the next steps are usually here in time. */
const DELAY = 1500;
/** Time to correct most of a small clock difference. */
const CATCH_UP = 2000;
/** After a gap this long the missing steps are gone. Start again from the latest place. */
const LOST = 2500;
/** The same for a jump of the clock. Longer than the delay at the fast speed. */
const CLOCK_JUMP = 45 * 60 * 1000;
/** A fast walk from bed to bar has about 90. */
const MOST_POSES = 400;
/** Metres walked in one full swing of both legs. */
const STRIDE = 1.3;
const SWING = 0.55;
/** Middle of a body that lies on the mattress. */
const BED_HEIGHT = 0.74;
const HALF_LENGTH = 0.92;
/** The same cloth as on the beds. */
const BLANKET = 'flat:#b8a888';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** Where someone is at `time`. Drops the poses that are over. */
function poseAt(poses: Pose[], time: number): Pose {
  while (poses.length > 1 && poses[1].time <= time) poses.shift();
  const [a, b] = poses;
  if (!b || time <= a.time || a.activity === 'asleep' || b.activity === 'asleep') return a;
  const t = (time - a.time) / (b.time - a.time);
  const turn = Math.atan2(Math.sin(b.heading - a.heading), Math.cos(b.heading - a.heading));
  return {
    ...a,
    x: mix(a.x, b.x, t),
    y: mix(a.y, b.y, t),
    z: mix(a.z, b.z, t),
    heading: a.heading + turn * t,
  };
}

function addResident(first: ResidentView) {
  const st = town;
  const { buildings } = st.v.interiors;
  const building = st.list.find(({ n }) => buildings[n].building === first.building)!;
  // The outer group stands and turns. The figure inside it swings and lies down.
  const root = E.grp(st.scene);
  root.name = first.id;
  const { group: body, legs, arms } = E.figure(root, 0, 0, 0, 0, BARMAN);
  // Shadows are drawn once per view, so his would stay behind.
  body.traverse((part) => (part.receiveShadow = true));
  const blanket = E.add(root, E.bx(0.95, 0.34, 1.3, BLANKET), 0, 0.77, 0.32);
  blanket.receiveShadow = true;
  let phase = 0;
  let swing = 0;
  const floorAt = (y: number) =>
    Math.min((building.o.fl ?? 1) - 1, Math.floor((y - building.y + 0.6) / building.o.h!));

  return {
    poses: [first] as Pose[],
    building,
    floor: () => floorAt(root.position.y),
    show(pose: Pose, seconds: number) {
      const asleep = pose.activity === 'asleep';
      const moved = Math.hypot(pose.x - root.position.x, pose.z - root.position.z);
      root.position.set(pose.x, pose.y, pose.z);
      root.rotation.y = pose.heading;
      blanket.visible = asleep;
      body.rotation.x = asleep ? -Math.PI / 2 : 0;
      body.position.set(0, asleep ? BED_HEIGHT : 0, asleep ? HALF_LENGTH : 0);
      // Large moves are a fast clock or a jump. Keep the legs readable.
      phase += Math.min(0.6, (moved / STRIDE) * Math.PI * 2);
      swing = mix(swing, !asleep && !reduce && moved > 0 ? SWING : 0, Math.min(1, seconds * 8));
      const angle = Math.sin(phase) * swing;
      legs.forEach((leg, i) => (leg.rotation.x = i ? -angle : angle));
      arms.forEach((arm, i) => (arm.rotation.x = i ? angle : -angle));
      const cut = st.ins?.mode === 'cut' && st.ins.p === building ? st.ins.fl : Infinity;
      root.visible = floorAt(pose.y) <= cut;
    },
  };
}

export function connectResidents(): void {
  const people = new Map<string, ReturnType<typeof addResident>>();
  let latest: Snapshot | undefined;
  let received = 0;
  /** Clock time on screen. */
  let shown = 0;
  let frame = 0;

  function draw(): void {
    if (!latest) return;
    const now = performance.now();
    const elapsed = now - frame;
    frame = now;
    const rate = latest.paused ? 0 : latest.fast ? 600 : 60;
    const goal = latest.time + (rate && (now - received - DELAY) * rate);
    const next = shown + elapsed * rate;
    shown = Math.max(shown, next + (goal - next) * Math.min(1, elapsed / CATCH_UP));
    for (const person of people.values())
      person.show(poseAt(person.poses, shown), Math.min(0.1, elapsed / 1000));
  }

  function receive(data: Snapshot): void {
    const now = performance.now();
    const lost =
      reduce ||
      !latest ||
      now - received > LOST ||
      data.time < latest.time ||
      data.time - shown > CLOCK_JUMP;
    latest = data;
    received = now;
    for (const resident of data.residents) {
      let person = people.get(resident.id);
      if (!person) people.set(resident.id, (person = addResident(resident)));
      if (lost) person.poses = [resident];
      const { poses } = person;
      for (const pose of [...resident.trail, resident])
        if (pose.time > poses[poses.length - 1].time) poses.push(pose);
      // Nothing uses them up while the view is scrolled away.
      if (poses.length > MOST_POSES) poses.splice(0, poses.length - MOST_POSES);
    }
    if (lost) {
      shown = data.time;
      frame = now;
      draw();
    }
    const [first] = data.residents;
    const text = first.waiting ? 'Waiting. The way is blocked' : TEXT[first.activity];
    const line = first.name + ' · ' + text;
    const state = $('residentState');
    if (state.textContent !== line) state.textContent = line;
    $('resident').hidden = false;
    $('residentShow').onclick = () => {
      const { building, floor } = people.get(first.id)!;
      showB(building.no);
      setInside(town, building, 'cut', floor());
      cap(first.name, text + '.');
      showStage();
    };
  }

  async function poll(): Promise<void> {
    try {
      const response = await fetch('/api/residents', { signal: AbortSignal.timeout(4000) });
      if (response.ok) receive(await response.json());
    } catch {
      // The lamp panel already says that the server is offline. He waits where he is.
    }
    setTimeout(poll, 1000);
  }
  town.ctx.anim.push(draw);
  void poll();
}
