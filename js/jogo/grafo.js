// Beaver.flow: desenho de dependências (DAG). As tarefas viram nós em camadas (pela distância até a nascente)
// e as setas são desenhadas por cima depois que o navegador posiciona os nós.
import { h } from './ui.js';

export function camadas(tarefas) {
  const prof = {};
  const p = id => prof[id] ?? (prof[id] = Math.max(-1, ...(tarefas.find(t => t.id === id)?.deps || []).map(p)) + 1);
  tarefas.forEach(t => p(t.id));
  // fontes sem dependência ficam logo antes de quem as usa (setas mais curtas)
  tarefas.filter(t => !(t.deps || []).length).forEach(t => {
    const filhos = tarefas.filter(x => (x.deps || []).includes(t.id)).map(x => prof[x.id]);
    if (filhos.length) prof[t.id] = Math.max(0, Math.min(...filhos) - 1);
  });
  const porCamada = [];
  tarefas.forEach(t => (porCamada[prof[t.id]] ||= []).push(t.id));
  return { prof, porCamada };
}

const NS = 'http://www.w3.org/2000/svg';
// nos: Map id -> elemento (já no DOM, dentro de "caixa")
export function desenharSetas(caixa, tarefas, nos) {
  caixa.querySelector(':scope > svg.setas')?.remove();
  const svg = document.createElementNS(NS, 'svg');
  svg.setAttribute('class', 'setas'); svg.setAttribute('aria-hidden', 'true');
  const W = caixa.clientWidth, H = caixa.clientHeight;
  svg.setAttribute('width', W); svg.setAttribute('height', H); svg.setAttribute('viewBox', `0 0 ${W} ${H}`);
  const cb = caixa.getBoundingClientRect();
  const r = el => { const b = el.getBoundingClientRect(); return { x: b.left - cb.left, y: b.top - cb.top, w: b.width, h: b.height }; };
  const vertical = caixa.classList.contains('vertical');
  const defs = document.createElementNS(NS, 'defs');
  defs.innerHTML = '<marker id="ponta" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="4.6" markerHeight="4.6" orient="auto-start-reverse"><path d="M1,.8 Q6,3.2 9.6,5 Q6,6.8 1,9.2 Q3,5 1,.8z" class="ponta"/></marker>';
  svg.append(defs);
  for (const t of tarefas) for (const d of t.deps || []) {
    const a = nos.get(d), b = nos.get(t.id);
    if (!a || !b) continue;
    const A = r(a), B = r(b);
    let x1, y1, x2, y2, dpath;
    if (vertical) { x1 = A.x + A.w / 2; y1 = A.y + A.h; x2 = B.x + B.w / 2; y2 = B.y - 3; const m = (y1 + y2) / 2; dpath = `M${x1},${y1} C${x1},${m} ${x2},${m} ${x2},${y2}`; }
    else { x1 = A.x + A.w; y1 = A.y + A.h / 2; x2 = B.x - 3; y2 = B.y + B.h / 2; const m = (x1 + x2) / 2; dpath = `M${x1},${y1} C${m},${y1} ${m},${y2} ${x2},${y2}`; }
    const p = document.createElementNS(NS, 'path');
    p.setAttribute('d', dpath); p.setAttribute('class', `seta seta-${d}-${t.id}`); p.setAttribute('marker-end', 'url(#ponta)');
    p.dataset.de = d; p.dataset.para = t.id;
    svg.append(p);
  }
  caixa.prepend(svg);
}

// Monta a grade de nós. fazerNo(t) devolve o elemento do nó. Re-desenha as setas quando o tamanho muda.
export function grafo(tarefas, fazerNo, classe = '') {
  const { prof, porCamada } = camadas(tarefas);
  const nos = new Map();
  const caixa = h('div', { class: `grafo ${classe}` });
  caixa.style.setProperty('--colunas', String(porCamada.length));
  caixa.style.setProperty('--linhas', String(Math.max(...porCamada.map(c => c.length))));
  tarefas.forEach(t => {
    const el = fazerNo(t);
    el.classList.add('no-grafo');
    el.style.setProperty('--c', String(prof[t.id] + 1));
    el.style.setProperty('--l', String(porCamada[prof[t.id]].indexOf(t.id) + 1));
    nos.set(t.id, el);
    caixa.append(el);
  });
  const redesenhar = () => {
    if (!caixa.isConnected) return;
    caixa.classList.toggle('vertical', caixa.parentElement && caixa.parentElement.clientWidth < 620);
    desenharSetas(caixa, tarefas, nos);
  };
  const ro = new ResizeObserver(() => requestAnimationFrame(redesenhar));
  queueMicrotask(() => ro.observe(caixa));
  caixa.redesenhar = redesenhar;
  return { caixa, nos };
}
