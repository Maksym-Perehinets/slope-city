/* Write the exported town as JSON and compare it with a fresh export. */

/** Steps per metre or radian. 0.01 mm hides float noise from the GLB files. */
const steps = 1e5;
/** 0.1 mm, or 0.0001 rad for angles. Ten times the rounding, so machines may differ in the last digit. */
export const tolerance = 1e-4;

/** Rounded JSON with one wall, fixture or tree per line, so diffs stay readable. */
export function formatWorld(world, indent = '') {
  if (typeof world === 'number') return JSON.stringify(Math.round(world * steps) / steps);
  if (typeof world !== 'object' || world === null) return JSON.stringify(world);
  const isList = Array.isArray(world);
  const inner = indent + '  ';
  const items = Object.entries(world).map(
    ([key, value]) => (isList ? '' : JSON.stringify(key) + ': ') + formatWorld(value, inner),
  );
  const [open, close] = isList ? '[]' : '{}';
  const line = items.join(', ');
  if (!line.includes('\n') && line.length < 200) return open + line + close;
  return `${open}\n${inner}${items.join(',\n' + inner)}\n${indent}${close}`;
}

/** Name every field that differs. Items with an ID are matched by it. */
export function compareWorlds(saved, fresh, at = '') {
  if (typeof saved === 'number' && typeof fresh === 'number' && Math.abs(saved - fresh) < tolerance)
    return [];
  if (saved === undefined) return [`${at} is missing from the file`];
  if (fresh === undefined) return [`${at} is no longer in the town`];
  if (typeof saved !== 'object' || typeof fresh !== 'object' || !saved || !fresh) {
    if (saved === fresh) return [];
    return [`${at} is ${formatWorld(saved)}, the town has ${formatWorld(fresh)}`];
  }
  if (Array.isArray(saved) && Array.isArray(fresh)) {
    if ([...saved, ...fresh].every((item) => item?.id)) {
      const byId = (items) => Object.fromEntries(items.map((item) => [item.id, item]));
      const issues = compareWorlds(byId(saved), byId(fresh), at);
      const ids = (items) => items.map((item) => item.id).join();
      return issues.length || ids(saved) === ids(fresh) ? issues : [`${at} are in another order`];
    }
    if (saved.length !== fresh.length)
      return [`${at} has ${saved.length} items, the town has ${fresh.length}`];
  }
  const keys = new Set([...Object.keys(saved), ...Object.keys(fresh)]);
  return [...keys].flatMap((key) =>
    compareWorlds(saved[key], fresh[key], at ? at + '.' + key : key),
  );
}

export function assertCurrent(saved, fresh) {
  const issues = compareWorlds(saved, fresh);
  if (!issues.length) return;
  const shown = issues.slice(0, 12).map((issue) => '- ' + issue);
  if (issues.length > shown.length) shown.push(`- and ${issues.length - shown.length} more`);
  throw new Error(
    'src/world/hollow-pine.json is out of date.\n' +
      shown.join('\n') +
      '\nRun npm run world:export, review the diff and commit it.',
  );
}
