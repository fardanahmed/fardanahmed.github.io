import { decide, drawForm, drawStamp, stampText, type Request, type Status } from './form';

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
// The request that never got an answer, and its line in the log.
let open: { r: Request; line?: Element | null } | undefined;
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
  if (open && read().online) return settle();
  paint(read());
  pad?.edit(read());
});
const word = (status: Status) => stampText[status][0] + stampText[status].slice(1).toLowerCase();

function settle() {
  const { r, line } = open!;
  open = undefined;
  const asked = { ...r, online: true };
  const result = decide(asked);
  balance = result.balance;
  out.textContent = `Asked again with the same request. ${result.text}`;
  paint(asked, result.status);
  pad?.send(asked, result.status);
  if (line) line.textContent = word(result.status);
}

form.addEventListener('submit', (e) => {
  e.preventDefault();
  if (open) {
    out.textContent = 'You already have a request without an answer. Switch the HR system on to settle it.';
    return;
  }
  const r = read();
  const result = decide(r);
  if (result.status === 'unclear') open = { r };
  balance = result.balance;
  out.textContent = result.text;
  again.hidden = false;
  paint(r, result.status);
  pad?.send(r, result.status);
  if (!log) return;
  if (log.matches('[data-example]')) {
    log.replaceChildren();
    log.removeAttribute('data-example');
    log.previousElementSibling!.textContent = 'Your requests from the form at the top:';
  }
  const li = document.createElement('li');
  const what = document.createElement('span');
  const verdict = document.createElement('b');
  what.textContent = `${r.name || 'No name'}, ${r.days} ${r.days === 1 ? 'day' : 'days'}`;
  verdict.textContent = word(result.status);
  if (open) open.line = verdict;
  li.append(what, verdict);
  log.prepend(li);
  // On a phone the log sits in a folded demo: open it, so the new line can be seen.
  log.closest('details')?.setAttribute('open', '');
  while (log.children.length > 5) log.lastElementChild!.remove();
});
again.addEventListener('click', () => {
  open = undefined;
  balance = START;
  form.reset();
  out.textContent = `Back to ${START} days.`;
  again.hidden = true;
  paint(read());
  pad?.edit(read());
});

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
  // Starting the pad blocks the page for a moment, so it waits for the first touch, key or mouse move, or for five quiet seconds.
  let started = false;
  const start = () => {
    if (started) return;
    started = true;
    load();
  };
  for (const e of ['pointermove', 'pointerdown', 'touchstart', 'keydown', 'scroll']) addEventListener(e, start, { passive: true, once: true });
  setTimeout(start, 5000);
}
