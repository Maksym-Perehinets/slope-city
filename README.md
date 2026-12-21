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

## Local shared lamp

Run `npm run world`. Open the printed observer URL and private owner link in
separate windows. Both use the local viewer on 127.0.0.1 port 5360. It forwards
lamp requests to a second, automatically assigned loopback port.

Choose **Pine Knot porch lamp** under Concept shots in both windows. Use **Turn off** under
the owner's view. Look for **Saved** and watch the other window update within
a second or two. Change moods independently. Refresh to return as an observer.
Reopen the private link to edit again.

Close both windows, stop the command with Ctrl+C and run it again. The lamp
stays off. Use the new owner link to switch it back on. The first run starts
lit. The service saves one boolean in `~/.hollow-pine/pine-knot-porch-lamp.json`.
Keep the owner link private. It grants edits until the service stops.

The standalone dev server and static build still show the original town.
`node tests/porch.mjs` runs the two-browser demo with a temporary save and
forces a failed write to check the error message.
