/* Debug switches, set from the browser console before the page loads its town. */
export const debug = window as unknown as {
  /** Log NaN positions after a town is built. */
  DEBUGNAN?: boolean;
  /** Log inside-view camera positions. */
  DBG?: boolean;
  /** Skip the thumbnails of the other towns in the picker. */
  NOPICK?: boolean;
  /** Walk mode handles for tests. */
  __walk?: unknown;
};
