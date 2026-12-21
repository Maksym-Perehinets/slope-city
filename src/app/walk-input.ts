import * as E from '../engine';
import { WK, walkStart, walkStop } from './walk';
import { $, closest } from './dom';
import { view } from './state';

/* Walk mode input: keys, mouse look with pointer lock, touch joystick and buttons. */
export function initWalkInput(): void {
  const look = (mx: number, my: number, k = 0.0026) => {
    WK.yaw -= mx * k;
    WK.pitch = E.clamp(WK.pitch - my * k, -1.45, 1.45);
  };
  addEventListener('keydown', (e) => {
    if (!WK.on) return;
    if (closest(e, 'input,textarea,select')) return;
    if (e.key === 'Escape') {
      walkStop();
      return;
    }
    WK.keys[e.code] = true;
    if (/^(Space|Arrow)/.test(e.code)) e.preventDefault();
  });
  addEventListener('keyup', (e) => {
    WK.keys[e.code] = false;
  });
  addEventListener('blur', () => {
    WK.keys = {};
  });
  const cvs = view.r.domElement,
    joyP: { id: number | null; ox: number; oy: number } = { id: null, ox: 0, oy: 0 },
    lookP: { id: number | null; x: number; y: number } = { id: null, x: 0, y: 0 };
  const joy = $<HTMLElement>('joy');
  const startPointer = (e: PointerEvent) => {
    if (!WK.on) return;
    if (e.pointerType === 'mouse') {
      WK.drag = true;
      try {
        const r = cvs.requestPointerLock?.() as unknown as Promise<void> | undefined;
        if (r && r.catch) r.catch(() => {});
      } catch {
        /* pointer lock refused: drag to look */
      }
      return;
    }
    const r = cvs.getBoundingClientRect();
    if ((e.currentTarget === joy || e.clientX - r.left < r.width * 0.45) && joyP.id === null) {
      joyP.id = e.pointerId;
      joyP.ox = e.clientX;
      joyP.oy = e.clientY;
    } else if (lookP.id === null) {
      lookP.id = e.pointerId;
      lookP.x = e.clientX;
      lookP.y = e.clientY;
    }
  };
  cvs.addEventListener('pointerdown', startPointer);
  joy.addEventListener('pointerdown', startPointer);
  addEventListener('pointermove', (e) => {
    if (!WK.on) return;
    if (e.pointerType === 'mouse') {
      if (document.pointerLockElement === cvs || WK.drag) look(e.movementX || 0, e.movementY || 0);
      return;
    }
    if (e.pointerId === joyP.id) {
      const dx = E.clamp((e.clientX - joyP.ox) / 50, -1, 1),
        dy = E.clamp((e.clientY - joyP.oy) / 50, -1, 1);
      WK.joy.x = dx;
      WK.joy.y = -dy;
      const k = $('joy').querySelector('span')!;
      k.style.transform = `translate(${dx * 36}px,${dy * 36}px)`;
    } else if (e.pointerId === lookP.id) {
      look((e.clientX - lookP.x) * 1.6, (e.clientY - lookP.y) * 1.6, 0.004);
      lookP.x = e.clientX;
      lookP.y = e.clientY;
    }
  });
  const pend = (e: PointerEvent) => {
    if (e.pointerType === 'mouse') {
      WK.drag = false;
      return;
    }
    if (e.pointerId === joyP.id) {
      joyP.id = null;
      WK.joy.x = WK.joy.y = 0;
      $('joy').querySelector('span')!.style.transform = '';
    }
    if (e.pointerId === lookP.id) lookP.id = null;
  };
  addEventListener('pointerup', pend);
  addEventListener('pointercancel', pend);
  $('jumpb').addEventListener('pointerdown', (e) => {
    e.stopPropagation();
    WK.keys.Space = true;
    setTimeout(() => (WK.keys.Space = false), 120);
  });
  $('walkx').addEventListener('click', walkStop);
  $('walkb').addEventListener('click', () => (WK.on ? walkStop() : walkStart()));
  $('fsWalk').addEventListener('click', () => (WK.on ? walkStop() : walkStart()));
}
