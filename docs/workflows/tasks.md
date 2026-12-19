# Task briefs and handoffs

Use only the fields needed for the current task. Put the brief in the thread.
Keep lasting decisions in [design notes](../DESIGN.md).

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
| Documentation and planning | Low | Record an agreed design, outline a PR or turn known steps into a test checklist. |
| UI and straightforward changes | Low | Rename a button, adjust spacing, fix a tooltip or update an existing shortcut hint. |
| Asset integration | Medium | Import a chair with an established workflow and verify its scale, materials and placement. |
| Standard implementation | Medium | Add a control that synchronizes walk mode, keyboard input and fullscreen state. |
| Complex geometry and physics | High | Diagnose why a stair landing blocks movement or why jumping traps the player in furniture. |
| Major architectural decisions | High | Choose the engine or design how saved changes survive revisions to the town. |

Use the same distinction when planning. Sketching a toolbar with known controls is Low. Deciding how those controls interact across input modes is Medium. A room description can drive furniture placement, so check what consumes the text before treating it as a copy edit.

Set a clear finish condition and run the relevant checks. Record unrelated findings for later. When a difficult decision is settled, use the appropriate lower effort for routine follow-up work.
