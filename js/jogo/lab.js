// Beaver.flow: os laboratórios. O canal de peças (fluxo), a ordem das tarefas (dag), o que fica a jusante (jusante),
// a linhagem (linhagem) e as partições (particao). Tudo roda no simulador puro de dados.js.
import { tx, L, num } from './i18n.js';
import { h, tabelaDe, icone, anunciar } from './ui.js';
import { executar, comparar, colunasDe, ordemValida, aJusante } from './dados.js';
import { embaralhar, grupoRadio, PASSOS } from './passos.js';
import { ordemNaTela } from './ordem.js';
import { grafo } from './grafo.js';
import { som } from './som.js';
import { reagir } from './mascote.js';

const ICO_OP = { unir: 'fonte', selecionar: 'tabela', padronizar_data: 'relogio', juntar: 'juntar', filtrar_vazios: 'filtro', deduplicar: 'copia',
  manter_recente: 'relogio', validar: 'contrato', filtrar: 'filtro', agregar: 'soma' };
// o nome que a pessoa lê na peça (em "somar", o campo nome é o da coluna criada; o texto da peça vem em rotulo)
const nomePeca = pc => tx(pc.rotulo || pc.nome);
const linhasTxt = n => n === 1 ? L('1 linha', '1 row') : L(`${num(n)} linhas`, `${num(n)} rows`);

