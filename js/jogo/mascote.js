// Beaver.flow: o castor vivo. Respira, pisca, mexe o rabo e reage ao que acontece (feliz, pensa, erro, comemora).
// Tocar nele faz o rabo bater na água e ele diz uma frase curta.
import { L } from './i18n.js';
import { h } from './ui.js';
import { som } from './som.js';

let n = 0;
export function castorVivo(classe = '') {
  const id = `v${++n}`;
  const el = h('span', { class: `castor-vivo ${classe}`, 'aria-hidden': 'true',
    arte: `<svg viewBox="-62 -122 126 132" class="castor-svg" focusable="false"><g class="corpo-vivo">${window.ARTE?.castor('vivo', id) || ''}</g>` +
      `<g class="respingo"><circle cx="46" cy="-2" r="3" fill="#9CE0F2"/><circle cx="56" cy="-10" r="2.2" fill="#9CE0F2"/><circle cx="38" cy="-12" r="1.8" fill="#9CE0F2"/></g></svg>` });
  return el;
}

const timers = new WeakMap();
export function reagir(tipo, alvo = document) {
  alvo.querySelectorAll('.castor-vivo').forEach(c => {
    c.classList.remove('r-feliz', 'r-pensa', 'r-erro', 'r-comemora', 'r-rabo');
    void c.getBoundingClientRect();
    c.classList.add(`r-${tipo}`);
    clearTimeout(timers.get(c));
    timers.set(c, setTimeout(() => c.classList.remove(`r-${tipo}`), tipo === 'comemora' ? 2400 : 1300));
  });
}

const FRASES = [
  ['Todo dado tem uma nascente. Saber de onde veio é metade do trabalho.', 'All data has a source. Knowing where it came from is half the job.'],
  ['Nunca sobrescreva o Bronze. Ele é a prova do que chegou.', 'Never overwrite Bronze. It\'s the evidence of what arrived.'],
  ['Rodar duas vezes tem que dar o mesmo que rodar uma.', 'Running twice must give the same as running once.'],
  ['Rejeitado não é apagado: é separado para alguém olhar.', 'Rejected isn\'t deleted: it\'s set aside for someone to check.'],
  ['A ordem das peças muda o que sai do canal.', 'The order of the pieces changes what comes out of the channel.'],
  ['Errar aqui não custa nada. Cada erro vem explicado.', 'Mistakes cost nothing here. Every one is explained.'],
];
// Castor que fala quando tocado (botão acessível)
export function castorFalante(classe = '') {
  const balao = h('span', { class: 'castor-balao', role: 'status' });
  const c = castorVivo(classe);
  let i = Math.floor(Math.random() * FRASES.length);
  const b = h('button', { class: 'castor-botao', type: 'button', 'aria-label': L('Tocar no Beaver', 'Tap Beaver'), onclick: () => {
    som('rabo'); reagir('rabo', b);
    const [pt, en] = FRASES[i++ % FRASES.length];
    balao.textContent = L(pt, en); balao.classList.add('visivel');
    clearTimeout(b.t); b.t = setTimeout(() => balao.classList.remove('visivel'), 4200);
  } }, c);
  return h('span', { class: 'castor-falante' }, balao, b);
}
