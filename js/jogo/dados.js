// Beaver.flow: o simulador de fluxos. Regras puras (sem tela), testadas no Node em testes/dados.test.mjs.
// Uma tabela é uma lista de registros { coluna: valor }. Um fluxo é uma lista de peças que a água (os dados)
// atravessa em ordem. Cada peça devolve a nova tabela e, quando barra registros, manda-os para "rejeitados".

const copia = linhas => linhas.map(r => ({ ...r }));
const vazio = v => v == null || v === '';
const chaveDe = (r, chave) => [].concat(chave).map(c => JSON.stringify(r[c] ?? null)).join('|');

// dd/mm/aaaa -> aaaa-mm-dd; o que já está em aaaa-mm-dd fica como está
export function dataPadrao(v) {
  if (typeof v !== 'string') return v;
  const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : v;
}

const OPS = {
  // traz outra fonte para o fim do canal (as colunas que faltarem ficam vazias)
  unir: (linhas, p, f) => ({ linhas: [...linhas, ...copia(f[p.fonte] || [])] }),
  // mantém só as colunas pedidas
  selecionar: (linhas, p) => ({ linhas: linhas.map(r => Object.fromEntries(p.colunas.map(c => [c, r[c] ?? null]))) }),
  padronizar_data: (linhas, p) => ({ linhas: linhas.map(r => ({ ...r, [p.campo]: dataPadrao(r[p.campo]) })) }),
  // junta as colunas da outra fonte pelo campo-chave. inner: só quem tem par; left: todos, mesmo sem par
  juntar: (linhas, p, f) => {
    const outra = new Map((f[p.fonte] || []).map(r => [chaveDe(r, p.chave), r]));
    const saida = [], rej = [];
    for (const r of linhas) {
      const par = outra.get(chaveDe(r, p.chave));
      if (par) saida.push({ ...par, ...r });
      else if (p.tipo === 'left') saida.push({ ...r });
      else rej.push(r);
    }
    return { linhas: saida, rejeitados: rej };
  },
  // tira (para os rejeitados) quem está sem valor no campo
  filtrar_vazios: (linhas, p) => ({ linhas: linhas.filter(r => !vazio(r[p.campo])), rejeitados: linhas.filter(r => vazio(r[p.campo])) }),
  // fica com o primeiro registro de cada chave; as repetições saem (não são rejeitos de qualidade, são cópias)
  deduplicar: (linhas, p) => {
    const vistos = new Set(), saida = [], copias = [];
    for (const r of linhas) { const k = chaveDe(r, p.chave); (vistos.has(k) ? copias : saida).push(r); vistos.add(k); }
    return { linhas: saida, copias };
  },
  // para cada chave, fica a versão mais nova (maior valor em "por")
  manter_recente: (linhas, p) => {
    const melhor = new Map();
    for (const r of linhas) {
      const k = chaveDe(r, p.chave), a = melhor.get(k);
      if (!a || String(r[p.por]) > String(a[p.por])) melhor.set(k, r);
    }
    const ficam = new Set(melhor.values());
    return { linhas: linhas.filter(r => ficam.has(r)), copias: linhas.filter(r => !ficam.has(r)) };
  },
  // regra de qualidade: quem não passa vai para os rejeitados
  validar: (linhas, p) => {
    const passa = r => p.regra === 'positivo' ? typeof r[p.campo] === 'number' && r[p.campo] > 0
      : p.regra === 'obrigatorio' ? !vazio(r[p.campo])
      : p.regra === 'em' ? p.valores.includes(r[p.campo]) : true;
    return { linhas: linhas.filter(passa), rejeitados: linhas.filter(r => !passa(r)) };
  },
  filtrar: (linhas, p) => ({ linhas: linhas.filter(r => r[p.campo] === p.valor) }),
  // resume: uma linha por grupo, com soma ou contagem
  agregar: (linhas, p) => {
    const grupos = new Map();
    for (const r of linhas) {
      const k = chaveDe(r, p.por);
      if (!grupos.has(k)) grupos.set(k, { base: Object.fromEntries([].concat(p.por).map(c => [c, r[c] ?? null])), v: 0 });
      const g = grupos.get(k);
      g.v += p.func === 'contagem' ? 1 : Number(r[p.campo]) || 0;
    }
    return { linhas: [...grupos.values()].map(g => ({ ...g.base, [p.nome]: Math.round(g.v * 100) / 100 })) };
  },
};
export const OPERACOES = Object.keys(OPS);

