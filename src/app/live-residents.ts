import { Mesh, Vector3 } from 'three';
import * as E from '../engine';
import type { Activity, Pose, ResidentView } from '../sim/residents';
import { clearInside, setInside, showB } from './buildings';
import { $, cap, reduce, showStage } from './dom';
import { following, startFollow, stopFollow } from './follow';
import { fly } from './scene';
import { oc, state, town } from './state';
import { WK, walkStop } from './walk';

/* Residents of the shared world. The server moves them. The page replays their last steps. */

interface Snapshot {
  time: number;
  paused: boolean;
  fast: boolean;
  /** `trail` holds the poses of the last seconds, oldest first. */
  residents: (ResidentView & { trail: Pose[] })[];
}

const TEXT: Record<Exclude<Activity, 'toErrand' | 'atErrand'>, string> = {
  asleep: 'Asleep in bed',
  toWork: 'Walking to the bar',
  opening: 'Getting the bar ready',
  working: 'Behind the bar',
  toBed: 'Walking to bed',
  idle: 'Taking a rest',
};
/** One pose, or two that an arm moves between. */
type Arm = E.ArmPose | [E.ArmPose, E.ArmPose];
/** What someone does at one place of an errand. The right arm comes first. */
interface Task {
  going: string;
  there: string;
  arms?: [Arm | undefined, Arm | undefined];
  seated?: boolean;
}
const ON_TABLE: E.ArmPose = { raise: 0.15, bend: 1.1, across: 0.35 };
const TO_MOUTH: E.ArmPose = { raise: 1.2, bend: 2, across: 0.95 };
const WASH: Arm = [
  { raise: 0.5, bend: 0.5, across: 1.1 },
  { raise: 0.7, bend: 0.9, across: 1.1 },
];
const STIR: Arm = [
  { raise: 0.3, bend: 0.7, across: 0.35 },
  { raise: 0.45, bend: 0.6, across: 0.1 },
];
const WARM: Arm = { raise: 0.6, bend: 0.6 };
const ERRANDS: Record<string, Task[]> = {
  'front-door': [{ going: 'Walking to the front door', there: 'Checking the front door' }],
  'porch-lamp': [
    {
      going: 'Walking to the porch lamp',
      there: 'At the porch lamp',
      arms: [undefined, { raise: 2.7, bend: 0 }],
    },
  ],
  wash: [{ going: 'Going to wash', there: 'Washing', arms: [WASH, WASH] }],
  'kitchen-meal': [
    { going: 'Walking to the kitchen', there: 'Cooking', arms: [STIR, undefined] },
    {
      going: 'Sitting down to eat',
      there: 'Eating in the kitchen',
      arms: [[ON_TABLE, TO_MOUTH], ON_TABLE],
      seated: true,
    },
  ],
  'bar-meal': [
    {
      going: 'Getting a cold meal',
      there: 'Eating behind the bar',
      arms: [[ON_TABLE, TO_MOUTH], undefined],
    },
  ],
  porch: [{ going: 'Walking to the porch', there: 'Getting some air on the porch' }],
  stove: [{ going: 'Walking to the stove', there: 'Warming up at the stove', arms: [WARM, WARM] }],
};

function describe({ activity, errand, stop, waiting }: ResidentView): string {
  if (waiting) return 'Waiting. The way is blocked';
  if (activity === 'toErrand') return ERRANDS[errand!][stop].going;
  if (activity === 'atErrand') return ERRANDS[errand!][stop].there;
  return TEXT[activity];
}

/** Words for a need below 25, 75 and 100 percent and at its worst. He acts from 75. */
const HUNGER = ['Full', 'A bit hungry', 'Hungry', 'Very hungry'];
const TIREDNESS = ['Rested', 'A bit tired', 'Tired', 'Very tired'];

function showNeed(id: string, words: string[], percent: number): void {
  const word = words[percent < 25 ? 0 : percent < 75 ? 1 : percent < 100 ? 2 : 3];
  const meter = $<HTMLElement>(id);
  meter.setAttribute('aria-valuenow', String(percent));
  meter.setAttribute('aria-valuetext', word);
  meter.querySelector<HTMLElement>('i')!.style.setProperty('--level', percent + '%');
  const label = meter.querySelector('span')!;
  if (label.textContent !== word) label.textContent = word;
}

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
/** Radians per second of arms at work. */
const PACE = 3;
/** Tops of a saloon chair and of a mattress above the floor. */
const SEAT = 0.46;
const BED = 0.59;
/** The same cloth as on the beds. */
const BLANKET = 'flat:#b8a888';
const BOWL = 'flat:#8a5a34';

const mix = (a: number, b: number, t: number) => a + (b - a) * t;

/** The arm at `t`, from 0 to 1 between its two poses. */
function armAt(arm: Arm | undefined, t: number): E.ArmPose | undefined {
  if (!Array.isArray(arm)) return arm;
  const [a, b] = arm;
  return {
    raise: mix(a.raise, b.raise, t),
    bend: mix(a.bend, b.bend, t),
    across: mix(a.across ?? 0, b.across ?? 0, t),
  };
}

