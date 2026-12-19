# Hollow Pine

Hollow Pine is a small, walkable Weird West town. Keep the snowy valley,
warm windows, low-poly silhouettes and pixel textures consistent.

## Replies and code comments

- The owner prefers short, clear replies. Lead with the result, say each point once and add detail only when useful.
- Simplify the code first. Comment only when a hidden constraint or tricky decision needs explaining. Keep it brief and skip obvious steps.
- See [examples](CLAUDE.md#replies-and-code-comments).

## Working with the owner and Opus

- Read `CLAUDE.md` for shared game conventions, especially coordinates,
  terrain, textures, room keywords and walk mode. Check current file paths
  and startup commands against `index.html`, `src/` and `package.json`.
- Read `docs/DESIGN.md` before substantial changes. Record each major decision
  there in one line with the reason and any key trade-off. List unresolved
  questions under open tasks. Skip routine edits.
- Check `git status --short --branch` and inspect relevant diffs first.
  Preserve unfinished edits and untracked work. If another agent is editing
  the same code, coordinate ownership before changing it. Separate worktrees
  are useful for parallel tasks based on committed code.
- Keep changes focused. Avoid unrelated formatting, dependency upgrades
  and speculative abstractions. Use short, plain sentences in the game UI.

## Game checks

- Preserve the low-resolution render, dithering, nearest filtering and
  16 pixels per metre. Keep world generation deterministic.
- Check building foundations against terrain and water. Keep building names,
  interior data and bed totals in sync. Room text affects furniture placement.
- When changing movement or geometry, check collision and walkable surfaces
  alongside visible meshes.

## Verification

- On this Mac, use Playwright MCP with the dedicated AI Chrome profile
  (`Profile 2`). Open a fresh tab for local tests. Leave work tabs, browser
  sign-in and saved data alone. If the AI profile is unavailable, report it.
- Bind the dev server to loopback. Keep screenshots outside the repository
  unless requested. Stop any temporary server you started after testing.
- Use the scripts available in `package.json`. Run `npm run typecheck` for
  TypeScript changes and `npm run build` for integration changes. Compare
  failures with the baseline when working in a changing tree.
- For game changes, run `npm run dev` and open the printed URL in a
  WebGL-capable browser. Check the console, confirm the town renders and
  exercise the changed behavior. Playwright can drive these checks.
- For geometry changes, inspect the main street, a cutaway and Stand inside.
  Walk through a doorway and climb a stair. Use `window.__walk` if available.
  For lighting changes, compare Frost morning and Snowy evening.
- Report checks run, failures and any unverified behavior. A successful
  build alone does not establish that the scene renders or movement works.
