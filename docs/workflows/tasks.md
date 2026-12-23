# Task briefs and handoffs

Use only the fields needed for the current task. Put the brief in the thread.
Keep lasting decisions in [design notes](../DESIGN.md).

## Coordinated work

When the user requests a team, one manager prioritizes, assigns, reviews,
and handles authorized merges. Send fixes back to the existing owner.
Keep implementation and browser checks with workers. Use a short handoff
at milestones. Start a new thread only on request.

1. Run `npm run task` for current assignments, PR owners and three recent reports.
   Reserve a slot **before** launching a worker. Pass its ID, effort and paths
   in the brief. On resume reuse the claim. Start the next worker only when
   the first is underway. Queue work when both slots are taken.
2. Use separate worktrees and one writer per file or directory. If this
   workflow exists only on local `main`, start from that local commit.
   Keep each asset in its own PR. Serialize integration edits to
   `src/towns/hollow-pine/*.ts`, `tests/placements.ts` and `docs/DESIGN.md`.
   A worker without ownership hands off the required changes and counts to
   the integration owner.
   Verify all intended sites before calling an asset integrated.
3. Use T3 completion events. Read only missing evidence or a reported blocker.
   After a quota reset check active work before dispatching more. Keep
   read-only reviews small and avoid duplicate investigation.

Run commands from the repo root. Use unique short IDs and literal paths.

```sh
npm run task -- start lamp asset art/lamp
npm run task -- extend lamp tests/placements.ts
npm run qa -- lamp
npm run task -- finish lamp "Replaced lamps" "21/21 sites" "Morning inspected" "Night review pending" "Local diff for review"
```

Passing the task ID to QA attaches the timestamped step results, including
failures, to the task. Recheck after changes. Record manual checks separately.
The worker runs `finish` in its worktree before handing off. It releases
paths and prints a JSON report with branch, commit and dirty state. Supply
the actual change, coverage, checks, gaps and delivery or next action.
Use the same fields for blocked or cancelled tasks after work stops.
Never put credentials, private links or logs in reports.

Claims and the last ten reports live under the Git common directory in
`pine-tasks.json`. This coordinates participating worktrees on this machine.
It cannot prevent unrelated edits or launches. If interrupted during a write,
verify the writer has exited before removing a stale `pine-tasks.json.lock`.

## GitHub and PR ownership

- `npm run verify:origin` checks configured and effective fetch and push
  URLs, the named CLI login and personal repository ownership. Use
  `-- --local` for an offline URL check only. Never assume a CLI check
  authenticates T3. Independently confirm the binding of the tool in use.
  Stop on unknown identity, redirects, ownership mismatch or cross-owner
  changes. Only use `Maksym-Perehinets` and this personal repository.
- One thread owns each watch. Reserve with `npm run task -- watch lead 42`
  before using T3's actual watch tool. Use checks for handoff, merged when
  responsible through merge. Delegated children leave watching to the parent.
  On a wake, handle actionable changes once. Avoid repeat watches and polling.
- For transfer, the previous owner stops its T3 watch and runs
  `npm run task -- unwatch lead 42` before the new owner claims it.
  Release the claim on closure too. These commands record ownership only.
  No task or watch grants permission to publish or merge.

Before an authorized merge, check the current head, required checks, reviews,
unresolved feedback and conflicts in T3. Compare the worker's tested revision
and coverage with that head. Recheck affected behavior after integration.

## Task brief

```text
Goal — What should the owner be able to do?
Scope — What can change? What stays untouched?
Start — Relevant task index row, symbol or decision.
Done when — Observable result, checks and evidence to show.
Delivery — Where to stop, such as a local diff or a PR for review.
```

## Handoff

```text
Goal and remaining scope —
Branch, commit and uncommitted changes —
Verified results and outstanding failures —
Next action or decision needed —
```

Link to the relevant diff or failing check. Mention work that exists only
in the current checkout. Omit transcripts, long logs and repeated setup details.

## Examples

**Brief** — Fix the Pine Knot chair that blocks the doorway. Keep the table
in place. Start with [furniture placement](../architecture/interiors.md).
Show the route in both directions and the [walk test](testing.md#route-check)
result. Leave a local diff for review.

**Reply** — “Fixed the doctor’s doorway. All 15 entrances passed.”

**Useful comment** — `// Keep the roof separate so cutaway mode can hide it.`

**Skip** — `// Hide the roof` above `roof.visible = false`.

## AI reasoning effort

When choosing an effort level for a task or thread, use the lowest level that covers the decisions still open. Follow the owner's explicit choice. These defaults guide selection and do not change a running session's settings.

| Work | Effort | Hollow Pine examples |
|---|---|---|
| Status and PR administration | Low | Summarize checks, route a review or report a blocker. |
| Documentation and planning | Low | Record an agreed design, outline a PR or turn known steps into a test checklist. |
| UI and straightforward changes | Low | Rename a button, adjust spacing, fix a tooltip or update an existing shortcut hint. |
| Asset integration | Medium | Import a chair with an established workflow and verify its scale, materials and placement. |
| Standard implementation | Medium | Add a control that synchronizes walk mode, keyboard input and fullscreen state. |
| Coordination and visual QA | Medium | Plan independent changes or compare two camera views. |
| Complex geometry and physics | High | Diagnose why a stair landing blocks movement or why jumping traps the player in furniture. |
| Major architectural decisions | High | Choose the engine or design how saved changes survive revisions to the town. |

Use `docs` or `routine` for Low, `asset`, `code` or `qa` for Medium,
and `geometry` or `architecture` for High. Set the recommended effort when
launching a worker. The local reservation does not configure T3.

Set a clear finish condition and run the relevant checks. Record unrelated findings for later. When a difficult decision is settled, use the appropriate lower effort for routine follow-up work.