/** Where someone is at `time`. Drops the poses that are over. */
function poseAt(poses: Pose[], time: number): Pose {
  while (poses.length > 1 && poses[1].time <= time) poses.shift();
  const [a, b] = poses;
  // People take a bed or leave a chair at once. Everything else is a walk.
  const stays = a.activity === 'asleep' || a.activity === 'atErrand' || b?.activity === 'asleep';
  if (!b || time <= a.time || stays) return a;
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
  const figure = E.figure(root, 0, 0, 0, 0, BARMAN);
  const { group: body } = figure;
  body.traverse((part) => {
    if (!(part instanceof Mesh)) return;
    // Shadows are drawn once per view, so his would stay behind.
    part.receiveShadow = true;
    // Walls sink to show him. The same colours on him must stay.
    part.material = part.material.clone();
  });
  const blanket = E.add(root, E.bx(0.95, 0.34, 1.3, BLANKET), 0, 0.77, 0.32);
  blanket.receiveShadow = true;
  const bowl = E.add(root, E.cyl(0.13, 0.08, 0.07, 8, BOWL), 0, 0.785, 0.5);
  let working = 0;
  let phase = 0;
  let stride = 0;
  const floorAt = (y: number) =>
    Math.min((building.o.fl ?? 1) - 1, Math.floor((y - building.y + 0.6) / building.o.h!));

  /** Floor they are on, or null outside the walls. */
  const floor = () => {
    const { x, z } = building.model.group.worldToLocal(root.position.clone());
    const { w, d } = building.o;
    return Math.abs(x) < w / 2 && Math.abs(z) < d / 2 ? floorAt(root.position.y) : null;
  };

  return {
    building,
    body,
    floor,
    isSeated: () => bowl.visible,
    poses: [first] as Pose[],
    /** Turn the camera to them: a cutaway around them, or the porch from the steps. */
    find() {
      const { group } = building.model;
      showB(building.no);
      const level = floor();
      if (level !== null) {
        setInside(st, building, 'cut', level);
        // Steep enough to look over the inside walls. The front wall is too close for that.
        const { z } = building.model.group.worldToLocal(root.position.clone());
        const side = building.o.d / 2 - z < 3 ? Math.PI : 0;
        const camera = new Vector3().setFromSphericalCoords(12, 0.45, building.ry + side - 0.3);
        fly(camera.add(root.position), root.position.clone());
        return;
      }
      if (WK.on) walkStop();
      clearInside(st);
      oc.minDistance = 2;
      const at = (x: number, y: number, z: number) => group.localToWorld(new Vector3(x, y, z));
      fly(at(1.2, 1.8, 12.5), at(0, 1.9, 7.5));
    },
    show(pose: Pose, seconds: number, paused: boolean) {
      const asleep = pose.activity === 'asleep';
      const task = pose.activity === 'atErrand' ? ERRANDS[pose.errand!][pose.stop] : null;
      const seated = !!task?.seated;
      const moved = Math.hypot(pose.x - root.position.x, pose.z - root.position.z);
      root.position.set(pose.x, pose.y, pose.z);
      root.rotation.y = pose.heading;
      blanket.visible = asleep;
      bowl.visible = seated;
      // Large moves are a fast clock or a jump. Keep the legs readable.
      phase += Math.min(0.6, (moved / STRIDE) * Math.PI * 2);
      stride = mix(stride, !asleep && !reduce && moved > 0 ? 1 : 0, Math.min(1, seconds * 8));
      if (!paused && !reduce) working += seconds * PACE;
      const t = (1 - Math.cos(working)) / 2;
      E.poseFigure(figure, {
        phase,
        stride,
        asleep,
        seat: seated ? SEAT : undefined,
        bed: asleep ? BED : undefined,
        arms: task?.arms && [armAt(task.arms[0], t), armAt(task.arms[1], t)],
      });
      const cut = st.ins?.mode === 'cut' && st.ins.p === building ? st.ins.fl : Infinity;
      root.visible = floorAt(pose.y) <= cut;
    },
  };
}

export function connectResidents(): void {
  const people = new Map<string, ReturnType<typeof addResident>>();
  let latest: Snapshot | undefined;
  let received = 0;
  let frame = 0;

  function draw(): void {
    if (!latest) return;
    const now = performance.now();
    const elapsed = now - frame;
    frame = now;
    const rate = latest.paused ? 0 : latest.fast ? 600 : 60;
    const goal = latest.time + (rate && (now - received - DELAY) * rate);
    const next = state.shownTime + elapsed * rate;
    const wanted = next + (goal - next) * Math.min(1, elapsed / CATCH_UP);
    // Never run past the known steps. The lamp would change before he gets there.
    state.shownTime = Math.min(latest.time, Math.max(state.shownTime, wanted));
    for (const person of people.values())
      person.show(
        poseAt(person.poses, state.shownTime),
        Math.min(0.1, elapsed / 1000),
        latest.paused,
      );
  }

  function receive(data: Snapshot): void {
    const now = performance.now();
    const lost =
      reduce ||
      !latest ||
      now - received > LOST ||
      data.time < latest.time ||
      data.time - state.shownTime > CLOCK_JUMP;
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
      state.shownTime = data.time;
      frame = now;
      draw();
    }
    const [first] = data.residents;
    const text = describe(first);
    const line = first.name + ' · ' + text;
    const status = $('residentState');
    if (status.textContent !== line) {
      status.textContent = line;
      if (following(people.get(first.id)!)) cap(first.name, text + '.');
    }
    showNeed('residentHunger', HUNGER, first.hunger);
    showNeed('residentTiredness', TIREDNESS, first.tiredness);
    $('resident').hidden = false;
    $('residentShow').onclick = () => {
      people.get(first.id)!.find();
      cap(first.name, text + '.');
      showStage();
    };
    $('residentFollow').onclick = () => {
      const person = people.get(first.id)!;
      if (following(person)) {
        stopFollow();
        return;
      }
      showB(person.building.no);
      startFollow(person);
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
