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
