# Hollow Pine

Pixel 3D preview of a Weird West log town. Walk the street, open every building, read who lives where.

## Start
You need Node 20.19 or newer.
1. Open this folder in a terminal.
2. Run `npm install`.
3. Run `npm run dev` and open the URL it prints.

`npm run build` makes a static site in `dist/`.

## Controls
- Drag to turn, scroll to zoom, right-drag to move.
- **Walk around (WASD)**: W A S D to move, mouse to look (click the view first), Space to jump, Shift to run, Esc to stop.
- **Full screen**: the corner button or F.
- Click a number on the plan, or a building in "Inside the buildings", for Cutaway, Stand inside or Walk inside.

See the [task index](docs/INDEX.md) for code and checks, and the [shared project rules](AGENTS.md) for agent guidance.

## Local shared lamp and clock

Run `npm run world -- --demo` for a temporary world on a free loopback port.
Keep the command running. Ctrl+C discards this demo.

1. Open the private owner link. Choose **Pine Knot porch lamp** under Concept
   shots. A new world starts at 17:00 with the original lamp lit.
2. Select **Automatic** and **Fast** before 18:00. Look for **Saved**.
   Close every window for about 80 seconds.
3. Open the printed observer URL. Expand **Recent changes**. The lamp is off.
   Look for one **Dusk · Barman lit the lamp** at 18:20 and one
   **Closing · Barman put out the lamp** at 01:20.
4. Reopen the owner link. **Pause** stops the clock. **Fast** switches between
   one and ten simulated minutes per second. With **On** and **Off** the barman
   leaves the lamp alone until you select **Automatic** again. Views and moods
   stay local.

The Pine Knot barman lives in this world too. The line under the clock says
what he is doing and how hungry and tired he is. **Show** opens the saloon
around him, or the porch when he is outside. **Follow** keeps the camera with
him. Drag to turn around him and scroll or pinch to zoom. Press it again or
choose another view to stop. He gets hungry six hours after a meal and tired
after twelve hours awake. He works from 14:00 to 01:00. At dusk he lights the
porch lamp and then eats in the kitchen. After closing he puts the lamp out,
has supper and sleeps for about eight hours. Before the shift he washes, has
breakfast, stands on the porch and warms up at the stove. If you select
**Automatic** while he sleeps, the lamp stays as it is until his next shift. He
carries on when every window is closed.

Run `npm run world` for the persistent world at 127.0.0.1 port 5360.
It reads old lamp booleans as manual settings and saves time, controls, the
barman and the last 40 changes in `~/.hollow-pine/pine-knot-porch-lamp.json`.
Ctrl+C saves the clock. Restarting resumes from the save without counting
downtime. Keep the owner link private. It grants edits for one server run.
Refreshing returns to observer mode.

The standalone dev server and static build still show the original town.
`node tests/porch.mjs` tests the shared world with temporary saves and a
controlled clock, including a night without viewers and a failed write.
`node tests/barman.mjs` does the same for the barman and
`node tests/follow.mjs` for the camera that follows him.
