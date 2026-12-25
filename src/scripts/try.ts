// The small things to try on the project pages.
import { decide, type Request } from './form';
for (const box of document.querySelectorAll<HTMLElement>('[data-scan]')) {
  const say = box.querySelector<HTMLElement>('.say')!;
  box.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (!b.dataset.fix) {
      say.textContent = b.dataset.ok === undefined ? 'That one is right.' : 'Already corrected.';
      return;
    }
    b.querySelector('span')!.textContent = b.dataset.fix;
    delete b.dataset.fix;
    b.dataset.ok = '';
    say.textContent = 'Corrected. In the portal, staff do this before the record is saved.';
  });
}

for (const box of document.querySelectorAll<HTMLElement>('[data-feed]')) {
  box.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement;
    const cell = input.closest('tr')!.querySelector('td')!;
    cell.dataset.value ??= cell.textContent!;
    cell.textContent = input.checked ? cell.dataset.value : `Missing: ${input.value} sent no data for this month`;
    cell.classList.toggle('gone', !input.checked);
  });
}

for (const box of document.querySelectorAll<HTMLElement>('[data-date]')) {
  const say = box.querySelector<HTMLElement>('.say')!;
  box.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    say.textContent = b.value
      ? `Kept as ${b.value}. The record also says what was read, who answered and when.`
      : 'Kept as "can\'t be read". Nobody has to guess, and the record says who looked.';
  });
}

for (const box of document.querySelectorAll<HTMLElement>('[data-book]')) {
  const people = [...box.querySelectorAll('li b')];
  box.querySelector('button')!.addEventListener('click', () => {
    const first = Math.floor(Math.random() * people.length);
    people.forEach((p, i) => (p.textContent = i === first ? 'Booked' : 'That time has just been taken'));
  });
}

for (const box of document.querySelectorAll<HTMLElement>('[data-claim]')) {
  const say = box.querySelector<HTMLElement>('.say')!;
  let approvedBy = '';
  let paid = false;
  // The refusals are the app's own words (accounts/models.py, why_not), in the order in which it checks.
  const act = (who: string, action: string) => {
    if (paid) return 'Refused. This expense is reimbursed.';
    if ((action === 'approve') === Boolean(approvedBy)) return `Refused. This expense is ${approvedBy ? 'approved' : 'pending'}.`;
    if (who === (action === 'approve' ? 'Noor' : 'Bilal')) return 'Refused. You do not have the permission for this.';
    if (who === 'Bilal') return 'Refused. This is your own expense. Someone else has to decide.';
    if (action === 'approve') {
      approvedBy = who;
      return `Approved by ${who}. Now someone else has to pay it.`;
    }
    if (who === approvedBy) return 'Refused. You approved this expense. Someone else has to pay it.';
    paid = true;
    return `Paid back by ${who}. Three people saw it, and all three are on record.`;
  };
  box.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>('button');
    if (button) say.textContent = act(box.querySelector<HTMLInputElement>('input:checked')!.value, button.value);
  });
}

for (const box of document.querySelectorAll<HTMLElement>('[data-stack]'))
  box.addEventListener('change', (e) => (box.querySelector('.say')!.textContent = (e.target as HTMLInputElement).value));

for (const box of document.querySelectorAll<HTMLElement>('[data-read]')) {
  const cv = box.querySelector<HTMLElement>('.cv')!;
  const lines = [...cv.querySelectorAll('p')];
  const show = () => {
    const two = box.querySelector<HTMLInputElement>('input:checked')!.value === 'two';
    cv.classList.toggle('two', two);
    // Software reads row by row, so in two columns it goes left, right, left, right.
    const read = two ? [0, 3, 1, 4, 2, 5] : [0, 1, 2, 3, 4, 5];
    const say = box.querySelector('.say')!;
    say.textContent = 'Software gets:';
    for (const i of read) say.append(' ', ...[...lines[i].childNodes].map((n) => n.cloneNode(true)));
  };
  box.addEventListener('change', show);
  show();
}

// The leave form of Spent Once: a request that got no answer is held, and asked again when the HR system is back.
const form = document.querySelector<HTMLFormElement>('#ask');
if (form) {
  const START = 10;
  const out = form.querySelector('output')!;
  const again = form.querySelector<HTMLButtonElement>('#again')!;
  const log = form.querySelector('#log')!;
  const word = { approved: 'Approved', rejected: 'Rejected', unclear: 'Not clear yet' };
  let balance = START;
  // The request that never got an answer, and its line in the log.
  let open: { r: Request; line: Element } | undefined;
  const read = (): Request => {
    const f = new FormData(form);
    return { name: String(f.get('who') ?? '').trim(), days: Math.min(30, Math.max(1, Math.round(Number(f.get('days'))) || 1)), online: f.has('online'), balance };
  };
  // The words beside the switch say what it shows.
  const label = form.querySelector('.switch span')!;
  form.addEventListener('input', () => {
    label.textContent = `HR system is ${read().online ? 'on' : 'off'}`;
    if (!open || !read().online) return;
    const result = decide({ ...open.r, online: true });
    balance = result.balance;
    out.textContent = `Asked again with the same request. ${result.text}`;
    open.line.textContent = word[result.status];
    open = undefined;
  });
  form.addEventListener('submit', (e) => {
    e.preventDefault();
    if (open) {
      out.textContent = 'You already have a request without an answer. Switch the HR system on to settle it.';
      return;
    }
    const r = read();
    const result = decide(r);
    balance = result.balance;
    out.textContent = result.text;
    again.hidden = false;
    const li = document.createElement('li');
    const what = document.createElement('span');
    const verdict = document.createElement('b');
    what.textContent = `${r.name || 'No name'}, ${r.days} ${r.days === 1 ? 'day' : 'days'}`;
    verdict.textContent = word[result.status];
    if (result.status === 'unclear') open = { r, line: verdict };
    li.append(what, verdict);
    log.prepend(li);
    while (log.children.length > 5) log.lastElementChild!.remove();
  });
  again.addEventListener('click', () => {
    open = undefined;
    balance = START;
    form.reset();
    label.textContent = 'HR system is on';
    log.replaceChildren();
    out.textContent = `Back to ${START} days.`;
    again.hidden = true;
  });
}
