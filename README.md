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
   Look for one **Dusk · Lamp on** at 18:00 and one **Dawn · Lamp off** at 06:00.
4. Reopen the owner link. **Pause** stops the clock. **Fast** switches between
   one and ten simulated minutes per second. **On** and **Off** override the
   schedule until you select **Automatic** again. Views and moods stay local.

Run `npm run world` for the persistent world at 127.0.0.1 port 5360.
It reads old lamp booleans as manual settings and saves time, controls and
the last eight changes in `~/.hollow-pine/pine-knot-porch-lamp.json`.
Ctrl+C saves the clock. Restarting resumes from the save without counting
downtime. Keep the owner link private. It grants edits for one server run.
Refreshing returns to observer mode.

The standalone dev server and static build still show the original town.
`node tests/porch.mjs` tests the shared world with temporary saves and a
controlled clock, including a night without viewers and a failed write.
