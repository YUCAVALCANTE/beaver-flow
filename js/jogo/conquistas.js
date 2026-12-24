// Beaver.flow: conquistas, entalhadas em rodelas de tronco. Celebram o que o jogo consegue observar
// (fechar um ato, prever bem, transferir sem ajuda, revisar). Não liberam nada.
import { L } from './i18n.js';
import { h } from './ui.js';
import { AVANCADAS } from '../../conteudo/avancado/indice.js';

const doAto = (ato, cor, icone, nome, desc) => ({
  id: `ato-${ato}`, cor, icone, nome, desc,
  medir: (C, st) => {
    const ids = C.mundos.filter(m => m.ato === ato && !m.projeto).flatMap(m => m.missoes);
    return { feitos: ids.filter(id => st.missoes[id]?.concluida).length, total: ids.length };
  },
});

export const CONQUISTAS = [
  { id: 'primeira-gota', cor: '#77B3C7', icone: 'fonte', nome: { pt: 'Primeira gota', en: 'First drop' }, desc: { pt: 'Concluiu a primeira missão.', en: 'Completed the first mission.' },
    medir: (C, st) => ({ feitos: Math.min(Object.values(st.missoes).filter(r => r.concluida).length, 1), total: 1 }) },
  doAto('nascente', '#638E65', 'fluxo', { pt: 'Nascente domada', en: 'Headwaters tamed' }, { pt: 'Concluiu o ato Nascente: fontes, ETL e ELT.', en: 'Completed the Headwaters act: sources, ETL and ELT.' }),
  doAto('tratamento', '#B98A57', 'camadas', { pt: 'Água tratada', en: 'Treated water' }, { pt: 'Concluiu o ato Tratamento: reservatórios, camadas e qualidade.', en: 'Completed the Treatment act: reservoirs, layers and quality.' }),
  doAto('expansao', '#316A7D', 'escala', { pt: 'Rio largo', en: 'Wide river' }, { pt: 'Concluiu o ato Expansão: orquestração, streaming e escala.', en: 'Completed the Expansion act: orchestration, streaming and scale.' }),
  doAto('resiliencia', '#8A6236', 'rastro', { pt: 'Rio que aguenta', en: 'Resilient river' }, { pt: 'Concluiu o ato Resiliência: linhagem, custo e governança.', en: 'Completed the Resilience act: lineage, cost and governance.' }),
  { id: 'rio-completo', cor: '#E0B243', icone: 'nuvem', nome: { pt: 'O rio completo', en: 'The whole river' }, desc: { pt: 'Concluiu o projeto final.', en: 'Completed the final project.' },
    medir: (C, st) => ({ feitos: st.missoes['rio-completo']?.concluida ? 1 : 0, total: 1 }) },
  { id: 'previsor', cor: '#5E7FA0', icone: 'qualidade', nome: { pt: 'Olho de castor', en: 'Beaver\'s eye' }, desc: { pt: 'Acertou 8 previsões antes de rodar o fluxo.', en: 'Got 8 predictions right before running the flow.' },
    medir: (C, st) => ({ feitos: Math.min(Object.values(st.missoes).reduce((s, r) => s + Object.values(r.previsoes || {}).filter(p => p === true).length, 0), 8), total: 8 }) },
  { id: 'autonomia', cor: '#B5543C', icone: 'agenda', nome: { pt: 'Por conta própria', en: 'On your own' }, desc: { pt: 'Resolveu 5 transferências sem abrir dica.', en: 'Solved 5 transfer tasks without opening a hint.' },
    medir: (C, st) => ({ feitos: Math.min(Object.values(st.missoes).filter(r => r.transf && !r.transf.pista).length, 5), total: 5 }) },
  { id: 'memoria', cor: '#29463F', icone: 'corredeira', nome: { pt: 'Memória de rio', en: 'River memory' }, desc: { pt: 'Fez a revisão em 3 dias diferentes.', en: 'Did the review on 3 different days.' },
    medir: (C, st) => ({ feitos: Math.min((st.revisoes || []).length, 3), total: 3 }) },
  { id: 'nivel-avancado', avancada: true, cor: '#7A3E2B', icone: 'reservatorio', nome: { pt: 'Nível avançado', en: 'Advanced level' }, desc: { pt: 'Concluiu as 14 missões da Grande Represa.', en: 'Completed the 14 missions of the Great Dam.' },
    medir: (C, st) => ({ feitos: AVANCADAS.filter(m => st.avancado?.[m.id]?.concluida).length, total: AVANCADAS.length }) },
];

export const calcularConquistas = (C, st) => CONQUISTAS.map(c => { const m = c.medir(C, st); return { ...c, ...m, ganha: m.feitos >= m.total }; });
export const idsGanhas = (C, st) => calcularConquistas(C, st).filter(c => c.ganha).map(c => c.id);

// Rodela de tronco com anéis e o ícone entalhado
export function seloSVG(c, ganha) {
  const anel = [30, 24, 18, 12].map((r, i) => `<circle r="${r}" fill="none" stroke="#7B5229" stroke-width="${i ? 0.8 : 1.4}" opacity="${0.55 - i * 0.08}"/>`).join('');
  const ico = (window.ARTE?.icone(c.icone, 'selo-ico') || '').replace('<svg ', '<svg x="-12" y="-12" width="24" height="24" ');
  const svg = `<svg viewBox="-40 -40 80 80" class="selo-svg${ganha ? '' : ' apagado'}" aria-hidden="true" focusable="false">` +
    `<ellipse cx="0" cy="4" rx="36" ry="34" fill="#5E4227"/><circle r="35" fill="#E7C894"/>${anel}` +
    `<circle r="35" fill="none" stroke="#8A6236" stroke-width="4"/><circle r="21" fill="${c.cor}" opacity="${ganha ? 0.92 : 0.25}"/>` +
    `${ico}</svg>`;
  return h('span', { class: 'selo-disco', arte: svg });
}

export function secaoConquistas(C, st) {
  const lista = calcularConquistas(C, st);
  return h('ul', { class: 'selos' }, lista.map(c => h('li', { class: `selo-item${c.ganha ? ' ganha' : ''}` },
    seloSVG(c, c.ganha),
    h('span', { class: 'selo-txt' }, h('b', {}, L(c.nome.pt, c.nome.en)), h('small', {}, L(c.desc.pt, c.desc.en)),
      c.ganha ? null : h('small', { class: 'selo-prog' }, `${c.feitos}/${c.total}`)))));
}
