// Beaver.flow: a jornada rio abaixo. XP, nível de construtor, sequência de dias, travas e próxima missão.
// As missões abrem em ordem; o teste "Já sei um pouco" pode liberar mundos inteiros (E.liberado = último mundo liberado).
import { L } from './i18n.js';
import * as E from './estado.js';
import { AVANCADAS } from '../../conteudo/avancado/indice.js';

export const NIVEIS = [
  { min: 0, nome: { pt: 'Aprendiz de canal', en: 'Channel apprentice' } },
  { min: 120, nome: { pt: 'Construtor de comportas', en: 'Sluice builder' } },
  { min: 300, nome: { pt: 'Guardião do reservatório', en: 'Reservoir keeper' } },
  { min: 520, nome: { pt: 'Mestre das estações', en: 'Station master' } },
  { min: 780, nome: { pt: 'Engenheiro do rio', en: 'River engineer' } },
  { min: 1050, nome: { pt: 'Castor-mestre', en: 'Master beaver' } },
];

// XP: 10 por etapa resolvida (5 se abriu a última dica, que mostra a resposta), 25 pela transferência, 20 ao concluir.
export function xp(reg) {
  if (!reg) return 0;
  const et = Object.values(reg.etapas || {}).reduce((s, e) => s + (e.demo ? 5 : 10), 0);
  return et + (reg.transf ? (reg.transf.demo ? 10 : 25) : 0) + (reg.concluida ? 20 : 0);
}
export const xpTotal = (st = E.estado()) => [...Object.values(st.missoes), ...Object.values(st.avancado || {})].reduce((s, r) => s + xp(r), 0);

// Nível da missão (rubrica do GDD): 1 Reconhecer (concluiu vendo alguma resposta), 2 Aplicar, 3 Transferir.
export function nivelMissao(reg) {
  if (!reg?.concluida) return 0;
  const usou = Object.values(reg.etapas || {}).some(e => e.demo) || reg.transf?.demo;
  if (usou) return 1;
  return reg.transf && !reg.transf.pista ? 3 : 2;
}

export function nivelJornada(total = xpTotal()) {
  let i = 0;
  while (i + 1 < NIVEIS.length && total >= NIVEIS[i + 1].min) i++;
  const atual = NIVEIS[i], prox = NIVEIS[i + 1];
  const pct = prox ? Math.round(100 * (total - atual.min) / (prox.min - atual.min)) : 100;
  return { n: i + 1, nome: L(atual.nome.pt, atual.nome.en), prox: prox ? prox.min : null, falta: prox ? prox.min - total : 0, pct };
}

export function sequencia(st = E.estado()) {
  const dias = new Set(st.dias || []);
  let d = E.hoje();
  if (!dias.has(d)) d -= 1;
  let n = 0;
  while (dias.has(d)) { n++; d--; }
  return n;
}

export const mundoDe = (C, id) => C.mundos.find(m => m.missoes.includes(id));
export const mundoFeito = (C, m) => m.missoes.every(id => E.estado().missoes[id]?.concluida);
export const mundoIniciado = (C, m) => m.missoes.some(id => { const r = E.estado().missoes[id]; return r && (r.concluida || r.passo > 0 || Object.keys(r.etapas || {}).length); });

export function desbloqueada(C, id) {
  const st = E.estado();
  const i = C.ordem.indexOf(id);
  if (i <= 0) return true;
  const r = st.missoes[id];
  if (r && (r.concluida || r.passo > 0 || Object.keys(r.etapas || {}).length)) return true;
  if (st.missoes[C.ordem[i - 1]]?.concluida) return true;
  const m = mundoDe(C, id), lib = st.liberado || 0;
  return !!m && (m.n <= lib || (m.n === lib + 1 && m.missoes[0] === id && lib > 0));
}
export const mundoAberto = (C, m) => desbloqueada(C, m.missoes[0]);

export function proximaMissao(C) {
  const st = E.estado();
  if (st.ultima && C.missoes[st.ultima] && !st.missoes[st.ultima]?.concluida && desbloqueada(C, st.ultima)) return st.ultima;
  const abertas = C.ordem.filter(id => !st.missoes[id]?.concluida && desbloqueada(C, id));
  return abertas.find(id => mundoDe(C, id).n > (st.liberado || 0)) || abertas[0] || null;
}
// ---------- nível avançado ----------
// Abre com o mundo ligado concluído, ou tudo de uma vez para quem concluiu o curso. Começou, não fecha mais.
export const cursoFeito = C => C.ordem.every(id => E.estado().missoes[id]?.concluida);
export function avancadaAberta(C, m) {
  const r = E.estado().avancado[m.id];
  return !!(r && (r.concluida || r.passo > 0 || Object.keys(r.etapas || {}).length)) || mundoFeito(C, C.mundos.find(x => x.n === m.mundo)) || cursoFeito(C);
}
export const avancadasFeitas = () => AVANCADAS.filter(m => E.estado().avancado[m.id]?.concluida).length;
export function proximaAvancada(C, depoisDe) {
  const livre = m => !E.estado().avancado[m.id]?.concluida && avancadaAberta(C, m), u = AVANCADAS.find(m => m.id === E.estado().ultimaAv);
  if (!depoisDe && u && livre(u)) return u;
  const i = AVANCADAS.findIndex(m => m.id === depoisDe);
  return AVANCADAS.slice(i + 1).find(livre) || AVANCADAS.find(livre) || null;
}

export const temProgresso = (st = E.estado()) => Object.keys(st.missoes).length > 0;
