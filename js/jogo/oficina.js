// Beaver.flow: a oficina do nível avançado. Regras puras (sem tela), testadas no Node em testes/avancado.test.mjs.
// O que a pessoa escreve é EXECUTADO num SQLite de verdade, em vários casos (carga repetida, atrasada, com defeito),
// e o que sobra nas tabelas é comparado com o que a solução oficial deixa nos mesmos casos. O texto nunca é comparado.
//
// Um passo de código tem:
//   arquivos: [{ nome, inicial, solucao, roda?: false }]    (um ou mais; "roda: false" = só é usado por uma prova)
//   esquema:  SQL que cria as tabelas e os dados do primeiro caso
//   provas:   [{ nome, roteiro: [SQL de preparo | { roda: true, ... }], consulta, falha, esquema? }]
//   modo:     'script' (padrão) | 'consulta' (a resposta é o resultado do SELECT) | 'dbt' | 'dag'
// No roteiro, { roda: true } executa o que a pessoa escreveu. Opções: ds (data da rodada, no lugar de :ds),
// cai: true (a rodada morre depois de cada comando, um caso por ponto de queda; com tudoOuNada na prova, sem repetir), arquivo (só aquele arquivo),
// cheia: true (dbt --full-refresh), falha: { tarefa: vezes } ('*' = todas) e liga: 'data' (DAG).
import { rodarDbt } from './modelos.js';
import { lerDag, rodarDag } from './orquestra.js';

// Erro de quem escreveu, já explicado nos dois idiomas
export class ErroDeCodigo extends Error {
  constructor(pt, en, extra = {}) { super(pt); this.texto = { pt, en }; Object.assign(this, extra); }
}

// ---------- ler SQL ----------
// Separa os comandos por ";", sem se confundir com textos entre aspas e comentários
export function comandos(sql) {
  const out = [];
  let atual = '', i = 0;
  const s = String(sql);
  while (i < s.length) {
    const c = s[i], d = s.slice(i, i + 2);
    if (d === '--') { const f = s.indexOf('\n', i); const fim = f < 0 ? s.length : f; atual += ' '; i = fim; continue; }
    if (d === '/*') { const f = s.indexOf('*/', i + 2); atual += ' '; i = f < 0 ? s.length : f + 2; continue; }
    if (c === "'" || c === '"') {
      let f = i + 1;
      while (f < s.length) { if (s[f] === c) { if (s[f + 1] === c) { f += 2; continue; } break; } f++; }
      atual += s.slice(i, f + 1); i = f + 1; continue;
    }
    if (c === ';') { if (atual.trim()) out.push(atual.trim()); atual = ''; i++; continue; }
    atual += c; i++;
  }
  if (atual.trim()) out.push(atual.trim());
  return out;
}
export const vazio = sql => comandos(sql).length === 0;
const devolveLinhas = c => /^(select|with|values|pragma|explain)\b/i.test(c);

// ---------- comparar resultados ----------
const valor = v => v == null ? null : typeof v === 'number' ? Math.round(v * 1e4) / 1e4 : typeof v === 'bigint' ? Number(v) : v;
// Colunas por nome (sem ligar para maiúsculas nem para a ordem); linhas como conjunto com repetição
export function compararTabelas(tem, quer) {
  if (!tem) return { ok: false, motivo: 'sem_resultado' };
  const cq = (quer.columns || []).map(c => c.toLowerCase());
  const ct = tem.columns ? tem.columns.map(c => c.toLowerCase()) : null;
  if (ct && cq.length) {
    const falta = quer.columns.filter(c => !ct.includes(c.toLowerCase())), sobra = tem.columns.filter(c => !cq.includes(c.toLowerCase()));
    if (falta.length || sobra.length || ct.length !== cq.length) return { ok: false, motivo: 'colunas', falta, sobra };
  }
  const idx = ct && cq.length ? cq.map(c => ct.indexOf(c)) : null;
  const chave = l => JSON.stringify(l.map(valor));
  const a = tem.values.map(l => chave(idx ? idx.map(i => l[i]) : l)), b = quer.values.map(chave);
  const conta = new Map();
  b.forEach(k => conta.set(k, (conta.get(k) || 0) + 1));
  const demais = [];
  a.forEach((k, i) => { const n = conta.get(k); if (n) conta.set(k, n - 1); else demais.push(i); });
  const falta = [...conta.values()].reduce((s, n) => s + n, 0);
  if (!demais.length && !falta) return { ok: true };
  return { ok: false, motivo: 'linhas', tem: a.length, quer: b.length, demais, falta };
}

