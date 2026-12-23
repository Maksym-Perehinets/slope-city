import type { TownState } from './types';
import { $, esc } from './dom';

/* The residents table and the beds bar. */
export function people(st: TownState) {
  const L = st.list!,
    tot = L.reduce((a, p) => a + (p.beds || 0), 0);
  $('beds').innerHTML = `${tot}<small>beds in town, for ${tot} people</small>`;
  $('ppl').querySelector('tbody').innerHTML = L.map(
    (p) =>
      `<tr><td><i>${p.no}</i></td><td><button data-n="${p.no}">${esc(p.n)}</button><div class="w">${esc(p.who)}</div></td><td>${p.beds || 'work'}</td></tr>`,
  ).join('');
  const cols = [
    '#e0c08a',
    '#c9a06a',
    '#a9bd72',
    '#8ab0c0',
    '#d08a6a',
    '#b89ad0',
    '#e8d8a8',
    '#9ac0a0',
    '#c0a090',
    '#d0b878',
  ];
  $('bar').innerHTML = L.filter((p) => p.beds)
    .map(
      (p, i) =>
        `<span style="width:${(p.beds! / tot) * 100}%;background:${cols[i % cols.length]}" title="${esc(p.n)}"></span>`,
    )
    .join('');
}
