/**
 * Fixes how the app sits in a mobile browser (Safari on iPhone):
 * - uses the real visible height (100dvh) instead of 100%, which changes when Safari
 *   shows or hides its toolbar and left the layout misaligned;
 * - turns off the rubber-band "pull past the edge" of the page, which showed an empty
 *   strip above or below the app;
 * - paints the page background with the app's color, so any gap never looks white.
 */
export function setupWebViewport(background: string): void {
  if (typeof document === 'undefined') return;
  const id = 'tripsplit-viewport';
  if (document.getElementById(id)) return;
  const style = document.createElement('style');
  style.id = id;
  style.textContent = `
    html, body { height: 100dvh; overscroll-behavior: none; background-color: ${background}; }
    #root { height: 100dvh; }
  `;
  document.head.appendChild(style);

  let themeColor = document.querySelector('meta[name="theme-color"]');
  if (!themeColor) {
    themeColor = document.createElement('meta');
    themeColor.setAttribute('name', 'theme-color');
    document.head.appendChild(themeColor);
  }
  themeColor.setAttribute('content', background);
}
