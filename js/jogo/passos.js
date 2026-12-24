// Beaver.flow: os tipos de passo de uma missão. Cada um devolve { el, pronto(), conferir() }:
// pronto() diz se já dá para conferir; conferir() devolve { ok, msg, detalhe }.
// O laboratório de fluxo e os desenhos de dependência ficam em lab.js.
import { tx, L, num, cel } from './i18n.js';
import { h, tabela, icone, rolo } from './ui.js';
import { som } from './som.js';
import { ordemNaTela } from './ordem.js';

// Embaralha de forma estável (a mesma missão sempre na mesma ordem) e nunca deixa a ordem certa
function semente(str) { let x = 7; for (const c of str) x = (x * 31 + c.charCodeAt(0)) >>> 0; return () => ((x = (x * 1103515245 + 12345) >>> 0) / 2 ** 32); }
export function embaralhar(lista, chave) {
  const r = semente(chave);
  let out = lista.map((v, i) => [r(), v, i]).sort((a, b) => a[0] - b[0]);
  if (out.length > 1 && out.every((o, i) => o[2] === i)) out = [...out.slice(1), out[0]];
  return out.map(o => [o[1], o[2]]);
}

// Grupo de opções de escolha única, acessível (setas mudam a escolha)
export function grupoRadio(rotulo, itens, aoEscolher, classe = 'opcoes') {
  let atual = -1;
  const bts = itens.map((conteudo, i) => h('button', { type: 'button', role: 'radio', 'aria-checked': 'false', tabindex: i ? '-1' : '0', class: 'opcao',
    onclick: () => marcar(i), onkeydown: e => {
      const d = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (d) { e.preventDefault(); const j = (i + d + bts.length) % bts.length; marcar(j); bts[j].focus(); }
    } }, conteudo));
  function marcar(i) {
    atual = i; som('clique');
    bts.forEach((b, j) => { b.setAttribute('aria-checked', String(i === j)); b.tabIndex = i === j ? 0 : -1; });
    aoEscolher(i);
  }
  const el = h('div', { class: classe, role: 'radiogroup', 'aria-label': rotulo }, bts);
  el.valor = () => atual;
  el.botoes = bts;
  return el;
}

const P = {};

P.escolha = (p, ctx) => {
  const ordem = ordemNaTela(p.opcoes).map(k => [p.opcoes[k], k]);
  let i = -1;
  const g = grupoRadio(tx(p.pergunta), ordem.map(([o], k) => [h('span', { class: 'opcao-letra', 'aria-hidden': 'true' }, 'ABCD'[k]), h('span', {}, tx(o.texto))]), k => { i = k; ctx.mudou(); });
  return {
    el: g,
    pronto: () => i >= 0,
    conferir: () => {
      const o = ordem[i][0];
      g.botoes.forEach((b, k) => b.classList.toggle('errada', k === i && !o.ok));
      if (o.ok) g.botoes[i].classList.add('certa');
      return { ok: o.ok, msg: tx(o.fb), detalhe: `opcao ${ordem[i][1]}` };
    },
  };
};

P.cenario = (p, ctx) => {
  const ordem = ordemNaTela(p.opcoes).map(k => [p.opcoes[k], k]);
  let i = -1;
  const g = grupoRadio(tx(p.pergunta), ordem.map(([o]) => [
    h('span', { class: 'cen-nome' }, tx(o.texto)),
    h('dl', { class: 'cen-vals' }, p.colunas.map(c => [h('dt', {}, tx(c.nome)), h('dd', {}, tx(o.valores[c.id]))])),
  ]), k => { i = k; ctx.mudou(); }, 'opcoes cenarios');
  return {
    el: h('div', {}, g, h('p', { class: 'nota-simulado' }, L('Valores simulados, só para comparar.', 'Simulated values, for comparison only.'))),
    pronto: () => i >= 0,
    conferir: () => {
      const o = ordem[i][0];
      g.botoes.forEach((b, k) => b.classList.toggle('errada', k === i && !o.ok));
      if (o.ok) g.botoes[i].classList.add('certa');
      return { ok: o.ok, msg: tx(o.fb), detalhe: `opcao ${ordem[i][1]}` };
    },
  };
};

