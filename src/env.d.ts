/// <reference types="vite/client" />

/* Prefixed full screen API of older Safari. */
interface Document {
  webkitFullscreenElement?: Element | null;
  webkitExitFullscreen?: () => Promise<void>;
}
interface HTMLElement {
  webkitRequestFullscreen?: () => Promise<void>;
}