// ---------- o canal de peças ----------
PASSOS.fluxo = (p, ctx) => {
  const canal = [];          // índices de p.pecas, na ordem do canal
  let rodou = null, prev = null;
  const bancada = h('div', { class: 'bancada', role: 'group', 'aria-label': L('Peças disponíveis', 'Available pieces') });
  const trilho = h('ol', { class: 'canal-trilho', 'aria-label': L('Peças no canal, na ordem em que a água passa', 'Pieces in the channel, in the order water flows') });
  const saida = h('div', { class: 'canal-saida', 'aria-live': 'polite' });
  const fonteNomes = Object.keys(p.fontes);

  const pintarBancada = () => bancada.replaceChildren(...p.pecas.map((pc, k) => {
    const usada = canal.includes(k);
    return h('button', { type: 'button', class: `peca${usada ? ' usada' : ''}`, disabled: usada, onclick: () => { canal.push(k); som('encaixe'); mudou(); pintar(); trilho.querySelector('.no-canal:last-child .peca-tirar')?.focus(); } },
      icone(ICO_OP[pc.op] || 'fluxo', 'peca-ico'), h('span', {}, nomePeca(pc)), h('span', { class: 'so-leitor' }, usada ? L(' (já no canal)', ' (already in the channel)') : L(': colocar no canal', ': place in the channel')));
  }));
  const pintarTrilho = () => {
    const passos = rodou?.passos || [];
    trilho.replaceChildren(...[
      h('li', { class: 'canal-ponta fonte' }, icone('fonte'), h('span', {}, h('b', {}, p.inicio), h('small', {}, linhasTxt(p.fontes[p.inicio].length)))),
      ...canal.map((k, pos) => {
        const pc = p.pecas[k], ps = passos[pos];
        return h('li', { class: `no-canal${ps ? ' passou' : ''}` },
          h('span', { class: 'estacao-placa' }, icone(ICO_OP[pc.op] || 'fluxo', 'peca-ico'), h('span', { class: 'estacao-nome' }, nomePeca(pc))),
          ps ? h('span', { class: 'estacao-conta' }, `${num(ps.entrou)} → ${num(ps.saiu)}`, ps.rejeitou ? h('em', { class: 'rej' }, ` · ${num(ps.rejeitou)} ${L('rejeitado(s)', 'rejected')}`) : null, ps.copias ? h('em', { class: 'cop' }, ` · ${num(ps.copias)} ${L('cópia(s)', 'copies')}`) : null) : null,
          h('span', { class: 'estacao-bts' },
            h('button', { type: 'button', class: 'b-mini', disabled: pos === 0, 'aria-label': L(`Mover antes: ${nomePeca(pc)}`, `Move earlier: ${nomePeca(pc)}`), onclick: () => mover(pos, -1) }, '←'),
            h('button', { type: 'button', class: 'b-mini', disabled: pos === canal.length - 1, 'aria-label': L(`Mover depois: ${nomePeca(pc)}`, `Move later: ${nomePeca(pc)}`), onclick: () => mover(pos, 1) }, '→'),
            h('button', { type: 'button', class: 'b-mini peca-tirar', 'aria-label': L(`Tirar do canal: ${nomePeca(pc)}`, `Remove from the channel: ${nomePeca(pc)}`), onclick: () => { canal.splice(pos, 1); som('tirar'); mudou(); pintar(); bancada.querySelector(`.peca:nth-child(${k + 1})`)?.focus(); } }, icone('fechar'))));
      }),
      canal.length ? null : h('li', { class: 'canal-vazio' }, L('Toque nas peças da bancada para montar o canal.', 'Tap the pieces on the workbench to build the channel.')),
      h('li', { class: 'canal-ponta reservatorio' }, icone('reservatorio'), h('span', {}, h('b', {}, L('Reservatório', 'Reservoir')), rodou ? h('small', {}, linhasTxt(rodou.linhas.length)) : null))].filter(Boolean));
  };
  const mover = (pos, d) => { [canal[pos], canal[pos + d]] = [canal[pos + d], canal[pos]]; som('encaixe'); mudou(); pintar(); trilho.querySelectorAll('.no-canal')[pos + d]?.querySelector(d < 0 ? 'button' : 'button:nth-child(2)')?.focus(); };
  const mudou = () => { rodou = null; saida.replaceChildren(); trilho.classList.remove('correndo'); ctx.mudou(); };
  const pintar = () => { pintarBancada(); pintarTrilho(); };

  // previsão antes de rodar
  let campoPrev = null;
  if (p.prever) {
    const id = `prv-${ctx.chave.replace(/\W/g, '')}`;
    campoPrev = h('input', { id, type: 'number', inputmode: 'numeric', class: 'campo-num', oninput: () => ctx.mudou() });
  }
  const fontes = h('details', { class: 'fontes' }, h('summary', {}, L('Ver os dados que chegam', 'See the incoming data'), ` (${fonteNomes.join(', ')})`),
    fonteNomes.map(n => h('div', { class: 'fonte-bloco' }, h('p', { class: 'fonte-nome' }, icone(n === p.inicio ? 'fonte' : 'tabela'), h('b', {}, n), ` · ${linhasTxt(p.fontes[n].length)}`), tabelaDe(p.fontes[n], { legenda: n }))));

  pintar();
  const quer = executar(p.fontes, p.inicio, p.gabarito.map(k => p.pecas[k]));
  const el = h('div', { class: 'lab-fluxo' },
    fontes,
    h('div', { class: 'canal' }, h('p', { class: 'rotulo-lab' }, L('Canal', 'Channel')), trilho),
    h('div', { class: 'bancada-caixa' }, h('p', { class: 'rotulo-lab' }, L('Bancada de peças', 'Workbench')), bancada),
    campoPrev ? h('p', { class: 'campo-linha previsao-fluxo' }, h('label', { for: campoPrev.id }, tx(p.prever.pergunta)), campoPrev) : null,
    saida);

  return {
    el,
    rotuloBotao: L('Soltar a água', 'Release the water'),
    pronto: () => canal.length > 0 && (!campoPrev || campoPrev.value.trim() !== ''),
    conferir: () => {
      const r = rodou = executar(p.fontes, p.inicio, canal.map(k => p.pecas[k]));
      som('correr');
      pintarTrilho();
      trilho.classList.remove('correndo'); void trilho.offsetWidth; trilho.classList.add('correndo');
      let previu = null;
      if (campoPrev) {
        const v = Number(campoPrev.value); previu = v === p.prever.campo;
        ctx.previsao(previu);
      }
      const caixas = h('div', { class: 'baias' },
        h('div', { class: 'baia rejeitados' }, icone('rejeito'), h('b', {}, L('Rejeitados', 'Rejects')), h('span', {}, num(r.rejeitados.length))),
        h('div', { class: 'baia copias' }, icone('copia'), h('b', {}, L('Cópias', 'Copies')), h('span', {}, num(r.copias.length))));
      saida.replaceChildren(
        h('p', { class: 'rotulo-lab' }, L('Chegou no reservatório', 'Reached the reservoir'), ` · ${linhasTxt(r.linhas.length)}`),
        r.linhas.length ? tabelaDe(r.linhas, { legenda: L('Resultado', 'Result') }) : h('p', { class: 'sem-linhas' }, L('Nenhuma linha chegou.', 'No rows arrived.')),
        caixas,
        previu == null ? null : h('p', { class: `prev-res ${previu ? 'ok' : ''}` }, previu ? L(`Sua previsão (${campoPrev.value}) bateu.`, `Your prediction (${campoPrev.value}) was right.`) : L(`Você previu ${campoPrev.value}. Vale entender a diferença: é aí que o raciocínio se ajusta.`, `You predicted ${campoPrev.value}. Worth understanding the difference: that's where reasoning adjusts.`)));
      const c = comparar(r.linhas, quer.linhas);
      // peça que resolve a conta mas fere a regra da missão (ex.: levar nome e telefone adiante)
      const proibida = canal.map(k => p.pecas[k]).find(pc => pc.proibida);
      if (c.ok && proibida) return { ok: false, msg: tx(proibida.proibida), detalhe: `proibida: ${proibida.op}` };
      const okExtras = r.rejeitados.length === quer.rejeitados.length && r.copias.length === quer.copias.length;
      if (c.ok && okExtras) return { ok: true, msg: tx(p.fb) };
      let msg, detalhe = c.motivo || 'extras';
      if (!c.ok && c.motivo === 'colunas') {
        const partes = [];
        if (c.faltaCol.length) partes.push(L(`faltam as colunas ${c.faltaCol.join(', ')}`, `columns ${c.faltaCol.join(', ')} are missing`));
        if (c.sobraCol.length) partes.push(L(`sobram as colunas ${c.sobraCol.join(', ')}`, `columns ${c.sobraCol.join(', ')} shouldn't be there`));
        msg = L('O reservatório recebeu outra forma de tabela: ', 'The reservoir received a different table shape: ') + partes.join(L(' e ', ' and ')) + '.';
      } else if (!c.ok && c.motivo === 'sobra') msg = L(`Chegaram ${num(r.linhas.length)} linhas, e o pedido espera ${num(quer.linhas.length)}. Alguma peça deixou passar linhas demais.`, `${num(r.linhas.length)} rows arrived, and the request expects ${num(quer.linhas.length)}. A piece let too many rows through.`);
      else if (!c.ok && c.motivo === 'falta') msg = L(`Chegaram ${num(r.linhas.length)} linhas, e o pedido espera ${num(quer.linhas.length)}. Alguma peça está barrando linhas que deviam passar, ou falta trazer algo.`, `${num(r.linhas.length)} rows arrived, and the request expects ${num(quer.linhas.length)}. A piece is blocking rows that should pass, or something is missing.`);
      else if (!c.ok) msg = L('A quantidade de linhas e colunas está certa, mas os valores não batem. Confira a ordem das peças e a chave usada.', 'The number of rows and columns is right, but the values don\'t match. Check the order of the pieces and the key used.');
      else msg = L('O resultado bate, mas as caixas de rejeitados e de cópias não. Confira se cada problema foi para a caixa certa.', 'The result matches, but the rejects and copies boxes don\'t. Check that each problem went to the right box.');
      return { ok: false, msg, detalhe: `${detalhe}: ${canal.map(k => p.pecas[k].op).join('>')}`.slice(0, 280) };
    },
  };
};

