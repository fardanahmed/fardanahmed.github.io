// A press on the button shows what comes after it, the next press goes back. Nothing here is needed to read the page.
for (const box of document.querySelectorAll<HTMLElement>('[data-swap]'))
  box.querySelector('button')!.addEventListener('click', () => {
    for (const e of box.querySelectorAll<HTMLElement>('[data-before], [data-after]')) e.hidden = !e.hidden;
  });

// Each press sends the same request once more. The days are booked once.
for (const box of document.querySelectorAll<HTMLElement>('[data-sent]')) {
  const sent = box.querySelector('b')!;
  box.querySelector('button')!.addEventListener('click', () => (sent.textContent = String(Number(sent.textContent) + 1)));
}