// ---------- executar ----------
// "abrir" devolve um banco novo: { exec(sql) -> [{ columns, values }] }
const semLinhas = { columns: null, values: [] };
async function rodarSql(db, sql, { ds, ate } = {}) {
  if (ds && comandos(sql).some(c => /':ds'/.test(c))) throw new ErroDeCodigo("Escreva :ds sem aspas. ':ds' entre aspas é um texto comum, com dois-pontos, d e s, e não a data da rodada.", "Write :ds without quotes. ':ds' in quotes is plain text, a colon, a d and an s, not the run date.");
  const lista = comandos(ds ? sql.replace(/:ds\b/g, `'${ds}'`) : sql);
  let ultimo = null;
  for (const c of ate == null ? lista : lista.slice(0, ate)) {
    const r = await db.exec(c);
    if (devolveLinhas(c)) ultimo = r.length ? r[r.length - 1] : semLinhas;
  }
  return ultimo;
}
// quando a rodada morre, a conexão cai: o que estava em transação aberta é desfeito
const cairConexao = db => db.exec('ROLLBACK').catch(() => {});

export async function percorrer(abrir, passo, codigos, prova, { queda = null, fila = 'ultima', oficial = false } = {}) {
  const db = await abrir();
  await db.exec(prova.esquema || passo.esquema || 'SELECT 1');
  let ultimo = null;
  const diario = [];
  for (const item of prova.roteiro) {
    if (typeof item === 'string') { await db.exec(item); continue; }
    if (item.cai && oficial === 'antes') continue; // referência sem a rodada que caiu
    if (passo.modo === 'dbt') { await rodarDbt(db, passo, codigos, item); continue; }
    if (passo.modo === 'dag') { diario.push(...await rodarDag(db, codigos, passo, item, fila)); continue; }
    const quais = item.arquivo ? [item.arquivo] : passo.arquivos.filter(a => a.roda !== false).map(a => a.nome);
    const juntos = quais.map(n => codigos[n]).join('\n;\n');
    const r = await rodarSql(db, juntos, { ds: item.ds, ate: item.cai && !oficial ? queda : null });
    if (item.cai && !oficial) await cairConexao(db);
    else {
      ultimo = r;
      if (passo.modo !== 'consulta') await conferirFechada(db);
    }
  }
  const resultado = prova.consulta ? await rodarSql(db, prova.consulta) : ultimo;
  return { resultado, diario };
}
// BEGIN sem COMMIT: o banco descarta tudo quando a conexão fecha
async function conferirFechada(db) {
  let aberta = false;
  try { await db.exec('BEGIN'); await db.exec('ROLLBACK'); } catch (e) { aberta = /within a transaction/i.test(e.message); }
  if (aberta) throw new ErroDeCodigo('A transação ficou aberta: há um BEGIN sem COMMIT. Quando a conexão fecha, o banco desfaz tudo.', 'The transaction was left open: there is a BEGIN with no COMMIT. When the connection closes, the database undoes everything.');
}

const oficiais = passo => Object.fromEntries(passo.arquivos.map(a => [a.nome, a.solucao]));

export async function avaliarProva(abrir, passo, codigos, prova) {
  // prova que lê um arquivo de testes: a consulta da pessoa precisa achar (ou não achar) defeito
  if (prova.espera) {
    const { resultado } = await percorrer(abrir, passo, codigos, prova);
    if (!resultado) return { ok: false, motivo: 'sem_resultado' };
    const n = resultado.values.length;
    return prova.espera === 'zero' ? { ok: n === 0, motivo: 'alarme_falso', n, tem: resultado } : { ok: n > 0, motivo: 'defeito_passou', n, tem: resultado };
  }
  const { resultado: quer } = await percorrer(abrir, passo, oficiais(passo), prova, { oficial: 'antes' });
  // "tudo ou nada": depois da queda, o banco tem que estar como antes da rodada ou como depois dela inteira
  const { resultado: quer2 } = prova.tudoOuNada ? await percorrer(abrir, passo, oficiais(passo), prova, { oficial: 'depois' }) : {};
  const casos = [];
  if (prova.roteiro.some(x => x?.cai)) {
    const total = comandos(passo.arquivos.filter(a => a.roda !== false).map(a => codigos[a.nome]).join('\n;\n')).length;
    for (let k = 1; k <= total; k++) casos.push({ queda: k });
  } else if (passo.modo === 'dag') casos.push({ fila: 'ultima' }, { fila: 'primeira' });
  else casos.push({});
  let ultimo;
  for (const caso of casos) {
    const { resultado: tem, diario } = await percorrer(abrir, passo, codigos, prova, caso);
    ultimo = { ...compararTabelas(tem, quer), tem, quer, diario, ...caso };
    if (!ultimo.ok && quer2 && compararTabelas(tem, quer2).ok) ultimo = { ...ultimo, ok: true };
    if (!ultimo.ok) return ultimo;
  }
  return ultimo;
}

