import { towns } from '../towns';
import { clearInside, setInside, showB } from './buildings';
import { $, cap, closest, pressed, reduce } from './dom';
import { onPlace } from './framing';
import { applyPost, setMood } from './scene';
import { S, state, view } from './state';
import { open, shot } from './town-view';
import { WK, spawnAt, walkStart } from './walk';

/* Page controls: town picker, shots, plan clicks, mood, pixel size, full screen and keys. */
export function initControls(): void {
  $('pick').addEventListener('click', (e) => {
    const b = closest(e, 'button[data-i]');
    if (!b) return;
    const i = Number(b.dataset.i);
    if (i === state.cur) return;
    $('msg').hidden = false;
    $('msg').textContent = 'Building ' + towns[i].name + '…';
    setTimeout(() => open(i), 30);
  });
  $('shots').addEventListener('click', (e) => {
    const b = closest(e, 'button[data-s]');
    if (b) shot(Number(b.dataset.s), true);
  });
  const pick2 = (e: Event) => {
    const g = closest(e, '[data-n]');
    if (g) {
      onPlace(Number(g.dataset.n));
    }
  };
  $('bchips').addEventListener('click', (e) => {
    const b = closest(e, 'button[data-b]');
    if (b) showB(Number(b.dataset.b));
  });
  $('bdet').addEventListener('click', (e) => {
    const a = closest(e, '[data-act],[data-fl]');
    if (a) {
      const st = S[state.cur],
        p = st.list?.find((q) => q.no === st.selB);
      if (!p) return;
      const r = $('stage').getBoundingClientRect();
      if (r.top < 0 || r.bottom > innerHeight)
        $('stage').scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'center' });
      if (a.dataset.act === 'walk') {
        walkStart(spawnAt(p));
        return;
      }
      if (a.dataset.act === 'out') {
        clearInside(st);
        onPlace(p.no!);
        return;
      }
      if (a.dataset.fl !== undefined) {
        setInside(st, p, st.ins ? st.ins.mode : 'cut', Number(a.dataset.fl));
        return;
      }
      setInside(st, p, a.dataset.act!, st.ins ? st.ins.fl : 0);
      cap(p.n, (a.dataset.act === 'cut' ? 'Cutaway. ' : 'Inside. ') + 'Drag to look around.');
      return;
    }
    pick2(e);
  });
  $('map').addEventListener('click', pick2);
  $('ppl').addEventListener('click', pick2);
  $('mood').addEventListener('click', (e) => {
    const b = closest(e, 'button[data-v]');
    if (!b) return;
    setMood(S[state.cur], b.dataset.v!);
    applyPost(S[state.cur]);
    pressed('mood', b.dataset.v!);
  });
  $('res').addEventListener('click', (e) => {
    const b = closest(e, 'button[data-v]');
    if (!b) return;
    view.size(Number(b.dataset.v));
    pressed('res', b.dataset.v!);
  });
  $('post').addEventListener('change', () => applyPost(S[state.cur]));
  const PXS = [256, 384, 560, 768];
  let pxi = 1;
  $('res').addEventListener('click', (e) => {
    const b = closest(e, 'button[data-v]');
    if (b) pxi = Math.max(0, PXS.indexOf(Number(b.dataset.v)));
  });
  const FS = {
    step(d: number) {
      const n = S[state.cur].v.shots?.length ?? 0;
      if (!n) return;
      shot((((state.curShot + d) % n) + n) % n);
    },
    mood() {
      const st = S[state.cur],
        k = st.mood === 'a' ? 'b' : 'a';
      setMood(st, k);
      applyPost(st);
      pressed('mood', k);
      cap(st.v.name, st.v.moods[k].n);
    },
    px() {
      pxi = (pxi + 1) % PXS.length;
      view.size(PXS[pxi]);
      pressed('res', PXS[pxi]);
      $('fsPx').textContent = 'Pixels: ' + ['Big', 'Medium', 'Small', 'Fine'][pxi];
    },
  };
  {
    const stage = $('stage'),
      b = $('fsb'),
      IN =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg>',
      OUT =
        '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 4v5H4M15 4v5h5M9 20v-5H4M15 20v-5h5"/></svg>';
    let on = false;
    const set = (v: boolean) => {
      on = v;
      stage.classList.toggle('fs', v);
      document.body.classList.toggle('nofl', v);
      b.innerHTML = v ? OUT : IN;
      b.setAttribute('aria-label', v ? 'Exit full screen' : 'Full screen');
      b.title = v ? 'Exit full screen (Esc)' : 'Full screen (F)';
    };
    set(false);
    const enter = () => {
      set(true);
      try {
        const r = stage.requestFullscreen
          ? stage.requestFullscreen()
          : stage.webkitRequestFullscreen && stage.webkitRequestFullscreen();
        if (r && r.catch) r.catch(() => {});
      } catch {
        /* full screen refused: keep the in-page full view */
      }
    };
    const leave = () => {
      try {
        const fe = document.fullscreenElement || document.webkitFullscreenElement;
        if (fe) {
          const r = (document.exitFullscreen || document.webkitExitFullscreen)?.call(document);
          if (r && r.catch) r.catch(() => {});
        }
      } catch {
        /* not in full screen */
      }
      set(false);
    };
    b.addEventListener('click', () => (on ? leave() : enter()));
    ['fullscreenchange', 'webkitfullscreenchange'].forEach((ev) =>
      document.addEventListener(ev, () => {
        if (!(document.fullscreenElement || document.webkitFullscreenElement) && on) set(false);
      }),
    );
    $('fsPrev').addEventListener('click', () => FS.step(-1));
    $('fsNext').addEventListener('click', () => FS.step(1));
    $('fsMood').addEventListener('click', () => FS.mood());
    $('fsPx').addEventListener('click', () => FS.px());
    $('fsCap').addEventListener('click', () => {
      const h = stage.classList.toggle('nocap');
      $('fsCap').textContent = h ? 'Show text' : 'Hide text';
    });
    addEventListener('keydown', (e) => {
      if (closest(e, 'input,textarea,select')) return;
      if ((e.key === 'f' || e.key === 'F') && !WK.on) {
        if (on) leave();
        else enter();
      } else if (e.key === 'Escape' && on && !WK.on) leave();
      else if (on && !WK.on && e.key === 'ArrowRight') FS.step(1);
      else if (on && !WK.on && e.key === 'ArrowLeft') FS.step(-1);
    });
  }

  addEventListener('hashchange', () => {
    const i = towns.findIndex((v) => v.id === location.hash.slice(1));
    if (i >= 0 && i !== state.cur) open(i);
  });
}
