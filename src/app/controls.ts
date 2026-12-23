import { clearInside, setInside, showB } from './buildings';
import { $, cap, closest, pressed, reduce } from './dom';
import { onPlace } from './framing';
import { setMood } from './scene';
import { town, state } from './state';
import { shot } from './town-view';
import { WK, spawnAt, walkStart } from './walk';

/* Page controls: shots, plan clicks, mood, full screen and keys. */
export function initControls(): void {
  $<HTMLElement>('shots').addEventListener('click', (e) => {
    const b = closest(e, 'button[data-s]');
    if (b) shot(Number(b.dataset.s), true);
  });
  const selectPlace = (e: Event) => {
    const g = closest(e, '[data-n]');
    if (g) {
      onPlace(Number(g.dataset.n));
    }
  };
  $<HTMLElement>('bchips').addEventListener('click', (e) => {
    const b = closest(e, 'button[data-b]');
    if (b) showB(Number(b.dataset.b));
  });
  $<HTMLElement>('bdet').addEventListener('click', (e) => {
    const a = closest(e, '[data-act],[data-fl]');
    if (a) {
      const st = town,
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
    selectPlace(e);
  });
  $('map').addEventListener('click', selectPlace);
  $('ppl').addEventListener('click', selectPlace);
  $<HTMLElement>('mood').addEventListener('click', (e) => {
    const b = closest(e, 'button[data-v]');
    if (!b) return;
    setMood(town, b.dataset.v!);
    pressed('mood', b.dataset.v!);
  });
  const FS = {
    step(d: number) {
      const n = town.ctx.shots.length;
      if (!n) return;
      shot((((state.curShot + d) % n) + n) % n);
    },
    mood() {
      const st = town,
        k = st.mood === 'a' ? 'b' : 'a';
      setMood(st, k);
      pressed('mood', k);
      cap(st.v.name, st.v.moods[k].n);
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
      $(v ? 'fst' : 'porchSlot').append($('porch'));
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
}