P.ordenar = (p, ctx) => {
  let ordem = embaralhar(p.itens, ctx.chave).map(([it, k]) => ({ it, k }));
  const lista = h('ol', { class: 'ordenar' });
  const pintar = (foco) => {
    lista.replaceChildren(...ordem.map((o, pos) => h('li', { class: 'ordenar-item' },
      h('span', { class: 'ord-num', 'aria-hidden': 'true' }, String(pos + 1)),
      h('span', { class: 'ord-txt' }, tx(o.it)),
      h('span', { class: 'ord-bts' },
        h('button', { type: 'button', class: 'b-mini', 'aria-label': L(`Subir: ${tx(o.it)}`, `Move up: ${tx(o.it)}`), disabled: pos === 0, onclick: () => mover(pos, -1) }, '↑'),
        h('button', { type: 'button', class: 'b-mini', 'aria-label': L(`Descer: ${tx(o.it)}`, `Move down: ${tx(o.it)}`), disabled: pos === ordem.length - 1, onclick: () => mover(pos, 1) }, '↓')))));
    if (foco) lista.querySelectorAll('.ordenar-item')[foco.pos]?.querySelectorAll('button')[foco.b]?.focus();
  };
  const mover = (pos, d) => {
    const n = pos + d;
    [ordem[pos], ordem[n]] = [ordem[n], ordem[pos]];
    som('encaixe'); pintar({ pos: n, b: d < 0 ? (n === 0 ? 1 : 0) : (n === ordem.length - 1 ? 0 : 1) }); ctx.mudou();
  };
  pintar();
  return {
    el: lista, pronto: () => true,
    conferir: () => {
      const errada = ordem.findIndex((o, pos) => o.k !== pos);
      lista.querySelectorAll('.ordenar-item').forEach((li, pos) => li.classList.toggle('errada', ordem[pos].k !== pos));
      if (errada < 0) return { ok: true, msg: tx(p.fb) };
      return { ok: false, msg: L(`A posição ${errada + 1} ainda não está certa. Pense no que precisa existir antes de cada etapa.`, `Position ${errada + 1} isn't right yet. Think about what must exist before each step.`), detalhe: `pos ${errada + 1}` };
    },
  };
};

P.classificar = (p, ctx) => {
  const itens = embaralhar(p.itens, ctx.chave);
  const escolhas = itens.map(() => null);
  const linhas = itens.map(([it], k) => {
    const g = grupoRadio(tx(it.texto), p.categorias.map(c => tx(c.nome)), j => { escolhas[k] = p.categorias[j].id; ctx.mudou(); }, 'cats');
    return h('li', { class: 'class-item' }, h('span', { class: 'class-pacote', 'aria-hidden': 'true' }), h('p', { class: 'class-txt' }, tx(it.texto)), g);
  });
  const el = h('ul', { class: 'classificar' }, linhas);
  return {
    el, pronto: () => escolhas.every(Boolean),
    conferir: () => {
      let erros = 0;
      itens.forEach(([it], k) => { const e = escolhas[k] !== it.cat; linhas[k].classList.toggle('errada', e); erros += e; });
      if (!erros) return { ok: true, msg: tx(p.fb) };
      return { ok: false, msg: erros === 1 ? L('Um item ainda está no lugar errado (marcado em vermelho).', 'One item is still in the wrong place (marked in red).') : L(`${erros} itens ainda estão no lugar errado (marcados em vermelho).`, `${erros} items are still in the wrong place (marked in red).`), detalhe: `${erros} erros` };
    },
  };
};

