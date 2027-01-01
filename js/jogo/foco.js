// Beaver.flow: a tela focada (missão, revisão e "Já sei um pouco"). O topo do jogo some; fica uma faixa com
// "< Code Fauna", o × que volta ao mapa, a barra de progresso (um canal que enche) e o botão de som.
import { L } from './i18n.js';
import { h, icone } from './ui.js';
import * as E from './estado.js';
import { som } from './som.js';
import { ligarVoz, vozLigada } from './voz.js';
import { castorVivo } from './mascote.js';
import { ilhaSVG } from './ilhas.js';

// este botão cala tudo; na roda dentada cada som tem o seu
const algumSom = () => E.estado().ajustes.som !== false || vozLigada();
export function botaoSom(classe = 'b-icone som-botao') {
  const b = h('button', { class: classe, type: 'button' });
  const pintar = () => {
    const on = algumSom();
    b.setAttribute('aria-pressed', String(on));
    b.setAttribute('aria-label', L('Sons', 'Sounds'));
    b.replaceChildren(icone(on ? 'som' : 'mudo'));
  };
  b.addEventListener('click', () => {
    const v = !algumSom(); E.ajustar('som', v); E.ajustar('somBicho', v); ligarVoz(v);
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

export function cabecaFoco(frac, rotulo, sair = { href: '#/mapa', nome: L('Sair para o mapa', 'Leave to the map') }) {
  const agua = h('i', { style: { width: `${Math.round(frac * 100)}%` } });
  return h('header', { class: 'foco-cab' },
    voltarCF(),
    h('a', { class: 'foco-sair', href: sair.href, 'aria-label': sair.nome }, icone('fechar')),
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

// O trecho de rio no fim da missão e da revisão, com o castor à esquerda e a ilha do mundo à direita. É só enfeite
// (fora da leitura) e fica no fluxo da página: nunca cobre o que a pessoa está lendo ou respondendo.
export function margemDoRio(ilha) {
  return h('div', { class: 'margem-rio', 'aria-hidden': 'true' }, h('i', { class: 'brilhos' }), h('div', { class: 'castor-margem' }, h('img', { src: 'img/maquete/jangada.webp', alt: '', width: '520', height: '320' }), castorVivo('na-jangada')),
    ilha ? h('div', { class: 'margem-ilha', arte: ilhaSVG(ilha) }) : null);
}
