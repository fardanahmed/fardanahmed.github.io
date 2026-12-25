// The glass floats: it gives way a little to the pointer, so the paper moves behind it. Nothing here is needed to read or use the page.
const glass = document.querySelector<HTMLElement>('.glass');
const scene = glass?.closest<HTMLElement>('.side');
if (glass && scene && matchMedia('(hover: hover)').matches && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
  const go = (x: number, y: number) => (glass.style.setProperty('--tx', `${x}px`), glass.style.setProperty('--ty', `${y}px`));
  scene.addEventListener('pointermove', (e) => go((e.clientX / innerWidth - 0.5) * -28, (e.clientY / innerHeight - 0.5) * -20));
  scene.addEventListener('pointerleave', () => go(0, 0));
}
