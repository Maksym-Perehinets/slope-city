/* Small DOM helpers shared by the page modules. */

/** Element by id. The page markup in index.html has every id the modules use. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const $ = <E extends HTMLElement = any>(id: string): E => document.getElementById(id) as E;

const ESC: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&#39;',
};
/** Escape text for HTML. */
export const esc = (s: unknown): string => String(s).replace(/[&<>"']/g, (c) => ESC[c]);

/** The user asks for less motion: no camera flights and no animation. */
export const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/** Slow start and end for a movement. `k` is the finished part. */
export const ease = (k: number): number =>
  k >= 1 ? 1 : k < 0.5 ? 2 * k * k : 1 - (-2 * k + 2) ** 2 / 2;

/** Show the caption over the 3D view. */
export const cap = (n: string, t: string): void => {
  const c = $('cap');
  c.hidden = false;
  c.innerHTML = `<b>${esc(n)}</b>${esc(t)}`;
};

/** Mark the button with `data-v === v` as pressed in the button group `#id`. */
export const pressed = (id: string, v: string | number): void =>
  document
    .querySelectorAll<HTMLButtonElement>(`#${id} button`)
    .forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.v === String(v))));

/** Scroll the 3D view into sight when it is partly off screen. */
export const showStage = (): void => {
  const r = $('stage').getBoundingClientRect();
  if (r.top < 0 || r.bottom > innerHeight)
    $('stage').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
};

/** The nearest element from the event target up that matches `sel`. */
export const closest = <E extends HTMLElement = HTMLElement>(e: Event, sel: string): E | null =>
  e.target instanceof Element ? e.target.closest<E>(sel) : null;
