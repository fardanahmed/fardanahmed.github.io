// The lens over the form of the first screen, and the light that follows the pointer on the panes. Nothing here is needed to read or use the page.
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const pointer = matchMedia('(hover: hover)').matches;
type Point = { x: number; y: number };

const LARGER = 1.62;
const PAST = 28; // How many pixels the glass sees past its own edge.

// Where each pixel of the glass looks: straight down in the middle, outwards at the edge. Red is left and right, green is up and down.
function bend(w: number, h: number) {
  const width = w + 2 * PAST;
  const height = h + 2 * PAST;
  const canvas = Object.assign(document.createElement('canvas'), { width, height });
  const paint = canvas.getContext('2d')!;
  const map = paint.createImageData(width, height);
  const r = h / 2;
  for (let y = 0, i = 0; y < height; y++)
    for (let x = 0; x < width; x++, i += 4) {
      const px = x + 0.5 - PAST;
      const dx = px - Math.min(Math.max(px, r), w - r);
      const dy = y + 0.5 - PAST - r;
      const far = Math.hypot(dx, dy) || 1;
      const force = far > r ? 0 : Math.max(0, 1 - (r - far) / (r * 0.62)) ** 2.2;
      map.data.set([127.5 + (127.5 * force * dx) / far, 127.5 + (127.5 * force * dy) / far, 128, 255], i);
    }
  paint.putImageData(map, 0, 0);
  // The three colours bend a little differently, as in real glass.
  const colour = (row: number, scale: number) => {
    const keep = [0, 1, 2].map((n) => (n === row ? [0, 1, 2].map((m) => +(m === row)).join(' ') : '0 0 0') + ' 0 0').join(' ');
    return `<feDisplacementMap in="SourceGraphic" in2="map" scale="${scale}" xChannelSelector="R" yChannelSelector="G"/><feColorMatrix values="${keep} 0 0 0 1 0" result="c${row}"/>`;
  };
  const size = `x="0" y="0" width="${width}" height="${height}"`;
  document.getElementById('bend')?.closest('svg')?.remove();
  document.body.insertAdjacentHTML('beforeend', `<svg aria-hidden="true" width="0" height="0" style="position:absolute"><filter id="bend" ${size} filterUnits="userSpaceOnUse" primitiveUnits="userSpaceOnUse" color-interpolation-filters="sRGB"><feImage href="${canvas.toDataURL()}" ${size} preserveAspectRatio="none" result="map"/>${colour(0, 2 * PAST)}${colour(1, 1.84 * PAST)}${colour(2, 1.68 * PAST)}<feBlend in="c0" in2="c1" mode="screen" result="two"/><feBlend in="two" in2="c2" mode="screen"/></filter></svg>`);
}

function lens(hero: HTMLElement) {
  const form = hero.querySelector<HTMLElement>('.form')!;
  const sheet = hero.querySelector<HTMLElement>('.sheet')!;
  const date = hero.querySelector<HTMLElement>('.lens .glass')!;
  const add = (name: string, parent: HTMLElement) => {
    const e = document.createElement('div');
    e.className = name;
    e.setAttribute('aria-hidden', 'true');
    return parent.appendChild(e);
  };
  // A copy of the form, for the eye only: nobody can reach it, and a screen reader does not meet it.
  const copy = sheet.cloneNode(true) as HTMLElement;
  copy.classList.add('mag-copy');
  copy.inert = true;
  copy.querySelector('[role]')?.removeAttribute('role');
  const press = copy.querySelector('button')!;
  const plain = document.createElement('span');
  plain.className = press.className;
  plain.append(...press.childNodes);
  press.replaceWith(plain);
  const mag = add('mag', sheet);
  const rim = add('mag-rim', sheet);
  const inner = add('mag-in', mag);
  inner.append(copy);
  hero.classList.add('glass-on');

  let w = 0;
  let h = 0;
  let aside = 0;
  let frame = 0;
  let home: Point = { x: 0, y: 0 };
  let at = home;
  let to = home;

  // Places are measured on the unturned sheet, so the turn of the paper does not matter.
  const place = (e: HTMLElement) => {
    let x = 0;
    let y = 0;
    for (let p: HTMLElement | null = e; p && p !== sheet; p = p.offsetParent as HTMLElement | null) (x += p.offsetLeft), (y += p.offsetTop);
    return { x, y, w: e.offsetWidth, h: e.offsetHeight };
  };
  const draw = () => {
    mag.style.transform = rim.style.transform = `translate(${at.x - w / 2}px, ${at.y - h / 2}px)`;
    const sees = at.x - aside * Math.max(0, 1 - Math.hypot(at.x - home.x, at.y - home.y) / h);
    copy.style.transform = `translate(${PAST + w / 2 - sees * LARGER}px, ${PAST + h / 2 - at.y * LARGER}px) scale(${LARGER})`;
    rim.style.setProperty('--light', `${(at.x - home.x) / 12}%`);
  };
  const step = () => {
    const near = Math.abs(to.x - at.x) + Math.abs(to.y - at.y) < 0.3;
    at = near ? to : { x: at.x + (to.x - at.x) * 0.16, y: at.y + (to.y - at.y) * 0.16 };
    draw();
    frame = near ? 0 : requestAnimationFrame(step);
  };
  const go = (p: Point) => {
    to = p;
    if (calm) (at = p), draw();
    else frame ||= requestAnimationFrame(step);
  };
  const measure = () => {
    const d = place(date);
    w = Math.round(d.w * LARGER + d.h * 1.25);
    h = Math.round(d.h * LARGER * 1.2);
    // On a phone the glass stands a little to the right, so all of it is on the screen. It still looks at the date.
    const middle = d.x + d.w / 2;
    home = { x: Math.max(middle, (innerWidth < 960 ? 6 : -d.h * 0.35) + w / 2), y: d.y + d.h / 2 };
    aside = home.x - middle;
    for (const e of [mag, rim]) (e.style.width = `${w}px`), (e.style.height = `${h}px`);
    Object.assign(copy.style, { width: `${sheet.offsetWidth}px`, height: `${sheet.offsetHeight}px` });
    Object.assign(inner.style, { inset: `${-PAST}px`, filter: 'url(#bend)' });
    bend(w, h);
    at = to = home;
    draw();
  };

  document.fonts.ready.then(() => {
    measure();
    if (calm) return;
    // One moment at the start: the lens reads down the form and stops where the machine was in doubt.
    const first = place(sheet.querySelector('dd')!);
    at = { x: first.x + w / 2, y: first.y + first.h / 2 };
    draw();
    setTimeout(() => go(home), 350);
  });
  new ResizeObserver(() => w && measure()).observe(form);
  if (!pointer) return;
  form.addEventListener('pointermove', (e) => {
    const box = form.getBoundingClientRect();
    const turn = ((parseFloat(getComputedStyle(sheet).rotate) || 0) * Math.PI) / 180;
    const x = e.clientX - box.left;
    const y = e.clientY - box.top;
    go({ x: x * Math.cos(turn) + y * Math.sin(turn), y: y * Math.cos(turn) - x * Math.sin(turn) });
  });
  form.addEventListener('pointerleave', () => go(home));
}

const hero = document.querySelector<HTMLElement>('.hero');
if (hero) lens(hero);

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
