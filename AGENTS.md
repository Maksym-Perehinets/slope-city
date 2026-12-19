# Hollow Pine

A walkable Weird West town in a snowy valley. Preserve the warm windows,
low-poly silhouettes, pixel textures and deterministic world generation.

## Start with the task

- Check `git status --short --branch` and relevant diffs. Preserve unfinished
  edits and untracked files. Coordinate overlapping work before editing.
- For game changes, follow the matching row in the [task index](docs/INDEX.md).
  Read only the guides relevant to the change. Verify paths
  and commands against the current source and [scripts](package.json).
- Before substantial changes, read [design notes](docs/DESIGN.md). Record
  each major decision there in one line with the reason and any key trade-off.
  Put unresolved questions under open tasks. Skip routine edits.
- For assigning or transferring work, use the [effort guide and templates](docs/workflows/tasks.md).
  Keep unrelated ideas out of the current task.

## Working style

- The owner prefers short, clear replies. Lead with the result and say each
  point once. Use simple sentences in the game UI.
- Simplify the code first. Comment briefly only when a hidden constraint or
  tricky decision needs explaining. Skip obvious steps. See [examples](docs/workflows/tasks.md#examples).
- Use typed TypeScript and ES modules. Avoid new implicit `any` parameters
  and globals. Keep shared state in `src/app/state.ts` and debug switches in
  `src/app/debug.ts`. Avoid unrelated formatting, upgrades and abstractions.

## Verification

- Run `npm run typecheck` for TypeScript edits and `npm run build` for
  integration changes. Before committing, run typecheck, `npm run lint`
  and `npm run format:check`.
- For game changes, follow the [browser checks](docs/workflows/testing.md).
  Use Playwright MCP with the dedicated AI Chrome profile (`Profile 2`) in
  a fresh tab. Keep work tabs, sign-in and saved data untouched. Report an
  unavailable profile. Bind servers to loopback and stop any you start.
- Preserve 560 × 315 rendering, dithering, nearest filtering and 16 pixels
  per metre. Check foundations against terrain and water. Keep building
  names, interior data and bed totals in sync.
- Room text can change furniture. Check placement, collision, walking
  surfaces and the floor plan together when geometry changes.
- Report checks run, failures and anything unverified. Compare failures
  with the baseline when the working tree is changing.