// Roda o fluxo. inicio = nome da fonte que entra no canal; pecas = [{ op, ...params }]
export function executar(fontes, inicio, pecas) {
  let linhas = copia(fontes[inicio] || []);
  const rejeitados = [], copias = [], passos = [];
  for (const p of pecas) {
    const f = OPS[p.op];
    if (!f) throw new Error(`peça desconhecida: ${p.op}`);
    const entrou = linhas.length;
    const r = f(linhas, p, fontes);
    linhas = r.linhas;
    rejeitados.push(...(r.rejeitados || []));
    copias.push(...(r.copias || []));
    passos.push({ op: p.op, entrou, saiu: linhas.length, rejeitou: (r.rejeitados || []).length, copias: (r.copias || []).length });
  }
  return { linhas, rejeitados, copias, passos };
}

export const colunasDe = linhas => {
  const cols = [];
  for (const r of linhas) for (const c of Object.keys(r)) if (!cols.includes(c)) cols.push(c);
  return cols;
};

const norm = v => v == null ? null : typeof v === 'number' ? Math.round(v * 100) / 100 : v;
const assinatura = (r, cols) => JSON.stringify(cols.map(c => norm(r[c])));

// Compara a saída de quem joga com a saída esperada (como multiconjunto, sem importar a ordem das linhas).
// Devolve { ok } ou { ok: false, motivo, tem, quer, falta, sobra }.
export function comparar(tem, quer) {
  const colsQ = colunasDe(quer), colsT = colunasDe(tem);
  const faltaCol = colsQ.filter(c => !colsT.includes(c)), sobraCol = colsT.filter(c => !colsQ.includes(c));
  if (quer.length && (faltaCol.length || sobraCol.length)) return { ok: false, motivo: 'colunas', faltaCol, sobraCol };
  const conta = new Map();
  quer.forEach(r => { const k = assinatura(r, colsQ); conta.set(k, (conta.get(k) || 0) + 1); });
  let sobra = 0;
  for (const r of tem) {
    const k = assinatura(r, colsQ), n = conta.get(k);
    if (n) conta.set(k, n - 1); else sobra++;
  }
  const falta = [...conta.values()].reduce((s, n) => s + n, 0);
  if (!sobra && !falta) return { ok: true };
  const motivo = tem.length > quer.length ? 'sobra' : tem.length < quer.length ? 'falta' : 'valores';
  return { ok: false, motivo, tem: tem.length, quer: quer.length, falta, sobra };
}

// Ordem válida para um DAG: cada tarefa só depois de todas as dependências.
// Devolve { ok } ou { ok: false, tarefa, dependencia } com o primeiro problema.
export function ordemValida(ordem, tarefas) {
  const pos = new Map(ordem.map((id, i) => [id, i]));
  for (const id of ordem) {
    const t = tarefas.find(x => x.id === id);
    for (const d of t?.deps || []) if (!pos.has(d) || pos.get(d) > pos.get(id)) return { ok: false, tarefa: id, dependencia: d };
  }
  return { ok: ordem.length === tarefas.length };
}

// Tudo o que depende (direta ou indiretamente) de uma tarefa, incluindo ela: é o que precisa rodar de novo.
export function aJusante(id, tarefas) {
  const fora = new Set([id]);
  let mudou = true;
  while (mudou) {
    mudou = false;
    for (const t of tarefas) if (!fora.has(t.id) && (t.deps || []).some(d => fora.has(d))) { fora.add(t.id); mudou = true; }
  }
  return [...fora];
}

// Equilíbrio das partições: razão entre a estação mais cheia e a média.
export const desequilibrio = cargas => {
  const media = cargas.reduce((s, n) => s + n, 0) / cargas.length;
  return media ? Math.max(...cargas) / media : 1;
};
