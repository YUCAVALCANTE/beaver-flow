// Beaver.flow: peças de tela. h() cria elementos com textContent (nunca HTML vindo de quem joga).
// "arte" é o único atalho para HTML, e só recebe o SVG gerado pelo próprio jogo (js/cena.js e js/jogo/ilhas.js).
// Estilos só pelo CSSOM (style: { ... }), por causa da CSP style-src 'self'.
import { L } from './i18n.js';

export function h(tag, attrs = {}, ...filhos) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v);
    else if (k === 'class') el.className = v;
    else if (k === 'arte') el.innerHTML = v;
    else if (k === 'style') Object.assign(el.style, v);
    else el.setAttribute(k, v === true ? '' : v);
  }
  for (const f of filhos.flat(Infinity)) if (f != null && f !== false) el.append(f instanceof Node ? f : document.createTextNode(String(f)));
  return el;
}
export const limpar = el => { el.replaceChildren(); return el; };

let vivo;
export function anunciar(msg) {
  vivo = vivo || document.getElementById('anuncio');
  if (!vivo) return;
  vivo.textContent = '';
  setTimeout(() => { vivo.textContent = msg; }, 50);
}

// Ação sem volta: o primeiro clique só pergunta e quem confirma é outro clique, separado.
// Duplo clique, toque duplo e tecla segurada contam como um clique só.
export function cliqueSeparado() {
  let ultimo = -1e9;
  return e => { const colado = e.detail > 1 || e.timeStamp - ultimo < 600; ultimo = e.timeStamp; return !colado; };
}

// Ícone de traço (24x24) do conjunto do jogo
export const icone = (nome, classe = '') => h('span', { class: `ic ${classe}`, 'aria-hidden': 'true', arte: window.ARTE?.icone(nome) || '' });

export const NOMES = { beaver: 'Beaver', brook: 'Brook', reed: 'Reed' };
export const papel = q => q === 'brook' ? L('Brook, qualidade', 'Brook, quality') : q === 'reed' ? L('Reed, estações', 'Reed, stations') : L('Beaver, guia', 'Beaver, guide');
export const retrato = (quem, classe = '') => h('span', { class: `medalhao m-${quem} ${classe}`, 'aria-hidden': 'true', arte: window.ARTE?.retrato(quem) || '' });

// Fala de um personagem: medalhão + balão
export function fala(quem, ...conteudo) {
  return h('div', { class: `fala fala-${quem}` }, retrato(quem),
    h('div', { class: 'fala-balao' }, h('p', { class: 'fala-quem' }, papel(quem)), ...conteudo));
}

// O que é mais largo do que a tela rola para o lado, e a borda mostra que há mais: um esmaecido com uma seta
export function rolo(el) {
  const caixa = h('div', { class: 'rolo' }, el);
  const ver = () => { const resta = el.scrollWidth - el.clientWidth - el.scrollLeft; caixa.classList.toggle('mais', resta > 4); caixa.classList.toggle('antes', el.scrollLeft > 4); };
  for (const e of ['scroll', 'input']) el.addEventListener(e, ver, { passive: true });
  new ResizeObserver(ver).observe(el);
  return caixa;
}

// Tabela legível por leitor de tela; vazio aparece como "vazio"
export function tabela(colunas, linhas, { legenda, marcar } = {}) {
  const cel = v => v == null || v === '' ? h('td', { class: 'nulo' }, L('vazio', 'empty')) : h('td', {}, String(v));
  return rolo(h('div', { class: 'tabela-rolagem', tabindex: '0', role: 'region', 'aria-label': legenda || L('Tabela', 'Table') },
    h('table', { class: 'tabela' },
      legenda ? h('caption', { class: 'so-leitor' }, legenda) : null,
      h('thead', {}, h('tr', {}, colunas.map(c => h('th', { scope: 'col' }, c)))),
      h('tbody', {}, linhas.map((l, i) => h('tr', { class: marcar?.(i) ? 'marcada' : null }, l.map(cel)))))));
}
export const tabelaDe = (regs, opts) => {
  const cols = []; regs.forEach(r => Object.keys(r).forEach(c => { if (!cols.includes(c)) cols.push(c); }));
  return tabela(cols, regs.map(r => cols.map(c => r[c])), opts);
};