// ---------- a ordem das tarefas ----------
PASSOS.dag = (p, ctx) => {
  const seq = [];
  const nome = id => tx(p.tarefas.find(t => t.id === id).nome);
  const { caixa } = grafo(p.tarefas, t => h('span', { class: 'no-tarefa' }, tx(t.nome)), 'so-ver');
  const bancada = h('div', { class: 'bancada', role: 'group', 'aria-label': L('Tarefas para pôr em ordem', 'Tasks to order') });
  const fila = h('ol', { class: 'fila-orq', 'aria-label': L('Ordem do orquestrador', 'Orchestrator order') });
  const mistura = embaralhar(p.tarefas, ctx.chave).map(([t]) => t);
  const pintar = () => {
    bancada.replaceChildren(...mistura.map(t => h('button', { type: 'button', class: 'peca tarefa', disabled: seq.includes(t.id), onclick: () => { seq.push(t.id); som('encaixe'); pintar(); ctx.mudou(); bancada.querySelector('button:not(:disabled)')?.focus(); } },
      icone('agenda', 'peca-ico'), h('span', {}, tx(t.nome)))));
    fila.replaceChildren(...p.tarefas.map((_, i) => seq[i]
      ? h('li', { class: 'vaga cheia' }, h('span', { class: 'vaga-n', 'aria-hidden': 'true' }, String(i + 1)), h('span', {}, nome(seq[i])),
          h('button', { type: 'button', class: 'b-mini', 'aria-label': L(`Tirar da fila: ${nome(seq[i])}`, `Remove from the queue: ${nome(seq[i])}`), onclick: () => { seq.splice(i, 1); som('tirar'); pintar(); ctx.mudou(); } }, icone('fechar')))
      : h('li', { class: 'vaga' }, h('span', { class: 'vaga-n', 'aria-hidden': 'true' }, String(i + 1)), h('span', { class: 'vaga-vazia' }, L('vaga', 'slot')))));
  };
  pintar();
  return {
    el: h('div', { class: 'lab-dag' }, h('p', { class: 'rotulo-lab' }, L('Mapa de dependências', 'Dependency map')), caixa,
      h('div', { class: 'dag-montar' }, h('div', {}, h('p', { class: 'rotulo-lab' }, L('Tarefas', 'Tasks')), bancada), h('div', {}, h('p', { class: 'rotulo-lab' }, L('Ordem do orquestrador', 'Orchestrator order')), fila))),
    pronto: () => seq.length === p.tarefas.length,
    conferir: () => {
      const r = ordemValida(seq, p.tarefas);
      fila.querySelectorAll('.vaga').forEach(v => v.classList.remove('errada'));
      if (r.ok) return { ok: true, msg: tx(p.fb) };
      fila.querySelectorAll('.vaga')[seq.indexOf(r.tarefa)]?.classList.add('errada');
      return { ok: false, msg: L(`“${nome(r.tarefa)}” está antes de “${nome(r.dependencia)}”, mas depende dela.`, `“${nome(r.tarefa)}” comes before “${nome(r.dependencia)}”, but depends on it.`), detalhe: `${r.tarefa}<${r.dependencia}` };
    },
  };
};

