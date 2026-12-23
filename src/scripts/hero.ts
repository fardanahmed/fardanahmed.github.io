import { decide, drawForm, drawStamp, H, stampText, W, type Request, type Status } from './form';

const START = 10;
const $ = <T extends Element>(s: string) => document.querySelector<T>(s)!;
const form = $<HTMLFormElement>('#ask');
const host = $<HTMLElement>('#paper');
const flat = host.querySelector('canvas')!;
const out = form.querySelector('output')!;
const again = $<HTMLButtonElement>('#again');
const log = document.querySelector('#log');
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
let balance = START;
let pad: ReturnType<typeof import('./pad').createPad> | undefined;

const read = (): Request => {
  const f = new FormData(form);
  return {
    name: String(f.get('who') ?? '').trim(),
    days: Math.min(30, Math.max(1, Math.round(Number(f.get('days'))) || 1)),
    online: f.has('online'),
    balance,
  };
};

// The flat sheet shows until the 3D pad has loaded, and stays when WebGL is missing.
function paint(r: Request, status?: Status) {
  const c = flat.getContext('2d')!;
  drawForm(c, status ? '#ffe56b' : '#ffffff', status ? 'Canary copy: HR system' : 'White copy: yours', r);
  if (!status) return;
  c.translate(120, 860);
  c.rotate(-0.05);
  drawStamp(c, status, 760, 230);
  c.setTransform(1, 0, 0, 1, 0, 0);
  c.textAlign = 'left';
}

form.addEventListener('input', () => {
  paint(read());
  pad?.edit(read());
});
form.addEventListener('submit', (e) => {
  e.preventDefault();
  const r = read();
  const result = decide(r);
  balance = result.balance;
  out.textContent = result.text;
  again.hidden = false;
  paint(r, result.status);
  pad?.send(r, result.status);
  if (!log) return;
  if (!log.querySelector('b')) log.replaceChildren();
  const li = document.createElement('li');
  const what = document.createElement('span');
  const verdict = document.createElement('b');
  what.textContent = `${r.name || 'No name'}, ${r.days} ${r.days === 1 ? 'day' : 'days'}`;
  const word = stampText[result.status].toLowerCase();
  verdict.textContent = word[0].toUpperCase() + word.slice(1);
  li.append(what, verdict);
  log.prepend(li);
  while (log.children.length > 5) log.lastElementChild!.remove();
});
again.addEventListener('click', () => {
  balance = START;
  form.reset();
  out.textContent = `Back to ${START} days.`;
  again.hidden = true;
  paint(read());
  pad?.edit(read());
});

flat.width = W;
flat.height = H;
const fonts = Promise.all(['600 29px "Archivo Variable"', '150px "Reenie Beanie"'].map((f) => document.fonts.load(f)));
fonts.finally(() => paint(read()));

const saver = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
const load = async () => {
  await fonts.catch(() => {});
  try {
    const { createPad } = await import('./pad');
    pad = createPad(host, read(), still);
  } catch {
    // No WebGL: the flat sheet does the same job.
  }
};
if (!saver) {
  const soon = () => ('requestIdleCallback' in window ? requestIdleCallback(load, { timeout: 1500 }) : setTimeout(load, 200));
  if (document.readyState === 'complete') soon();
  else addEventListener('load', soon);
}
