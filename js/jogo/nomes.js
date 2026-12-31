// Beaver.flow: o nome dos mundos. Em português, o nome traduzido vem em destaque e o original em inglês, pequeno, ao lado.
import { L } from './i18n.js';
import { h } from './ui.js';

export const EM_PORTUGUES = {
  'Source': 'Fonte',
  'Flow': 'Fluxo',
  'Reservoir': 'Reservatório',
  'Layers': 'Camadas',
  'Quality': 'Qualidade',
  'Schedule': 'Agenda',
  'Rapids': 'Corredeiras',
  'Scale': 'Escala',
  'Trace': 'Rastro',
  'Cloud': 'Nuvem',
  'Delta': 'Delta',
};
export const nomeCurto = nome => L(EM_PORTUGUES[nome] || nome, nome);

/** O nome para títulos: traduzido, com o original pequeno ao lado quando os dois são diferentes. */
export function nomeDoMundo(nome) {
  const curto = nomeCurto(nome);
  return h('span', { class: 'nome-mundo' }, curto, curto === nome ? null : h('small', { class: 'nome-en', lang: 'en' }, ` ${nome}`));
}
