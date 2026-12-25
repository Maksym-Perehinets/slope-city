# Hollow Pine roadmap

**Goal.** Open Hollow Pine on a phone in the morning and find out what happened
overnight. Walk through the same town on a PC. Both devices see one history.

Phase 0 gave us a walkable browser preview. The next three phases use one place,
the Pine Knot saloon, to prove the website, art workflow and simulation work
together. The existing porch lamp gives us a small first experiment.
Phases 4–8 are a backlog for later.

## P0 · Efficient AI collaboration

- [x] P0.1 Share [project instructions](../AGENTS.md) between Codex and Claude.
- [x] P0.2 Load technical guides and [testing instructions](workflows/testing.md) by task.
- [x] P0.3 Map common requests to source files and checks in the [task index](INDEX.md).
- [x] P0.4 Provide [task and handoff templates](workflows/tasks.md).

Deferred

- [ ] P0.5 Package repeated testing and PR workflows as reusable skills.
- [ ] P0.6 Compare input tokens, searches and files opened for the same chair
      change before and after the reorganization. Check that both runs find
      the floor plan, collision and walking tests.
- [ ] P0.7 Evaluate advanced code indexing only if file discovery remains costly.

## What we have decided

- The website is the way in on both devices. An API lets the owner inspect and
  edit the world. Start in observer mode. Keep owner edits explicit and separate
  from any future ability to influence a resident's decisions.
- The handcrafted town is the starting point for every new world. Each world
  keeps its own changes. Opening a second browser never starts another world.
- Author buildings, interiors, roads, riverbanks, props and landmarks by hand.
  Use Blender for models. Scatter trees from a handmade asset library. Mountains
  and sky can be procedural. The mountain technique is still open.
- The simulation runs on an always-on host even when every browser is closed.
  Local AI models will eventually let us experiment with individual minds.
  These first three phases must work without a model running.

## 1. One town on phone and PC

**Question.** Can I change something from one device and trust what I see on another?

Keep the current Three.js viewer. Give the server responsibility for one saved
world and the API for reading and editing it. Start with one owner control for
the Pine Knot porch lamp. Keep camera position and viewing preferences local.
Give the lamp a permanent identity so changing its name or model preserves its
state. Only the owner can edit. Show when a change has been saved or rejected.

**Review it.** Switch the lamp on from a phone. Watch it light up on the PC
without refreshing. Close both clients, restart the service and reopen the town.
The lamp is still on. A viewer cannot switch it off. A fresh world starts with
the original lamp setting.

**Decide before remote use.** Pick the always-on host and how the owner signs
in from outside the home. A two-browser local demo is a useful first step.
Verify a real phone and PC before calling the phase complete.

## 2. A handcrafted Pine Knot

**Question.** Can we improve the art without having to rewrite the game?

Start with a Blender model for the same lamp. Try GLB as the format the browser
loads. Keep the editable source. Then hand-place a table, separate chairs and
the stove in the bar. Reuse the building shell. The room layout should drive
the visible furniture, floor plan and collision. Changing a description must
never move an object.

Keep the snowy valley, warm windows, low-poly shapes, 16 texture pixels per
metre and the fixed 560 × 315 view with reduced colours and dithering.
Compare the same street and interior views in Frost morning and Snowy evening.

**Review it.** Replace the lamp model and reopen the saved world from phase 1.
The lamp still works. Move a chair in the authored layout and re-export it
without editing game code. In a fresh world the chair, floor plan and collision
agree. The old spot is walkable and the door and stairs stay clear.

**Decide before expanding.** Judge the result on both devices, including how
quickly it loads and how easily an artist can make a second edit. Keep the rest
of the town intact until this room is convincing.

## 3. An evening without an audience

**Question.** Does anything happen when nobody is watching?

Let the server advance a clock independently of the website. Give the lamp an
automatic setting that turns it on at dusk and off at dawn. Preserve explicit
owner overrides. Record meaningful changes with their time and cause. Let the
owner pause or speed up a test world to inspect a full night in minutes.

**Review it.** Set the lamp to automatic and close every browser before dusk.
Return after dawn. The lamp is off again, but the history shows both changes,
each exactly once. Repeat with two viewers and confirm the clock runs at the
same speed. Restart the service and check that recorded events stay intact.

**Decide before longer runs.** Choose how a world handles host downtime.
For the first test, resume from the last saved time after a shutdown. A running
server with no viewers continues normally.

## Five days in the saloon

One step after another. Each is merged before the next starts.

