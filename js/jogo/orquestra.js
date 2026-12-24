// Beaver.flow: um orquestrador em miniatura. Lê um trecho de Python com um DAG do Airflow 3 e o executa de verdade:
// cada tarefa roda o seu SQL no banco da missão, com tentativas, dependências e rodadas por data.
// Só entende o que uma definição de DAG usa: DAG(...), SQLExecuteQueryOperator(...), SQLCheckOperator(...),
// datetime, timedelta, listas, chain() e as setas >> e <<. O resto dá erro com a linha.
const erro = (pt, en, linha) => { const e = new Error(pt); e.texto = linha ? { pt: `Linha ${linha}: ${pt}`, en: `Line ${linha}: ${en}` } : { pt, en }; return e; };

function fichas(txt) {
  const out = []; let i = 0, linha = 1, prof = 0, inicio = true;
  const s = String(txt).replace(/\r/g, '').replace(/\t/g, '    ') + '\n';
  while (i < s.length) {
    if (inicio && !prof) {
      let n = 0; while (s[i] === ' ') { n++; i++; }
      if (s[i] === '\n' || s[i] === '#') { while (s[i] !== '\n') i++; i++; linha++; continue; }
      if (i >= s.length) break;
      out.push({ t: 'recuo', v: n, linha }); inicio = false; continue;
    }
    const c = s[i];
    if (c === '\n') { linha++; i++; if (!prof) { out.push({ t: 'fim', linha: linha - 1 }); inicio = true; } continue; }
    if (c === ' ') { i++; continue; }
    if (c === '\\' && s[i + 1] === '\n') { i += 2; linha++; continue; }
    if (c === '#') { while (s[i] !== '\n') i++; continue; }
    if (/[fF]/.test(c) && /['"]/.test(s[i + 1])) throw erro('não use f-string no SQL de um DAG: ela é resolvida quando o arquivo é lido, não quando a tarefa roda. Use {{ ds }}.', 'do not use an f-string in a DAG\'s SQL: it is resolved when the file is read, not when the task runs. Use {{ ds }}.', linha);
    if (c === '"' || c === "'") {
      const tres = s.slice(i, i + 3) === c.repeat(3), fecha = tres ? c.repeat(3) : c, ini = i + fecha.length, l0 = linha;
      let j = ini;
      while (j < s.length && s.slice(j, j + fecha.length) !== fecha) { if (s[j] === '\\') j++; if (s[j] === '\n') { if (!tres) break; linha++; } j++; }
      if (s.slice(j, j + fecha.length) !== fecha) throw erro('há um texto com aspas que não fecham. SQL em várias linhas pede três aspas: """ ... """.', 'there is a text whose quotes never close. SQL over several lines needs triple quotes: """ ... """.', l0);
      out.push({ t: 'texto', v: s.slice(ini, j), linha: l0 }); i = j + fecha.length; continue;
    }
    const num = s.slice(i).match(/^\d+(\.\d+)?/); if (num) { out.push({ t: 'num', v: Number(num[0]), linha }); i += num[0].length; continue; }
    const nome = s.slice(i).match(/^[A-Za-zÀ-ÿ_][\wÀ-ÿ]*/); if (nome) { out.push({ t: 'nome', v: nome[0], linha }); i += nome[0].length; continue; }
    const op = s.slice(i, i + 2);
    if (op === '>>' || op === '<<') { out.push({ t: op, linha }); i += 2; continue; }
    if ('([{'.includes(c)) prof++;
    if (')]}'.includes(c)) { prof--; if (prof < 0) throw erro(`sobra um "${c}".`, `there is an extra "${c}".`, linha); }
    if ('()[]{},=.:'.includes(c)) { out.push({ t: c, linha }); i++; continue; }
    throw erro(`não entendi o símbolo "${c}".`, `I did not understand the symbol "${c}".`, linha);
  }
  if (prof > 0) throw erro('falta fechar um parêntese, colchete ou chave.', 'a bracket is never closed.');
  return out;
}

const OPERADORES = ['SQLExecuteQueryOperator', 'SQLCheckOperator'];
const dataISO = (y, m, d) => new Date(Date.UTC(y, m - 1, d)).toISOString().slice(0, 10);

export function lerDag(txt) {
  const F = fichas(txt); let k = 0;
  const nomes = new Map(), tarefas = [], arestas = []; let dag = null, dentro = false;
  const olha = () => F[k] || { t: 'acabou', linha: F.at(-1)?.linha || 1 }, pega = t => { const f = olha(); if (t && f.t !== t) throw erro(`esperava "${t}" e achei ${f.v != null ? `"${f.v}"` : f.t === 'fim' || f.t === 'acabou' ? 'o fim da linha' : `"${f.t}"`}.`, `expected "${t}" and found ${f.v != null ? `"${f.v}"` : f.t === 'fim' || f.t === 'acabou' ? 'the end of the line' : `"${f.t}"`}.`, f.linha); k++; return f; };
  const ehTarefa = x => x && x.tipo === 'tarefa';
  function liga(a, b, linha) {
    const A = [].concat(a), B = [].concat(b);
    if (![...A, ...B].every(ehTarefa)) throw erro('as setas >> e << só ligam tarefas.', 'the arrows >> and << only connect tasks.', linha);
    if (A.length > 1 && B.length > 1) throw erro('o Python não aceita lista >> lista. Ligue cada tarefa da direita, ou use chain().', 'Python does not accept list >> list. Connect each task on the right, or use chain().', linha);
    for (const x of A) for (const y of B) arestas.push([x, y]);
  }
  function seta() {
    let a = unidade();
    while (olha().t === '>>' || olha().t === '<<') { const op = pega(), b = unidade(); op.t === '>>' ? liga(a, b, op.linha) : liga(b, a, op.linha); a = b; }
    return a;
  }
  function unidade() {
    const f = pega();
    if (f.t === 'texto') { let v = f.v; while (olha().t === 'texto') v += pega().v; return v; }
    if (f.t === 'num') return f.v;
    if (f.t === '(') { const v = seta(); pega(')'); return v; }
    if (f.t === '[') { const v = []; while (olha().t !== ']') { v.push(seta()); if (olha().t === ',') pega(); else break; } pega(']'); return v; }
    if (f.t === '{') { const v = {}; while (olha().t !== '}') { const c = unidade(); pega(':'); v[c] = seta(); if (olha().t === ',') pega(); else break; } pega('}'); return v; }
    if (f.t !== 'nome') throw erro(`não esperava ${f.t === 'fim' ? 'o fim da linha' : `"${f.t}"`} aqui.`, `did not expect ${f.t === 'fim' ? 'the end of the line' : `"${f.t}"`} here.`, f.linha);
    let nome = f.v;
    while (olha().t === '.') { pega(); nome += '.' + pega('nome').v; }
    if (olha().t === '(') return chamada(nome, f.linha);
    if (nome === 'True') return true; if (nome === 'False') return false; if (nome === 'None') return null;
    if (!nomes.has(nome)) throw erro(`o nome ${nome} ainda não foi definido. Tarefa se define antes de ligar.`, `the name ${nome} has not been defined yet. Define a task before connecting it.`, f.linha);
    return nomes.get(nome);
  }
  function chamada(nome, linha) {
    pega('('); const pos = [], kw = {};
    while (olha().t !== ')') {
      if (olha().t === 'nome' && F[k + 1]?.t === '=') { const c = pega().v; pega('='); kw[c] = seta(); } else pos.push(seta());
      if (olha().t === ',') pega(); else break;
    }
    pega(')');
    if (nome === 'DAG') {
      const id = kw.dag_id ?? pos[0]; if (!id) throw erro('o DAG precisa de dag_id.', 'the DAG needs a dag_id.', linha);
      if ('schedule_interval' in kw) throw erro('schedule_interval saiu no Airflow 3. Use schedule.', 'schedule_interval was removed in Airflow 3. Use schedule.', linha);
      return { tipo: 'dag', id, inicio: kw.start_date ?? null, agenda: kw.schedule ?? null, catchup: kw.catchup ?? false, padrao: kw.default_args || {}, linha };
    }
    if (nome === 'datetime' || nome === 'pendulum.datetime' || nome === 'datetime.datetime') { if (pos.length < 3) throw erro('datetime pede ano, mês e dia.', 'datetime needs year, month and day.', linha); return dataISO(...pos); }
    if (/^(datetime|pendulum)\.(now|today|utcnow)$/.test(nome)) throw erro('hora de agora dentro do DAG muda a cada leitura do arquivo: a mesma rodada daria resultados diferentes. Use uma data fixa em start_date e {{ ds }} no SQL.', 'the current time inside a DAG changes every time the file is read: the same run would give different results. Use a fixed start_date and {{ ds }} in the SQL.', linha);
    if (nome === 'timedelta' || nome === 'datetime.timedelta') return { tipo: 'espera', minutos: (kw.minutes || 0) + (kw.hours || 0) * 60 + (kw.seconds || 0) / 60 + ((kw.days ?? pos[0]) || 0) * 1440 };
    if (nome === 'chain') { for (let i = 0; i + 1 < pos.length; i++) liga(pos[i], pos[i + 1], linha); return null; }
    if (OPERADORES.includes(nome)) {
      if (!dentro) throw erro('esta tarefa está fora do "with DAG(...)": sem o recuo, ela não entra no DAG.', 'this task is outside "with DAG(...)": without the indentation it does not join the DAG.', linha);
      const id = kw.task_id; if (typeof id !== 'string' || !id) throw erro('a tarefa precisa de task_id.', 'the task needs a task_id.', linha);
      if (tarefas.some(t => t.id === id)) throw erro(`já existe uma tarefa com task_id="${id}".`, `there is already a task with task_id="${id}".`, linha);
      if (kw.sql == null) throw erro(`a tarefa ${id} não tem sql.`, `task ${id} has no sql.`, linha);
      const regra = kw.trigger_rule || 'all_success';
      if (!['all_success', 'all_done'].includes(regra)) throw erro(`trigger_rule="${regra}" não existe nesta oficina. Use all_success ou all_done.`, `trigger_rule="${regra}" does not exist in this workshop. Use all_success or all_done.`, linha);
      const t = { tipo: 'tarefa', id, confere: nome === 'SQLCheckOperator', sql: [].concat(kw.sql).join(';\n'), retries: kw.retries, regra, linha };
      tarefas.push(t); return t;
    }
    throw erro(`esta oficina não conhece ${nome}(...). Ela entende DAG, SQLExecuteQueryOperator, SQLCheckOperator, datetime, timedelta e chain.`, `this workshop does not know ${nome}(...). It understands DAG, SQLExecuteQueryOperator, SQLCheckOperator, datetime, timedelta and chain.`, linha);
  }
  while (k < F.length) {
    const r = olha(); if (r.t === 'recuo') { k++; if (r.v === 0) dentro = false; else if (!dag) throw erro('esta linha tem recuo, mas não está dentro de nenhum bloco.', 'this line is indented but is not inside any block.', r.linha); else dentro = true; }
    const f = olha();
    if (f.t === 'fim') { k++; continue; }
    if (f.t === 'nome' && (f.v === 'from' || f.v === 'import')) { while (olha().t !== 'fim' && k < F.length) k++; k++; continue; }
    if (f.t === 'nome' && f.v === 'with') {
      k++; const d = unidade(); if (d?.tipo !== 'dag') throw erro('depois de "with" vem DAG(...).', 'after "with" comes DAG(...).', f.linha);
      dag = d; if (olha().v === 'as') { k++; nomes.set(pega('nome').v, d); } pega(':'); if (olha().t === 'fim') k++;
      if (olha().t !== 'recuo' || olha().v === 0) throw erro('depois de "with DAG(...) as dag:" as tarefas vêm com recuo.', 'after "with DAG(...) as dag:" the tasks are indented.', f.linha);
      continue;
    }
    if (f.t === 'nome' && ['def', 'for', 'if', 'class', 'while', 'return', 'print'].includes(f.v)) throw erro(`"${f.v}" é Python válido, mas fica fora desta oficina: aqui o DAG se escreve só com tarefas e setas.`, `"${f.v}" is valid Python, but it is outside this workshop: here the DAG is written only with tasks and arrows.`, f.linha);
    if (f.t === 'nome' && F[k + 1]?.t === '=') { const n = pega().v; pega('='); nomes.set(n, seta()); }
    else seta();
    if (olha().t === 'fim') k++; else if (k < F.length) throw erro('sobrou alguma coisa no fim desta linha.', 'something is left over at the end of this line.', olha().linha);
  }
  if (!dag) throw erro('não achei o "with DAG(...) as dag:".', 'I could not find "with DAG(...) as dag:".');
  if (!tarefas.length) throw erro('o DAG não tem nenhuma tarefa.', 'the DAG has no tasks.');
  for (const t of tarefas) { t.deps = [...new Set(arestas.filter(([, b]) => b === t).map(([a]) => a.id))]; t.retries ??= dag.padrao.retries ?? 0; }
  const visto = new Set(), pilha = new Set();
  const anda = id => { if (pilha.has(id)) throw erro(`há um ciclo passando por ${id}: um DAG não pode voltar.`, `there is a cycle through ${id}: a DAG cannot loop back.`); if (visto.has(id)) return; pilha.add(id); tarefas.find(t => t.id === id).deps.forEach(anda); pilha.delete(id); visto.add(id); };
  tarefas.forEach(t => anda(t.id));
  return { ...dag, tarefas };
}

const diaSeguinte = d => new Date(Date.parse(d) + 86400000).toISOString().slice(0, 10);
// As rodadas que nascem quando o DAG é ligado numa data (agenda diária)
export function rodadasAoLigar(dag, em) {
  if (!dag.inicio) throw erro('falta start_date: sem ele o agendador não sabe de onde contar.', 'start_date is missing: without it the scheduler does not know where to count from.');
  if (!dag.agenda) throw erro('falta schedule: sem ele o DAG só roda na mão.', 'schedule is missing: without it the DAG only runs by hand.');
  if (dag.inicio > em) return [];
  if (!dag.catchup) return [em];
  const out = []; for (let d = dag.inicio; d <= em; d = diaSeguinte(d)) out.push(d);
  return out;
}

export async function rodarDag(db, codigos, passo, item, fila) {
  const dag = lerDag(codigos[passo.arquivos[0].nome]), diario = [];
  for (const ds of item.liga ? rodadasAoLigar(dag, item.liga) : [item.ds]) {
    const estado = {}, resta = [...dag.tarefas];
    while (resta.length) {
      // o agendador não promete ordem entre tarefas prontas: a prova roda com a primeira e com a última da fila
      const prontas = resta.filter(t => t.deps.every(d => estado[d]));
      const t = fila === 'primeira' ? prontas[0] : prontas.at(-1);
      resta.splice(resta.indexOf(t), 1);
      if (t.regra === 'all_success' && t.deps.some(d => estado[d] !== 'ok')) { estado[t.id] = 'parada'; diario.push({ ds, tarefa: t.id, estado: 'parada' }); continue; }
      const cai = item.falha?.[t.id] ?? item.falha?.['*'] ?? 0; // '*' = qualquer tarefa, seja qual for o nome dela
      if (cai > t.retries) { estado[t.id] = 'falhou'; diario.push({ ds, tarefa: t.id, estado: 'falhou', tentativas: t.retries + 1 }); continue; }
      // sem aspas, 2026-03-01 é uma subtração: o SQL roda e compara a data com 2022
      const semComentario = t.sql.replace(/--[^\n]*/g, '');
      for (const m of semComentario.matchAll(/\{\{\s*ds\s*\}\}/g)) if ((semComentario.slice(0, m.index).match(/'/g) || []).length % 2 === 0)
        throw erro(`${t.id}: {{ ds }} está sem aspas no SQL. Ele vira 2026-03-01, que o banco lê como a conta 2026 − 3 − 1 = 2022. Escreva '{{ ds }}'.`, `${t.id}: {{ ds }} has no quotes in the SQL. It becomes 2026-03-01, which the database reads as the sum 2026 − 3 − 1 = 2022. Write '{{ ds }}'.`);
      const sql = t.sql.replace(/\{\{\s*ds\s*\}\}/g, ds), sobra = sql.match(/\{\{[^}]*\}\}/);
      if (sobra) throw erro(`${t.id}: ${sobra[0]} não existe nesta oficina. A data da rodada é {{ ds }}.`, `${t.id}: ${sobra[0]} does not exist in this workshop. The run date is {{ ds }}.`);
      let r;
      try { r = await db.exec(sql); }
      catch (e) { const x = new Error(e.message); const { traduzirErro } = await import('./oficina.js'); const m = traduzirErro(e.message); x.texto = { pt: `Na tarefa ${t.id}, rodada de ${ds}: ${m.pt}`, en: `In task ${t.id}, run of ${ds}: ${m.en}` }; throw x; }
      const passou = !t.confere || (r.length && r.at(-1).values[0].every(Boolean));
      estado[t.id] = passou ? 'ok' : 'falhou';
      diario.push({ ds, tarefa: t.id, estado: estado[t.id], tentativas: cai + 1 });
    }
  }
  return diario;
}
