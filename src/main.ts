import '@fontsource/eb-garamond/latin-400.css';
import '@fontsource/bona-nova/latin-400-italic.css';
import '@fontsource/eb-garamond/latin-ext-400.css';
import '@fontsource/bona-nova/latin-ext-400-italic.css';
import './ui/style.css';
import { audioOff, audioOn, audioUpdate, initAudio } from './audio/engine';
import { initDev, toggleDev } from './dev/panel';
import { initScene, sceneDebug, sceneMotion, sceneUpdate } from './scene/engine';
import { G, hooks, onRender, render, showTitle } from './ui/core';
import { applySettings, initSheets } from './ui/sheets';
import { initHotspots } from './scene/hotspots';
import { actionsAt, buildShell, openSheet } from './ui/shell';

buildShell(document.getElementById('app')!);
initSheets();
initScene(document.getElementById('scene') as HTMLCanvasElement);
initHotspots(document.getElementById('scene') as HTMLCanvasElement, actionsAt, onRender);
initAudio(() => G.settings);
initDev();

hooks.audioOn = () => { if (G.settings.audio) audioOn(G.settings); if (G.playing) audioUpdate(G.s); };
hooks.audioOff = () => audioOff();
hooks.started = () => { applySettings(); if (G.settings.audio) audioOn(G.settings); };

onRender(() => {
  sceneUpdate(G.s);
  sceneMotion(!document.body.classList.contains('reduce'));
  if (G.settings.audio) audioUpdate(G.s);
});

const KEYS: Record<string, Parameters<typeof openSheet>[0]> = { i: 'pack', c: 'make', h: 'cabin', m: 'map', j: 'journal', p: 'people' };
window.addEventListener('keydown', (e) => {
  if (e.key === '`') { toggleDev(); return; }
  if (!G.playing || e.ctrlKey || e.metaKey || e.altKey) return;
  if (document.getElementById('modal')!.classList.contains('open')) return;
  if (e.key === 'Escape') { if (G.sheet) openSheet(null); else openSheet('menu'); return; }
  const id = KEYS[e.key.toLowerCase()];
  if (id && Array.from(document.querySelectorAll('#nav button')).some((b) => b.textContent?.toLowerCase() === (id === 'pack' ? 'pack' : id === 'make' ? 'make' : id))) openSheet(id);
});

applySettings();
showTitle();
if (new URLSearchParams(location.search).has('dev')) toggleDev();
(window as unknown as { vatra: unknown }).vatra = import.meta.env.DEV ? { G, render, scene: sceneDebug } : { G, render };
// the scene inspector exists only in development builds; a production build drops this branch entirely
if (import.meta.env.DEV) void import('./scene/inspector');