- [x] **Day 1, Dec 25.** The barman has needs and people have jointed bodies.
      Large things outdoors are solid.
- [ ] **Day 2, Dec 26.** Day and night follow the town clock, with sunrise, daylight,
      dusk, the moon and warm windows.
- [ ] **Day 3, Dec 27.** The cook gets a room in the saloon and a kitchen
      shift, and cooks what others eat. Two people share doors and furniture.
- [ ] **Day 4, Dec 28.** Big Nils, the owner, moves in. People greet each other, talk
      and pass on news.
- [ ] **Day 5, Dec 29.** Food supplies come from the store and can run out. A morning
      report tells what happened overnight. Show a fast week without faults, then
      a fresh demo.

## Later phases · To do

### 4. First autonomous resident

- [x] Give the barman a bed, a shift and a route between the bedroom and bar.
- [x] Let him open up, use the lamp and close for the night.
- [x] Give him basic needs.
- [x] Check that he can recover from a blocked route and resume his routine
      after a save.
- [x] Follow him on either device.
- [ ] Keep basic actions working when the local model is offline.

### 5. Experiments with local AI

- [ ] Give a resident perception, memories, beliefs, emotions, goals and a
      personality. Let the owner inspect what the resident saw, remembered
      and chose. Keep private knowledge separate from the town's event log.
- [ ] Replay the same evening from a saved snapshot. Vary one thing at a time,
      such as memory, reflection, model or fine-tuning. Compare behaviour,
      response time and hardware use. Only allow actions the world can carry out.

### 6. A small community

- [ ] Bring Big Nils and the cook into the saloon. Give them separate routines,
      possessions and relationships. Let them share news and disagree.
- [ ] Watch one meal service, then run several days at high speed. Check that
      people can share doors and furniture and remember their interactions.

### 7. A working town and economy

- [ ] Connect the store and saloon with a delivery. Track stock, ownership,
      prices and payments. See how the cook responds when supplies run out.
- [ ] Expand through the sheriff's office, lodge, workshops, homes and remaining
      buildings toward 37 residents. Add visitors, jobs, wages and trade.
      Give each resident a home and replace decorative crowds as people arrive.
- [ ] Let the owner review overnight events, follow a resident or business
      and compare independent saves that began with the same town.

### 8. A town that changes over time

- [ ] Start with a repair. Then let residents build extensions, move homes,
      form families, start businesses and eventually establish new settlements.
      Each change needs a cause, resources, time and a place in the history.
- [ ] Keep changes to trees, buildings and possessions across restarts. Update
      appearance, collision, ownership and routes together. Preserve day zero.
- [ ] Explore optional intervention. Introduce a circumstance or suggestion,
      record it in the history and observe how residents respond. Keep
      observation the default.

### Work to carry across phases

- [ ] Extend the Blender workflow to buildings, props, animated residents,
      horses and trees. Keep procedural forests clear of authored paths.
- [ ] Add weather, snowfall, wear, warm interior light and spatial sound.
      Check the same scenes on phone and PC as the town grows.
- [ ] Support owner edits to objects and surroundings on both devices.
      Keep experimental worlds separate from the original town.

## How to lead the work without writing code

Give one agent one observable outcome at a time. Practice a different skill
in each phase. Keep the first request small enough to review in a few minutes.

| Phase | Skill to practice | What to ask the agent to show |
|---|---|---|
| 1 | Define success before coding | Two browsers agreeing on the lamp, a failed edit and a restart |
| 2 | Give precise visual feedback | Matched before and after views, plus a walk past the moved chair |
| 3 | Test a claim that is hard to see | One night's event history with zero viewers and again with two |

### Suggested first brief

> Make the existing Pine Knot porch lamp share its on/off state between two
> local browser windows. Keep the current art. Show that a refresh and service
> restart preserve the setting. Make a failed save visible. Leave remote access,
> the clock and new models for later. Run the relevant checks and prepare a
> small PR with a demo, any gaps and one decision you need from me, if any.
> Stop before merging.

The owner chooses the outcome and reviews the demo. The agent handles code,
tests, fixes and the PR. Ask for the smallest change that would resolve a
failed demonstration. Turn a repeated failure into a regression check.
Record unrelated ideas separately. Use the [effort guide](workflows/tasks.md#ai-reasoning-effort)
when assigning work.

Keep the [walking checks](../tests/walk.ts) passing throughout. They cover
15 buildings, 55 accessible rooms, two locked cells, four climbs, the bridge
and 37 sleeping places.
