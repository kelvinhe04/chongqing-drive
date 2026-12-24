// Teclado, control de mando y tactil
import { clamp } from '../core/util.js';
export const keys = new Set(), joy = { on: false, x: 0, y: 0 }, tbtn = { ni: 0, hb: 0 }; const L = {}; export const on = (a, f) => (L[a] ??= []).push(f); export const fire = (a, ...x) => L[a]?.forEach(f => f(...x));
const MAP = { Space: 'jump', KeyF: 'ability', KeyE: 'enter', Enter: 'enter', KeyR: 'respawn', KeyC: 'camera', KeyH: 'horn', KeyM: 'map', KeyG: 'garage', KeyL: 'lights', KeyP: 'photo', KeyT: 'time', KeyN: 'next', KeyK: 'mute', Tab: 'menu', Escape: 'back', Digit1: 'c1', Digit2: 'c2', Digit3: 'c3', Digit4: 'c4', Digit5: 'c5' };
export let locked = false; export const lock = v => { locked = v; if (v) keys.clear(); };
addEventListener('keydown', e => { if (/^(INPUT|TEXTAREA|SELECT)$/.test(e.target.tagName) && e.code !== 'Escape') return; const a = MAP[e.code]; if (locked) { if (a === 'back' || a === 'map' && 0) { fire('back'); e.preventDefault(); } return; } if (/^(Arrow|Space|Tab)/.test(e.code) || a === 'menu') e.preventDefault(); if (e.repeat || e.ctrlKey && e.code !== 'ControlLeft' || e.metaKey) return; keys.add(e.code); if (a) fire(a); fire('any'); });
addEventListener('keyup', e => { keys.delete(e.code); if (e.code === 'KeyH') fire('hornoff'); }); addEventListener('blur', () => keys.clear());
const k = (...c) => c.some(x => keys.has(x)) ? 1 : 0; let pb = []; export let pad = false;
export function readInput(I, v) {
  let st = k('KeyA', 'ArrowLeft') - k('KeyD', 'ArrowRight'), th = k('KeyW', 'ArrowUp'), br = k('KeyS', 'ArrowDown'), hb = k('ControlLeft', 'ControlRight', 'KeyX', 'KeyB'), ni = k('ShiftLeft', 'ShiftRight'); let pitch = th - br, roll = 0;
  const g = navigator.getGamepads?.()[0]; if (g && g.connected) { const ax = g.axes[0] ?? 0, ay = g.axes[1] ?? 0, B = i => g.buttons[i]?.value ?? 0; if (Math.abs(ax) > .14) { st -= ax; pad = true; } if (B(7) > .05) { th = Math.max(th, B(7)); pad = true; } br = Math.max(br, B(6)); hb = Math.max(hb, B(5) > .5 ? 1 : 0); ni = Math.max(ni, B(1) > .5 || B(4) > .5 ? 1 : 0); if (Math.abs(ay) > .3) pitch -= ay; const ed = (i, a) => { const p = B(i) > .5; if (p && !pb[i]) fire(a); pb[i] = p; }; ed(0, 'jump'); ed(2, 'ability'); ed(3, 'enter'); ed(8, 'map'); ed(9, 'menu'); ed(11, 'camera'); ed(12, 'horn'); ed(13, 'respawn'); }
  if (joy.on) { st -= joy.x; const m = Math.hypot(joy.x, joy.y); if (joy.y < .35) th = Math.max(th, clamp(m * 1.15)); else br = Math.max(br, clamp(joy.y * 1.1)); pitch = -joy.y; } ni = Math.max(ni, tbtn.ni); hb = Math.max(hb, tbtn.hb);
  if (locked) st = th = br = hb = ni = pitch = 0; I.st = clamp(st, -1, 1); I.th = clamp(th); I.br = clamp(br); I.hb = hb; I.ni = ni; I.pitch = clamp(pitch, -1, 1); I.roll = 0;
}