// Nós que viram botões de marcar (jusante, e a 2ª fase da linhagem)
function marcadorDeNos(nos, sel, ctx, bloqueado = () => false) {
  for (const [id, el] of nos) {
    el.setAttribute('aria-pressed', String(sel.has(id)));
    el.addEventListener('click', () => {
      if (bloqueado(id)) return;
      sel.has(id) ? sel.delete(id) : sel.add(id);
      el.setAttribute('aria-pressed', String(sel.has(id)));
      som('clique'); ctx.mudou();
    });
  }
}
function conferirConjunto(sel, certo, nome, fb) {
  const certos = new Set(certo);
  const faltou = certo.filter(x => !sel.has(x)), demais = [...sel].filter(x => !certos.has(x));
  if (!faltou.length && !demais.length) return { ok: true, msg: fb };
  if (demais.length) return { ok: false, msg: L(`“${nome(demais[0])}” não depende do que falhou: ela não precisa rodar de novo.`, `“${nome(demais[0])}” doesn't depend on what failed: it doesn't need to rerun.`), detalhe: `demais ${demais.join(',')}` };
  return { ok: false, msg: L(`Ainda falta marcar ${faltou.length === 1 ? 'uma tarefa' : `${faltou.length} tarefas`}. Siga as setas a partir do que falhou.`, `${faltou.length === 1 ? 'One task is' : `${faltou.length} tasks are`} still unmarked. Follow the arrows from what failed.`), detalhe: `faltou ${faltou.join(',')}` };
}

PASSOS.jusante = (p, ctx) => {
  const sel = new Set();
  const nome = id => tx(p.tarefas.find(t => t.id === id).nome);
  const { caixa, nos } = grafo(p.tarefas, t => h('button', { type: 'button', class: `no-tarefa marcavel${t.id === p.falhou ? ' falhou' : ''}` },
    t.id === p.falhou ? h('span', { class: 'selo-falha' }, L('falhou', 'failed')) : null, h('span', {}, tx(t.nome))));
  marcadorDeNos(nos, sel, ctx);
  return {
    el: h('div', { class: 'lab-dag' }, h('p', { class: 'rotulo-lab' }, L('Toque nas tarefas que precisam rodar de novo', 'Tap the tasks that need to run again')), caixa),
    pronto: () => sel.size > 0,
    conferir: () => conferirConjunto(sel, aJusante(p.falhou, p.tarefas), nome, tx(p.fb)),
  };
};

