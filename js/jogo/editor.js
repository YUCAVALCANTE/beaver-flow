// Beaver.flow: o exercício de código do nível avançado. A pessoa escreve num campo de texto comum (funciona com teclado,
// leitor de tela e celular), experimenta quantas vezes quiser e, ao conferir, cada prova abre ou não a sua comporta.
// Quem executa é oficina.js, num SQLite dentro de um Web Worker (banco.js). O texto escrito fica só no aparelho.
import { tx, L, num, getLang } from './i18n.js';
import { h, limpar, tabela, icone, rolo } from './ui.js';
import { glossario } from './glossario.js';
import * as E from './estado.js';
import { PASSOS } from './passos.js';
import { avaliar, experimentar } from './oficina.js';
import { lerDag } from './orquestra.js';
import { abrir } from './banco.js';
import { grafo } from './grafo.js';
import { som } from './som.js';

const MAX = 14; // linhas mostradas numa tabela de resultado
const LING = { dag: 'Python', dbt: 'SQL + Jinja' };
const nomeArq = (p, a) => p.modo === 'dbt' ? `${a.nome}.sql` : a.nome;
const codigo = (txt, rotulo) => rolo(h('pre', { class: 'codigo', tabindex: '0', role: 'region', 'aria-label': rotulo }, h('code', { lang: 'en', translate: 'no' }, txt)));
export { codigo };

// No enunciado, nomes de tabela, coluna e arquivo saem com letra de código: o que está entre crases, o que tem "_" ou ":ds",
// os textos entre aspas simples e a lista depois de "Colunas:"
export const comNomes = txt => txt.replace(/(Colunas|Columns): ([^.]+)/, (_, r, lista) => `${r}: ${lista.replace(/\([^)]*\)|[a-z]\w*/g, x => x[0] === '(' || x === 'e' || x === 'and' ? x : `\`${x}\``)}`)
  .split(/(`[^`]+`|\bsource\([^)]*\)|'[^' ]+(?: [^' ]+)?'|:ds\b|\b[a-z]\w*_\w+(?:\.sql)?\b|\b[a-z]+\.sql\b)/).filter(Boolean)
  .map((x, i) => /^(`|source\(|'|:ds|[a-z]\w*_|[a-z]+\.sql$)/.test(x) && !/^[a-z]\w*\s/.test(x) ? h('code', { translate: 'no' }, x.replace(/`/g, '')) : x);

const resultado = (r, legenda, destaque) => {
  if (!r || !r.columns) return h('p', { class: 'sem-linhas' }, L('Nenhuma linha.', 'No rows.'));
  const corte = r.values.slice(0, MAX), marcadas = new Set(destaque || []);
  return h('div', {}, r.values.length ? tabela(r.columns, corte, { legenda, marcar: i => marcadas.has(i) }) : h('p', { class: 'sem-linhas' }, L(`Nenhuma linha. Colunas: ${r.columns.join(', ')}.`, `No rows. Columns: ${r.columns.join(', ')}.`)),
    r.values.length > MAX ? h('p', { class: 'small' }, L(`Mostrando ${MAX} de ${num(r.values.length)} linhas.`, `Showing ${MAX} of ${num(r.values.length)} rows.`)) : null);
};

// O que uma prova que não passou tem a dizer, antes da explicação própria dela
function motivo(p, v) {
  const lista = l => l.join(', ');
  if (v.motivo === 'sem_resultado') return L('O último comando precisa ser um SELECT que devolva a resposta.', 'The last command must be a SELECT that returns the answer.');
  if (v.motivo === 'colunas') return [v.falta?.length ? L(`Falta a coluna ${lista(v.falta)}.`, `Column ${lista(v.falta)} is missing.`) : '', v.sobra?.length ? L(`Sobra a coluna ${lista(v.sobra)}.`, `Column ${lista(v.sobra)} is extra.`) : '',
    !v.falta?.length && !v.sobra?.length ? L('Há uma coluna repetida.', 'There is a repeated column.') : ''].filter(Boolean).join(' ');
  if (v.motivo === 'alarme_falso') return v.n === 1 ? L('Seu teste devolveu 1 linha, e aqui não há defeito.', 'Your test returned 1 row, and there is no defect here.') : L(`Seu teste devolveu ${num(v.n)} linhas, e aqui não há defeito.`, `Your test returned ${num(v.n)} rows, and there is no defect here.`);
  if (v.motivo === 'defeito_passou') return L('Há um defeito plantado, e seu teste não devolveu nenhuma linha.', 'There is a planted defect, and your test returned no rows.');
  if (v.queda) return L(`Com a queda depois do comando ${v.queda}, o resultado ficou diferente do combinado.`, `With the crash after command ${v.queda}, the result differs from what was agreed.`);
  return '';
}