P.marcar = (p, ctx) => {
  const sel = new Set();
  const bts = p.linhas.map((l, i) => h('button', { type: 'button', class: 'marca-linha', 'aria-pressed': 'false', onclick: e => {
    sel.has(i) ? sel.delete(i) : sel.add(i);
    e.currentTarget.setAttribute('aria-pressed', String(sel.has(i)));
    e.currentTarget.closest('tr').classList.toggle('marcada', sel.has(i));
    som('clique'); ctx.mudou();
  } }, h('span', { class: 'so-leitor' }, `${L('Marcar', 'Mark')} ${cel(l[0])}`)));
  const t = rolo(h('div', { class: 'tabela-rolagem', tabindex: '0', role: 'region', 'aria-label': L('Tabela para marcar', 'Table to mark') },
    h('table', { class: 'tabela marcavel' },
      h('thead', {}, h('tr', {}, h('th', { scope: 'col' }, h('span', { class: 'so-leitor' }, L('Marcar', 'Mark'))), p.colunas.map(c => h('th', { scope: 'col' }, cel(c))))),
      h('tbody', {}, p.linhas.map((l, i) => h('tr', {}, h('td', { class: 'td-marca' }, bts[i]), l.map(v => v === '' || v == null ? h('td', { class: 'nulo' }, L('vazio', 'empty')) : h('td', {}, String(cel(v))))))))));
  return {
    el: t, pronto: () => sel.size > 0,
    conferir: () => {
      const certas = new Set(p.certas);
      const faltou = p.certas.filter(i => !sel.has(i)).length, demais = [...sel].filter(i => !certas.has(i)).length;
      if (!faltou && !demais) return { ok: true, msg: tx(p.fb) };
      const partes = [];
      if (faltou) partes.push(faltou === 1 ? L('faltou marcar 1 linha', '1 row is missing') : L(`faltou marcar ${faltou} linhas`, `${faltou} rows are missing`));
      if (demais) partes.push(demais === 1 ? L('1 linha marcada não faz parte', '1 marked row doesn\'t belong') : L(`${demais} linhas marcadas não fazem parte`, `${demais} marked rows don't belong`));
      const s = partes.join(L(' e ', ' and '));
      return { ok: false, msg: s[0].toUpperCase() + s.slice(1) + '.', detalhe: `faltou ${faltou} demais ${demais}` };
    },
  };
};

P.previsao = (p, ctx) => {
  const id = `prev-${ctx.chave.replace(/\W/g, '')}`;
  const campo = h('input', { id, type: 'number', step: p.tolerancia ? 'any' : null, inputmode: p.tolerancia ? 'decimal' : 'numeric', class: 'campo-num', oninput: () => ctx.mudou(), onkeydown: e => { if (e.key === 'Enter') ctx.enviar(); } });
  return {
    el: h('div', { class: 'previsao' },
      p.tabela ? tabela(p.tabela.colunas.map(cel), p.tabela.linhas.map(l => l.map(cel)), { legenda: L('Dados', 'Data') }) : null,
      h('p', { class: 'campo-linha' }, h('label', { for: id }, L('Sua resposta', 'Your answer')), campo)),
    pronto: () => campo.value.trim() !== '',
    conferir: () => {
      const v = Number(campo.value.replace(',', '.'));
      if (Math.abs(v - p.resposta) <= (p.tolerancia || 0) + 1e-9) return { ok: true, msg: tx(p.fb) };
      return { ok: false, msg: v > p.resposta ? L(`${num(v)} é mais do que o certo. Confira de novo.`, `${num(v)} is more than the right answer. Check again.`) : L(`${num(v)} é menos do que o certo. Confira de novo.`, `${num(v)} is less than the right answer. Check again.`), detalhe: `previu ${v}` };
    },
  };
};

// Figura de uma ideia: estações ligadas por água
export function figura(itens) {
  return h('ol', { class: 'figura-canal', 'aria-label': L('Esquema', 'Diagram') }, itens.map((f, i) => h('li', { class: 'fig-estacao' },
    h('span', { class: 'fig-boia' }, icone(f.ico)), h('span', { class: 'fig-txt' }, tx(f.t)))));
}
export const PASSOS = P;