// Avalia tudo. Devolve { ok, provas: [{ ok, motivo, tem, quer... }], erro? }
export async function avaliar(abrir, passo, codigos) {
  const provas = [];
  for (const a of passo.arquivos) if (vazio(codigos[a.nome]) && passo.modo !== 'dag')
    return { ok: false, provas, erro: { pt: passo.arquivos.length > 1 ? `O arquivo ${a.nome} está vazio.` : 'Ainda não há nenhum comando escrito.', en: passo.arquivos.length > 1 ? `The file ${a.nome} is empty.` : 'There is no command written yet.' } };
  for (const [i, prova] of passo.provas.entries()) {
    try { provas.push(await avaliarProva(abrir, passo, codigos, prova)); }
    catch (e) {
      const erro = e instanceof ErroDeCodigo || e.texto ? e.texto : traduzirErro(e.message);
      provas.push({ ok: false, motivo: 'erro' });
      return { ok: false, provas, erro, naProva: i };
    }
  }
  return { ok: provas.every(p => p.ok), provas };
}

// "Experimentar": roda o primeiro caso e mostra o que ficou, sem julgar
export async function experimentar(abrir, passo, codigos) {
  try {
    if (passo.modo === 'dag') lerDag(codigos[passo.arquivos[0].nome]);
    const { resultado, diario } = await percorrer(abrir, passo, codigos, passo.provas[0]);
    return { ok: true, resultado, diario };
  } catch (e) { return { ok: false, erro: e.texto || traduzirErro(e.message) }; }
}

