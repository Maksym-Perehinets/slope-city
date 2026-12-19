# Hollow Pine · First three phases

**Goal.** Open Hollow Pine on a phone in the morning and find out what happened
overnight. Walk through the same town on a PC. Both devices see one history.

Phase 0 gave us a walkable browser preview. The next three phases use one place,
the Pine Knot saloon, to prove the website, art workflow and simulation work
together. The existing porch lamp gives us a small first experiment.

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
Record unrelated ideas separately. Use the [effort guide](../CLAUDE.md#ai-reasoning-effort)
when assigning work.

Keep the [walking checks](../tests/walk.ts) passing throughout. They cover
15 buildings, 55 accessible rooms, two locked cells, four climbs, the bridge
and 37 sleeping places.

## After these three phases

Give one saloon resident a routine and a memory of the evening. Try different
local models against the same saved starting conditions. Add Big Nils, the
barman and the cook one at a time before expanding to the rest of the town.
