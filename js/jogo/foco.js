// Beaver.flow: a tela focada (missão, revisão e "Já sei um pouco"). O topo do jogo some; fica uma faixa com
// "< Code Fauna", o ✕ que volta ao mapa, a barra de progresso (um canal que enche) e o botão de som.
import { L } from './i18n.js';
import { h } from './ui.js';
import * as E from './estado.js';
import { som } from './som.js';

export function botaoSom(classe = 'b-icone som-botao') {
  const b = h('button', { class: classe, type: 'button' });
  const pintar = () => {
    const on = E.estado().ajustes.som !== false;
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', L('Sons', 'Sounds'));
    b.textContent = on ? '🔊' : '🔇';
  };
  b.addEventListener('click', () => {
    E.ajustar('som', E.estado().ajustes.som === false);
    pintar(); som('clique');
    document.querySelectorAll('.som-botao').forEach(x => { if (x !== b) x.dispatchEvent(new Event('repintar')); });
  });
  b.addEventListener('repintar', pintar);
  pintar();
  return b;
}

export function voltarCF() {
  return h('a', { class: 'voltar-cf', href: '/code-fauna/', 'aria-label': L('Voltar para a Code Fauna', 'Back to Code Fauna') },
    h('span', { 'aria-hidden': 'true' }, '<'), h('span', { class: 'vt', 'aria-hidden': 'true' }, ' Code Fauna'));
}

export function cabecaFoco(frac, rotulo) {
  const agua = h('i', { style: { width: `${Math.round(frac * 100)}%` } });
  return h('header', { class: 'foco-cab' },
    voltarCF(),
    h('a', { class: 'foco-sair', href: '#/mapa', 'aria-label': L('Sair para o mapa', 'Leave to the map') }, '✕'),
    h('div', { class: 'foco-prog' },
      h('div', { class: 'foco-barra', role: 'progressbar', 'aria-label': rotulo || L('Progresso', 'Progress'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(Math.round(frac * 100)) }, agua)),
    botaoSom());
}
export function atualizarBarra(cab, frac) {
  const b = cab.querySelector('.foco-barra');
  if (!b) return;
  b.setAttribute('aria-valuenow', String(Math.round(frac * 100)));
  b.firstChild.style.width = `${Math.round(frac * 100)}%`;
}
