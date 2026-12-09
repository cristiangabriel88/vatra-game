// Pointing at the picture. Nothing is outlined or labelled until the pointer rests on a real thing;
// then a quiet name, and on a click the same actions the panel offers for it.
import { sceneHit, sceneHover } from './engine';
import type { Hot } from './scenes/cabin';

export function initHotspots(canvas: HTMLCanvasElement, actions: (target: string) => HTMLElement[], onChange: (f: () => void) => void): void {
  const stage = canvas.parentElement!;
  const tip = document.createElement('div'); tip.id = 'scene-tip';
  const pop = document.createElement('div'); pop.id = 'scene-pop';
  stage.append(tip, pop);
  let open: Hot | null = null;

  const at = (e: PointerEvent | MouseEvent): [number, number] => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const place = (el: HTMLElement, x: number, y: number, dx: number, dy: number): void => {
    const w = stage.clientWidth, h = stage.clientHeight;
    el.style.left = `${Math.max(4, Math.min(w - el.offsetWidth - 4, x + dx))}px`;
    el.style.top = `${Math.max(4, Math.min(h - el.offsetHeight - 4, y + dy))}px`;
  };
  const close = (): void => { open = null; pop.classList.remove('on'); };

  canvas.addEventListener('pointermove', (e) => {
    const [x, y] = at(e), hit = sceneHit(x, y);
    sceneHover(hit);
    canvas.style.cursor = hit ? 'pointer' : '';
    if (hit && !open) { tip.textContent = hit.label; tip.classList.add('on'); place(tip, x, y, 14, 16); } else tip.classList.remove('on');
  });
  canvas.addEventListener('pointerleave', () => { sceneHover(null); tip.classList.remove('on'); canvas.style.cursor = ''; });
  canvas.addEventListener('click', (e) => {
    const [x, y] = at(e), hit = sceneHit(x, y);
    if (!hit || (open && open.target === hit.target)) { close(); return; }
    const rows = actions(hit.target);
    const title = document.createElement('h4'); title.textContent = hit.label;
    const none = document.createElement('p'); none.textContent = 'Nothing to do with it just now.';
    pop.replaceChildren(title, ...(rows.length ? rows : [none]));
    open = hit; tip.classList.remove('on'); pop.classList.add('on');
    place(pop, x, y, 10, 10);
  });
  document.addEventListener('pointerdown', (e) => { if (open && e.target !== canvas && !pop.contains(e.target as Node)) close(); });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && open) close(); });
  // anything that changes the game redraws the panel; the popover's buttons would be stale, so it goes
  onChange(close);
}
