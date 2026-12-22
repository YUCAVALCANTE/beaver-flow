// Beaver.flow: sons curtos das ações, sintetizados com Web Audio (nenhum arquivo, nenhum som ambiente).
// Só tocam depois do primeiro toque da pessoa e podem ser desligados (fica salvo).
import * as E from './estado.js';

let ctx = null, liberado = false;
const ligado = () => E.estado().ajustes.som !== false;
export function liberarSom() {
  if (liberado) return;
  liberado = true;
  try { ctx = new (window.AudioContext || window.webkitAudioContext)(); } catch { ctx = null; }
}
addEventListener('pointerdown', liberarSom, { once: true, capture: true });
addEventListener('keydown', liberarSom, { once: true, capture: true });

function nota(freq, ini, dur, { tipo = 'sine', vol = 0.15, ate = null } = {}) {
  const t0 = ctx.currentTime + ini, o = ctx.createOscillator(), g = ctx.createGain();
  o.type = tipo; o.frequency.setValueAtTime(freq, t0);
  if (ate) o.frequency.exponentialRampToValueAtTime(ate, t0 + dur);
  g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(vol, t0 + 0.012); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
  o.connect(g).connect(ctx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
}
// Água: ruído filtrado que sobe e desce (um "splash" curto)
function agua(ini = 0, dur = 0.35, vol = 0.12, freq = 1400) {
  const t0 = ctx.currentTime + ini, n = Math.floor(ctx.sampleRate * dur);
  const buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n) ** 2;
  const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
  src.buffer = buf; f.type = 'bandpass'; f.frequency.setValueAtTime(freq, t0); f.frequency.exponentialRampToValueAtTime(freq / 2.5, t0 + dur); f.Q.value = 1.4; g.gain.value = vol;
  src.connect(f).connect(g).connect(ctx.destination); src.start(t0);
}
// Madeira: batida seca (encaixar uma peça)
const madeira = (ini = 0, f = 320) => { nota(f, ini, 0.07, { tipo: 'triangle', vol: 0.18, ate: f * 0.6 }); };

const SONS = {
  clique: () => nota(700, 0, 0.05, { tipo: 'triangle', vol: 0.07 }),
  encaixe: () => { madeira(0, 340); madeira(0.06, 260); },
  tirar: () => madeira(0, 220),
  correr: () => { agua(0, 0.6, 0.1, 1800); agua(0.25, 0.5, 0.07, 1200); },
  gota: () => nota(1300, 0, 0.12, { tipo: 'sine', vol: 0.1, ate: 600 }),
  ok: () => { nota(523, 0, 0.13, { tipo: 'triangle' }); nota(784, 0.09, 0.22, { tipo: 'triangle' }); },
  erro: () => nota(220, 0, 0.2, { tipo: 'sine', vol: 0.13, ate: 160 }),
  pista: () => { nota(990, 0, 0.08, { vol: 0.07 }); nota(1320, 0.07, 0.12, { vol: 0.06 }); },
  fim: () => { [523, 659, 784, 1047].forEach((f, i) => nota(f, i * 0.11, 0.3, { tipo: 'triangle', vol: 0.13 })); agua(0.45, 0.7, 0.08, 1600); },
  conquista: () => { [784, 988, 1319].forEach((f, i) => nota(f, i * 0.09, 0.35, { vol: 0.11 })); },
  rabo: () => { madeira(0, 180); agua(0.03, 0.3, 0.1, 900); },
};
export function som(nome) {
  if (!ligado() || !liberado || !ctx) return;
  try { if (ctx.state === 'suspended') ctx.resume(); SONS[nome]?.(); } catch { /* sem áudio, sem problema */ }
}
