// The record of the first screen as real glass, and the light that follows the pointer on the panes. Nothing here is needed to read or use the page.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pointer = matchMedia('(hover: hover)').matches;

const EDGE = 34; // How wide the bent edge is, in pixels.

// Makes the filter that bends what lies behind a pane: straight through in the middle, pulled in at the edge. Red is left and right, green is up and down.
function bend(w: number, h: number, r: number) {
  const canvas = Object.assign(document.createElement('canvas'), { width: w, height: h });
  const paint = canvas.getContext('2d')!;
  const map = paint.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++)
    for (let x = 0; x < w; x++, i += 4) {
      const dx = x + 0.5 - Math.min(Math.max(x + 0.5, r), w - r);
      const dy = y + 0.5 - Math.min(Math.max(y + 0.5, r), h - r);
      const far = Math.hypot(dx, dy);
      // The way to the edge, and the direction it lies in: round the corners, straight along the sides.
      const sides: [number, number, number][] = [[x + 0.5, -1, 0], [w - x - 0.5, 1, 0], [y + 0.5, 0, -1], [h - y - 0.5, 0, 1]];
      const [inside, nx, ny] = far > 0 && dx && dy ? [r - far, dx / far, dy / far] : sides.reduce((a, b) => (b[0] < a[0] ? b : a));
      const force = Math.min(1, Math.max(0, 1 - inside / EDGE)) ** 2;
      map.data.set([127.5 - 127.5 * force * nx, 127.5 - 127.5 * force * ny, 128, 255], i);
    }
  paint.putImageData(map, 0, 0);
  const size = `x="0" y="0" width="${w}" height="${h}"`;
  document.getElementById('bend')?.closest('svg')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<svg aria-hidden="true" width="0" height="0" style="position:absolute"><filter id="bend" ${size} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${canvas.toDataURL()}" ${size} preserveAspectRatio="none" result="map"/><feDisplacementMap in="SourceGraphic" in2="map" scale="90" xChannelSelector="R" yChannelSelector="G"/></filter></svg>`);
}

const record = document.querySelector<HTMLElement>('.record');
// Only Chrome and its relatives bend a background, and the others can't be asked: they accept the rule and show nothing. userAgentData exists in the first kind only.
if (record && 'userAgentData' in navigator)
  new ResizeObserver(() => {
    bend(record.offsetWidth, record.offsetHeight, parseFloat(getComputedStyle(record).borderTopLeftRadius));
    document.documentElement.classList.add('bends');
  }).observe(record);

// The glass floats: it gives way a little to the pointer, so the paper moves behind it.
const scene = record?.closest<HTMLElement>('.hero');
if (record && scene && pointer && !calm) {
  const go = (x: number, y: number) => (record.style.setProperty('--tx', `${x}px`), record.style.setProperty('--ty', `${y}px`));
  scene.addEventListener('pointermove', (e) => go((e.clientX / innerWidth - 0.5) * -28, (e.clientY / innerHeight - 0.5) * -20));
  scene.addEventListener('pointerleave', () => go(0, 0));
}

if (pointer)
  for (const pane of document.querySelectorAll<HTMLElement>('.proof, .rows li, .list.big > div')) {
    const light = pane.appendChild(document.createElement('span'));
    light.className = 'sheen';
    pane.addEventListener('pointermove', (e) => {
      const box = pane.getBoundingClientRect();
      light.style.setProperty('--x', `${e.clientX - box.left}px`);
      light.style.setProperty('--y', `${e.clientY - box.top}px`);
    });
  }