PASSOS.sql = (p, ctx) => {
  const guardado = E.rascunho(ctx.chave), id0 = `ed-${ctx.chave.replace(/\W/g, '')}`;
  const inicial = a => tx(a.inicial) || '';
  const areas = new Map(), paineis = [], abas = [];
  let ocupado = false;
  const guardar = () => E.guardarRascunho(ctx.chave, codigos());
  const codigos = () => Object.fromEntries([...areas].map(([n, a]) => [n, a.value]));

  p.arquivos.forEach((a, k) => {
    const id = `${id0}-${k}`;
    const area = h('textarea', { id, class: 'editor', spellcheck: 'false', autocapitalize: 'off', autocomplete: 'off', autocorrect: 'off', wrap: 'off', translate: 'no', 'aria-describedby': `${id0}-ajuda`,
      oninput: () => { ajustarAltura(area); guardar(); ctx.mudou(); },
      onkeydown: e => {
        if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); ctx.enviar(); return; }
        if (e.key !== 'Enter' || e.isComposing || e.shiftKey) return;
        const i = area.selectionStart, linha = area.value.slice(area.value.lastIndexOf('\n', i - 1) + 1, i), recuo = linha.match(/^ */)[0] + (/[:([{]$/.test(linha.trimEnd()) && p.modo === 'dag' ? '    ' : '');
        if (!recuo) return;
        e.preventDefault(); area.setRangeText(`\n${recuo}`, i, area.selectionEnd, 'end'); area.dispatchEvent(new Event('input'));
      } });
    area.value = guardado[a.nome] ?? inicial(a);
    areas.set(a.nome, area);
    paineis.push(h('div', { class: 'editor-folha', id: `${id}-p`, hidden: k > 0, ...(p.arquivos.length > 1 ? { role: 'tabpanel', 'aria-labelledby': `${id}-t` } : {}) },
      h('label', { class: 'editor-nome', for: id }, h('span', { class: 'so-leitor' }, L('Seu código em ', 'Your code in ')), nomeArq(p, a), h('small', {}, LING[p.modo] || 'SQL')), rolo(area)));
    if (p.arquivos.length > 1) abas.push(h('button', { type: 'button', role: 'tab', id: `${id}-t`, 'aria-controls': `${id}-p`, 'aria-selected': String(!k), tabindex: k ? '-1' : '0', class: 'aba', onclick: () => mostrar(k),
      onkeydown: e => { const d = { ArrowRight: 1, ArrowLeft: -1 }[e.key]; if (d) { e.preventDefault(); const j = (k + d + abas.length) % abas.length; mostrar(j); abas[j].focus(); } } }, nomeArq(p, a)));
  });
  function ajustarAltura(area) { area.rows = Math.min(22, Math.max(7, area.value.split('\n').length + 1)); area.dispatchEvent(new Event('scroll')); }
  areas.forEach(ajustarAltura);
  function mostrar(k) { paineis.forEach((x, i) => { x.hidden = i !== k; }); abas.forEach((x, i) => { x.setAttribute('aria-selected', String(i === k)); x.tabIndex = i === k ? 0 : -1; }); }

  // as tabelas do primeiro caso, lidas do próprio banco
  const caixaTab = h('div', { class: 'ver-tabelas' });
  let tabelasProntas = false;
  const dados = h('details', { class: 'fontes', ontoggle: async () => {
    if (!dados.open || tabelasProntas || ocupado) return;
    tabelasProntas = true; caixaTab.append(h('p', { class: 'small' }, L('Lendo o banco…', 'Reading the database…')));
    try { await comBanco(async () => {
      const db = await abrir(); await db.exec(p.esquema);
      const nomes = (await db.exec("SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY rowid"))[0]?.values.map(v => v[0]) || [], blocos = [];
      for (const n of nomes) {
        const cols = (await db.exec(`SELECT name, type, pk FROM pragma_table_info('${n}')`))[0].values, linhas = (await db.exec(`SELECT * FROM ${n} LIMIT 8`))[0]?.values || [], total = (await db.exec(`SELECT COUNT(*) FROM ${n}`))[0].values[0][0];
        const chave = cols.filter(c => c[2]).sort((a, b) => a[2] - b[2]).map(c => c[0]);
        blocos.push(h('div', { class: 'fonte-bloco' }, h('p', { class: 'fonte-nome' }, icone('tabela'), h('b', {}, n), ` · ${total === 1 ? L('1 linha', '1 row') : L(`${num(total)} linhas`, `${num(total)} rows`)}${chave.length ? L(` · chave: ${chave.join(', ')}`, ` · key: ${chave.join(', ')}`) : ''}`),
          linhas.length ? tabela(cols.map(c => c[0]), linhas, { legenda: n }) : h('p', { class: 'small' }, L(`Vazia. Colunas: ${cols.map(c => c[0]).join(', ')}.`, `Empty. Columns: ${cols.map(c => c[0]).join(', ')}.`)),
          getLang() === 'en' ? h('p', { class: 'small glossario' }, glossario([n, ...cols.map(c => c[0])])) : null));
      }
      limpar(caixaTab).append(...blocos);
    }); } catch { tabelasProntas = false; limpar(caixaTab).append(h('p', { class: 'small' }, L('Não deu para abrir o banco. Feche e abra de novo.', 'Could not open the database. Close and open it again.'))); }
  } }, h('summary', {}, L('Ver as tabelas', 'See the tables')), caixaTab);
  const prontos = p.prontos ? h('details', { class: 'fontes' }, h('summary', {}, L('Ver os modelos prontos', 'See the ready-made models')), Object.entries(p.prontos).map(([n, s]) => h('div', { class: 'fonte-bloco' }, h('p', { class: 'fonte-nome' }, h('b', {}, `${n}.sql`)), codigo(s, n)))) : null;

  // um banco por vez: a pessoa pode apertar tudo ao mesmo tempo, a oficina não
  async function comBanco(fn) { ocupado = true; pintarBotoes(); try { return await fn(); } finally { ocupado = false; pintarBotoes(); } }
  const saida = h('div', { class: 'oficina-saida' });
  const bExp = h('button', { type: 'button', class: 'btn alt mini', onclick: async () => {
    if (ocupado) return;
    limpar(saida).append(h('p', { class: 'small' }, L('Rodando…', 'Running…')));
    const r = await comBanco(() => experimentar(abrir, p, codigos()));
    if (!saida.isConnected) return;
    som(r.ok ? 'correr' : 'erro');
    limpar(saida).append(h('p', { class: 'rotulo-lab' }, L('Experiência', 'Try-out'), ` · ${tx(p.provas[0].nome)}`),
      r.ok ? h('div', {}, p.modo === 'dag' ? desenharDag(codigos()[p.arquivos[0].nome], r.diario) : null, resultado(r.resultado, L('O que ficou no banco', 'What was left in the database'))) : h('p', { class: 'oficina-erro' }, tx(r.erro)));
  } }, L('Experimentar', 'Try it'));
  let certeza = null;
  const bIni = h('button', { type: 'button', class: 'btn alt mini', onclick: () => {
    if (!certeza) { bIni.textContent = L('Apagar o que escrevi?', 'Delete what I wrote?'); certeza = setTimeout(() => { certeza = null; bIni.textContent = L('Recomeçar', 'Start over'); }, 4000); return; }
    clearTimeout(certeza); certeza = null; bIni.textContent = L('Recomeçar', 'Start over');
    p.arquivos.forEach(a => { const x = areas.get(a.nome); x.value = inicial(a); ajustarAltura(x); });
    E.guardarRascunho(ctx.chave, null); limpar(saida); ctx.mudou();
  } }, L('Recomeçar', 'Start over'));
  function pintarBotoes() { bExp.disabled = ocupado; bIni.disabled = ocupado; ctx.mudou(); }

  const el = h('div', { class: 'oficina' }, h('div', { class: 'oficina-ver' }, dados, prontos),
    h('div', { class: 'prancheta' }, abas.length ? h('div', { class: 'abas', role: 'tablist', 'aria-label': L('Arquivos', 'Files') }, abas) : null, paineis,
      h('div', { class: 'prancheta-pe' }, h('p', { class: 'small', id: `${id0}-ajuda` }, L('Ctrl + Enter confere. Tab sai do campo.', 'Ctrl + Enter checks. Tab leaves the field.')), bIni, bExp)), saida);

  return {
    el,
    rotuloBotao: L('Abrir as comportas', 'Open the gates'),
    pronto: () => !ocupado && [...areas.values()].some(a => a.value.trim()),
    conferir: async () => {
      if (ocupado) return { ok: null, msg: L('O banco ainda está trabalhando.', 'The database is still working.') };
      limpar(saida).append(comportas(p, []), h('p', { class: 'small' }, L('Rodando as provas…', 'Running the checks…')));
      const r = await comBanco(() => avaliar(abrir, p, codigos()));
      if (!saida.isConnected) return { ok: null, msg: '' };
      saida.scrollIntoView({ block: 'start', behavior: document.documentElement.classList.contains('sem-movimento') || matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
      const k = r.provas.findIndex(x => !x.ok), v = r.provas[k], prova = p.provas[k];
      limpar(saida).append(comportas(p, r.provas));
      if (r.ok) return { ok: true, msg: tx(p.fb) };
      if (r.erro) { return { ok: false, msg: (k >= 0 ? `${tx(prova.nome)}: ` : '') + tx(r.erro), detalhe: `prova ${k + 1} erro` }; }
      if (v.tem || v.quer) {
        const dem = v.motivo === 'linhas' ? v.demais : null, pares = h('div', { class: 'tem-quer' });
        pares.append(h('div', {}, h('p', { class: 'rotulo-lab' }, L('Seu resultado', 'Your result'), dem?.length ? L(' · em destaque, o que está sobrando', ' · highlighted, what should not be there') : ''), resultado(v.tem, L('Seu resultado', 'Your result'), dem)));
        if (v.quer) pares.append(h('div', {}, h('p', { class: 'rotulo-lab' }, L('O combinado', 'What was agreed')), resultado(v.quer, L('O combinado', 'What was agreed'))));
        saida.append(h('p', { class: 'rotulo-lab' }, `${L('Prova', 'Check')} ${k + 1} · ${tx(prova.nome)}`));
        if (p.modo === 'dag' && v.diario) { try { saida.append(desenharDag(codigos()[p.arquivos[0].nome], v.diario)); } catch { /* o erro de leitura já foi explicado */ } }
        saida.append(pares);
      }
      const m = motivo(p, v);
      return { ok: false, msg: `${tx(prova.nome)}: ${m ? m + ' ' : ''}${tx(prova.falha)}`, detalhe: `prova ${k + 1} ${v.motivo || 'queda'}` };
    },
  };
};

// As provas são comportas numa fila: aberta (passou), fechada (não passou) ou à espera (nem rodou)
function comportas(p, provas) {
  return h('ol', { class: 'comportas', 'aria-label': L('Provas', 'Checks') }, p.provas.map((x, i) => {
    const v = provas[i], est = !v ? 'espera' : v.ok ? 'aberta' : 'fechada';
    return h('li', { class: `comporta ${est}` }, h('span', { class: 'comporta-vao', 'aria-hidden': 'true' }, h('i', { class: 'comporta-agua' }), h('i', { class: 'comporta-porta' })),
      h('span', { class: 'comporta-nome' }, tx(x.nome), h('span', { class: 'so-leitor' }, { espera: L(': ainda não rodou', ': not run yet'), aberta: L(': passou', ': passed'), fechada: L(': não passou', ': failed') }[est])));
  }));
}

// O DAG que a pessoa escreveu, desenhado, com o que aconteceu com cada tarefa na última rodada
function desenharDag(txt, diario = []) {
  const dag = lerDag(txt), dia = diario.at(-1)?.ds, est = Object.fromEntries(diario.filter(d => d.ds === dia).map(d => [d.tarefa, d]));
  const nome = { ok: L('terminou', 'finished'), falhou: L('falhou', 'failed'), parada: L('não rodou', 'did not run') };
  const { caixa } = grafo(dag.tarefas, t => h('div', { class: `no-tarefa dag-${est[t.id]?.estado || 'nada'}` }, h('b', {}, t.id), h('small', {}, est[t.id] ? nome[est[t.id].estado] + (est[t.id].tentativas > 1 ? L(` em ${est[t.id].tentativas} tentativas`, ` in ${est[t.id].tentativas} tries`) : '') : '')));
  return h('div', { class: 'dag-lido' }, h('p', { class: 'rotulo-lab' }, `${dag.id}${dia ? ` · ${dia}` : ''}`), caixa);
}