// ---------- mensagens do banco, explicadas ----------
const REGRAS = [
  [/^tempo$/, () => ['O comando demorou demais e foi interrompido. Costuma ser uma recursão sem fim ou uma junção sem condição, que multiplica as linhas.', 'The command took too long and was stopped. It is usually an endless recursion or a join with no condition, which multiplies the rows.']],
  [/^motor$/, () => ['O motor de SQL não carregou. Confira a conexão e tente de novo.', 'The SQL engine did not load. Check your connection and try again.']],
  [/near "do": syntax error/i, () => ['O banco se perdeu no DO. No SQLite, INSERT ... SELECT ... ON CONFLICT precisa de um WHERE antes do ON CONFLICT: ponha WHERE true, senão ele lê o ON como condição de junção.', 'The database got lost at DO. In SQLite, INSERT ... SELECT ... ON CONFLICT needs a WHERE before ON CONFLICT: add WHERE true, otherwise it reads ON as a join condition.']],
  [/ON CONFLICT clause does not match/i, () => ['O ON CONFLICT aponta para colunas que não são chave (PRIMARY KEY ou UNIQUE) da tabela. Use a chave declarada nela.', 'ON CONFLICT points to columns that are not a key (PRIMARY KEY or UNIQUE) of the table. Use the key declared there.']],
  [/no such table: (\S+)/i, m => [`Não existe tabela chamada ${m[1]} neste ponto da rodada. Confira o nome em "Ver as tabelas", ou se ela já foi criada antes.`, `There is no table called ${m[1]} at this point of the run. Check the name in "See the tables", or whether it was created earlier.`]],
  [/no such column: (\S+)/i, m => [`A coluna ${m[1]} não existe aqui. Confira o nome em "Ver as tabelas". Se era um texto, use aspas simples.`, `Column ${m[1]} does not exist here. Check the name in "See the tables". If you meant text, use single quotes.`]],
  [/ambiguous column name: (\S+)/i, m => [`A coluna ${m[1]} existe em mais de uma tabela da consulta. Diga de qual, como em l.${m[1].split('.').pop()}.`, `Column ${m[1]} exists in more than one table in the query. Say which, as in l.${m[1].split('.').pop()}.`]],
  [/UNIQUE constraint failed: (.+)/i, m => [`Você tentou gravar uma chave que já existe (${m[1]}). Trate a repetição antes, ou diga o que fazer com ON CONFLICT.`, `You tried to write a key that already exists (${m[1]}). Handle the repetition first, or say what to do with ON CONFLICT.`]],
  [/NOT NULL constraint failed: (\S+)/i, m => [`${m[1]} não aceita vazio (NULL), e um NULL chegou até lá.`, `${m[1]} does not accept empty values (NULL), and a NULL got there.`]],
  [/CHECK constraint failed: (.+)/i, m => [`Uma linha não passou na regra da tabela (${m[1]}).`, `A row did not pass the table's rule (${m[1]}).`]],
  [/incomplete input/i, () => ['O comando terminou no meio. Falta fechar parêntese ou aspas, ou completar o que vem depois da última palavra.', 'The command stopped halfway. A bracket or a quote is missing, or something should follow the last word.']],
  [/near "([^"]*)": syntax error/i, m => [`O banco não entendeu o comando perto de "${m[1]}". Olhe a vírgula, o parêntese e a palavra logo antes.`, `The database could not understand the command near "${m[1]}". Look at the comma, bracket and word just before it.`]],
  [/unrecognized token: "?(.+?)"?$/i, m => [`Há um símbolo que o SQL não conhece: ${m[1]}. Pode ser uma aspa sem fechar.`, `There is a symbol SQL does not know: ${m[1]}. It may be an unclosed quote.`]],
  [/misuse of (aggregate|window function)[^:]*:? ?(.*)/i, () => ['Função de soma ou de janela no lugar errado. O WHERE é avaliado antes delas: calcule numa CTE e filtre na consulta de fora.', 'Aggregate or window function in the wrong place. WHERE is evaluated before them: compute it in a CTE and filter in the outer query.']],
  [/(\d+) values for (\d+) columns/i, m => [`Há ${m[1]} valores para ${m[2]} colunas. A quantidade precisa ser igual.`, `There are ${m[1]} values for ${m[2]} columns. The counts must match.`]],
  [/has (\d+) columns but (\d+) values/i, m => [`A tabela tem ${m[1]} colunas, mas foram passados ${m[2]} valores. Liste as colunas no INSERT.`, `The table has ${m[1]} columns, but ${m[2]} values were given. List the columns in the INSERT.`]],
  [/SELECTs to the left and right of (.+) do not have the same number/i, m => [`As duas partes do ${m[1]} precisam ter o mesmo número de colunas.`, `Both sides of ${m[1]} need the same number of columns.`]],
  [/no such function: (\S+)/i, m => [`O SQLite não tem a função ${m[1]}.`, `SQLite does not have the function ${m[1]}.`]],
  [/table (\S+) already exists/i, m => [`A tabela ${m[1]} já existe. Numa segunda rodada, CREATE TABLE falha: use IF NOT EXISTS ou não a crie no script.`, `Table ${m[1]} already exists. On a second run CREATE TABLE fails: use IF NOT EXISTS or do not create it in the script.`]],
  [/cannot start a transaction within a transaction/i, () => ['Há um BEGIN dentro de outro: falta um COMMIT antes.', 'There is a BEGIN inside another: a COMMIT is missing before it.']],
  [/cannot (commit|rollback) - no transaction is active/i, () => ['Há um COMMIT ou ROLLBACK sem BEGIN antes.', 'There is a COMMIT or ROLLBACK with no BEGIN before it.']],
  [/malformed JSON/i, () => ['Um dos textos não é JSON válido, e json_extract parou nele. Separe antes com json_valid(coluna).', 'One of the texts is not valid JSON, and json_extract stopped at it. Set it aside first with json_valid(column).']],
];
export function traduzirErro(msg) {
  const t = String(msg || '');
  for (const [re, f] of REGRAS) { const m = t.match(re); if (m) { const [pt, en] = f(m); return { pt, en }; } }
  return { pt: `O banco recusou o comando: ${t}`, en: `The database refused the command: ${t}` };
}