// ---------- linhagem: achar a primeira etapa que mudou, depois marcar o que reprocessar ----------
PASSOS.linhagem = (p, ctx) => {
  let fase = 1, culpado = null;
  const sel = new Set();
  const nome = id => tx(p.nos.find(t => t.id === id).nome);
  const variacao = n => { const d = n.hoje - n.ontem, pct = n.ontem ? Math.round(100 * d / n.ontem) : 0; return { d, pct }; };
  const pior = n => n.medida && Math.abs(variacao(n.medida).pct) > Math.abs(variacao(n).pct) ? variacao(n.medida) : variacao(n);
  const contagem = (rot, n) => h('span', { class: 'lin-nums' }, rot ? h('span', { class: 'lin-med' }, `${tx(rot)}:`) : null, h('small', {}, L(' ontem', ' yesterday')), ` ${num(n.ontem)}`, h('small', {}, L(' hoje', ' today')), ` ${num(n.hoje)}`);
  const { caixa, nos } = grafo(p.nos, t => {
    const { d, pct } = pior(t);
    return h('button', { type: 'button', class: 'no-tarefa no-linhagem marcavel' },
      h('span', { class: 'lin-nome' }, tx(t.nome)),
      contagem(t.medida ? { pt: 'Linhas', en: 'Rows' } : null, t), t.medida ? contagem(t.medida.nome, t.medida) : null,
      h('span', { class: `lin-var ${Math.abs(pct) >= 10 ? 'forte' : ''}` }, d === 0 ? '=' : `${d > 0 ? '+' : ''}${pct}%`));
  });
  const titulo = h('p', { class: 'rotulo-lab' }, tx(p.pergunta));
  for (const [id, el] of nos) {
    el.setAttribute('aria-pressed', 'false');
    el.addEventListener('click', () => {
      if (fase === 1) {
        culpado = id; som('clique');
        for (const [j, e] of nos) e.setAttribute('aria-pressed', String(j === id));
        ctx.mudou();
      } else {
        sel.has(id) ? sel.delete(id) : sel.add(id);
        el.setAttribute('aria-pressed', String(sel.has(id)));
        som('clique'); ctx.mudou();
      }
    });
  }
  const api = {
    el: h('div', { class: 'lab-dag lab-linhagem' }, titulo, caixa),
    pronto: () => fase === 1 ? culpado != null : sel.size > 0,
    conferir: () => {
      if (fase === 1) {
        if (culpado !== p.culpado) {
          const n = p.nos.find(x => x.id === culpado);
          const msg = Math.abs(pior(n).pct) < 5
            ? L(`“${nome(culpado)}” está normal hoje. Procure onde o número muda de verdade.`, `“${nome(culpado)}” looks normal today. Look for where the number really changes.`)
            : L(`“${nome(culpado)}” mudou, mas herdou isso de uma etapa anterior. Volte mais um passo no caminho.`, `“${nome(culpado)}” changed, but it inherited that from an earlier step. Go one step further back.`);
          return { ok: false, msg, detalhe: `culpado ${culpado}` };
        }
        // passa para a segunda fase sem contar como passo concluído
        fase = 2;
        for (const [j, e] of nos) { e.setAttribute('aria-pressed', 'false'); e.classList.toggle('culpado', j === p.culpado); }
        titulo.textContent = tx(p.pergunta2);
        som('ok'); reagir('feliz');
        anunciar(L(`Achou: ${nome(p.culpado)}. ${tx(p.pergunta2)}`, `Found it: ${nome(p.culpado)}. ${tx(p.pergunta2)}`));
        return { ok: null, msg: L(`Isso: é em “${nome(p.culpado)}” que o problema começa. Agora, o que precisa rodar de novo?`, `Yes: the problem starts at “${nome(p.culpado)}”. Now, what needs to run again?`) };
      }
      return conferirConjunto(sel, aJusante(p.culpado, p.nos), nome, tx(p.fb));
    },
  };
  return api;
};

// ---------- partições: escolher a divisão mais equilibrada ----------
PASSOS.particao = (p, ctx) => {
  const ordem = ordemNaTela(p.opcoes).map(k => [p.opcoes[k], k]);
  let i = -1;
  const barras = cargas => {
    const max = Math.max(...cargas, 1);
    return h('span', { class: 'silos', 'aria-hidden': 'true' }, cargas.map(c => { const s = h('span', { class: 'silo' }, h('i', {})); s.firstChild.style.height = `${Math.max(3, Math.round(100 * c / max))}%`; return s; }));
  };
  const g = grupoRadio(tx(p.pergunta), ordem.map(([o]) => [
    h('span', { class: 'cen-nome' }, tx(o.texto)), barras(o.cargas),
    h('span', { class: 'silo-nums' }, L('Estações: ', 'Stations: '), o.cargas.map(num).join(' · ')),
  ]), k => { i = k; ctx.mudou(); }, 'opcoes particoes');
  return {
    el: g, pronto: () => i >= 0,
    conferir: () => {
      const o = ordem[i][0];
      g.botoes.forEach((b, k) => b.classList.toggle('errada', k === i && !o.ok));
      if (o.ok) g.botoes[i].classList.add('certa');
      return { ok: o.ok, msg: tx(o.ok ? o.fb : o.fb), detalhe: `opcao ${ordem[i][1]}` };
    },
  };
};
export { colunasDe };
