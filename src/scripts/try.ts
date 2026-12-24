// The small things to try on the project sheets.
for (const box of document.querySelectorAll<HTMLElement>('[data-scan]')) {
  const say = box.querySelector<HTMLElement>('.say')!;
  box.addEventListener('click', (e) => {
    const b = (e.target as Element).closest<HTMLButtonElement>('button');
    if (!b) return;
    if (!b.dataset.fix) {
      say.textContent = b.dataset.ok === undefined ? 'That one matches the scan.' : 'Already corrected.';
      return;
    }
    b.querySelector('span')!.textContent = b.dataset.fix;
    delete b.dataset.fix;
    b.dataset.ok = '';
    say.textContent = 'Found it. In the portal a person makes this check before the record is saved.';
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
  const act = (who: string, action: string) => {
    if (paid) return 'This one is finished. A decision cannot be changed.';
    if (who === 'Amir') return 'Refused. This is your own expense, so someone else has to do it.';
    if (action === 'approve') {
      if (approvedBy) return `Already approved by ${approvedBy}. A decision cannot be changed.`;
      if (who !== 'Bilal') return 'Refused. Noor may pay, but not approve.';
      approvedBy = who;
      return 'Approved by Bilal. Now someone else has to pay it.';
    }
    if (!approvedBy) return 'Refused. Nobody has approved it yet.';
    if (who === approvedBy) return 'Refused. You approved it, so you cannot pay it as well.';
    paid = true;
    return 'Paid back by Noor. Three people saw it, and all three are on record.';
  };
  box.addEventListener('click', (e) => {
    const button = (e.target as Element).closest<HTMLButtonElement>('button');
    if (button) say.textContent = act(box.querySelector<HTMLInputElement>('input:checked')!.value, button.value);
  });
}
