// Nível avançado: tudo o que uma missão de código promete é executado aqui, no mesmo SQLite (sql.js) que o navegador usa.
//   1. toda solução oficial passa em todas as provas, e o código inicial não passa;
//   2. os erros típicos de cada exercício são barrados pela prova que existe para pegá-los;
//   3. laço infinito, erro de sintaxe e entrada absurda têm explicação nos dois idiomas;
//   4. o índice bate com as missões, os textos existem em português e inglês e cada missão termina construindo;
//   5. o progresso avançado fica fora do curso, e a união com a nuvem não perde nada.
// Uso: node testes/avancado.test.mjs [missão]
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { avaliar, comandos } from '../js/jogo/oficina.js';
import { AVANCADAS, ESTACOES, IDS_AVANCADAS } from '../conteudo/avancado/indice.js';

const so = process.argv[2];
const le = p => readFileSync(new URL(`../${p}`, import.meta.url));
const mundos = JSON.parse(le('conteudo/mundos.json')).mundos, ordem = mundos.flatMap(m => m.missoes);
const missoes = Object.fromEntries(await Promise.all(AVANCADAS.map(async m => [m.id, (await import(`../conteudo/avancado/${m.id}.js`)).default])));

// O motor é o arquivo que o jogo publica, sem a parte que conversa com o Web Worker
const fonte = le('js/vendor/sqljs/worker.sql-wasm.js').toString().replace(/if \(typeof importScripts === "function"\) \{\s*self\.[\s\S]*$/, '');
const iniciar = new Function('require', '__dirname', 'module', 'exports', 'importScripts', `${fonte};return initSqlJs`)(createRequire(import.meta.url), '/');
const SQL = await iniciar({ wasmBinary: le('js/vendor/sqljs/sql-wasm.wasm') });
console.warn = () => {}; // o motor avisa da raiz quadrada antiga a cada banco aberto
let aberto = null;
const abrir = async () => { aberto?.close(); const db = aberto = new SQL.Database(); return { exec: async s => db.exec(s, undefined, { useOldExtensionFunctions: false }) }; };
const txt = v => v?.pt ?? v ?? '';
const codigos = (p, campo) => Object.fromEntries(p.arquivos.map(a => [a.nome, txt(a[campo])]));

// ---------- 1. soluções e códigos iniciais ----------
let exercicios = 0, deCodigo = 0, provas = 0;
for (const { id } of AVANCADAS) for (const [i, p] of missoes[id].passos.entries()) {
  if (!['fala', 'ideia'].includes(p.tipo)) exercicios++;
  if (p.tipo !== 'sql') continue;
  deCodigo++; provas += p.provas.length;
  if (so && so !== id) continue;
  const r = await avaliar(abrir, p, codigos(p, 'solucao'));
  assert.ok(r.ok, `${id} ${i}: a solução oficial não passa: ${r.erro?.pt || JSON.stringify(r.provas.map((x, k) => [k, x.ok, x.motivo]))}`);
  assert.equal(r.provas.length, p.provas.length);
  assert.ok(!(await avaliar(abrir, p, codigos(p, 'inicial'))).ok, `${id} ${i}: o código inicial já passa`);
}

// ---------- 2. erros típicos: [missão, passo, arquivo, trecho da solução, o que a pessoa escreveria, prova que barra] ----------
const ERROS = [
  // carga incremental
  ['so-o-que-mudou', 3, 'carga.sql', 'COALESCE((SELECT MAX(atualizado_em) FROM bronze_leituras), marca)', "datetime('now')", 'Primeira carga'],
  ['so-o-que-mudou', 3, 'carga.sql', 'COALESCE((SELECT MAX(atualizado_em) FROM bronze_leituras), marca)', '(SELECT MAX(atualizado_em) FROM origem_leituras)', 'Origem vazia no primeiro dia'],
  ['so-o-que-mudou', 3, 'carga.sql', 'WHERE atualizado_em >', 'WHERE atualizado_em >=', 'Rodar sem novidade'],
  ['so-o-que-mudou', 7, 'carga.sql', "datetime(marca, '-2 hours')", 'marca', 'Atrasada dentro das 2 horas'],
  ['so-o-que-mudou', 7, 'carga.sql', "> (SELECT datetime(marca, '-2 hours') FROM controle WHERE tabela = 'leituras')", "> '1900-01-01'", 'Sem varrer a origem inteira'],
  ['so-o-que-mudou', 7, 'carga.sql', ['BEGIN;', 'COMMIT;'], '', 'Queda em cada comando'],
  // grão
  ['uma-linha-e-o-que', 3, 'consumo_e_valor.sql', '*', 'SELECT c.bairro, SUM(l.litros) AS litros, SUM(b.valor) AS valor FROM casas c JOIN leituras l ON l.id_casa = c.id_casa JOIN contas b ON b.id_casa = c.id_casa GROUP BY c.bairro', 'As casas de hoje'],
  ['uma-linha-e-o-que', 3, 'consumo_e_valor.sql', '*', 'SELECT c.bairro, SUM(l.litros) AS litros, SUM(DISTINCT b.valor) AS valor FROM casas c JOIN leituras l ON l.id_casa = c.id_casa JOIN contas b ON b.id_casa = c.id_casa GROUP BY c.bairro', 'Duas casas pagam o mesmo valor'],
  ['uma-linha-e-o-que', 4, 'estrela.sql', 'LEFT JOIN dim_casa', 'JOIN dim_casa', 'Casas sem cadastro'],
  ['uma-linha-e-o-que', 5, 'nivel_do_mes.sql', 'SUM(CASE WHEN n = 1 THEN nivel_m3 END)', 'SUM(nivel_m3)', 'Março e abril'],
  // deduplicação, upsert, CDC
  ['sem-duplicar', 2, 'uma_por_leitura.sql', ' DESC, arquivo DESC', ' DESC', 'Empate de versão'],
  ['sem-duplicar', 5, 'upsert.sql', 'WHERE excluded.versao > silver_leituras.versao', '', 'Lote velho entregue depois'],
  ['sem-duplicar', 6, 'aplicar_cdc.sql', 'WHERE excluded.lsn > silver_casas.lsn', '', 'Alteração antiga depois da exclusão'],
  // tipo 2
  ['a-casa-mudou', 3, 'bairro_da_epoca.sql', 'l.data < d.valido_ate', 'l.data <= d.valido_ate', 'Antes e depois da mudança'],
  ['a-casa-mudou', 3, 'bairro_da_epoca.sql', '*', 'SELECT d.bairro, SUM(l.litros) AS litros FROM leituras l JOIN dim_casas d ON d.id_casa = l.id_casa AND d.valido_ate IS NULL GROUP BY d.bairro', 'Antes e depois da mudança'],
  ['a-casa-mudou', 6, 'historico.sql', 'f.bairro IS NOT dim_casas.bairro', 'f.bairro <> dim_casas.bairro', 'Bairro que estava vazio'],
  ['a-casa-mudou', 6, 'historico.sql', /^([\s\S]*?;)\s*([\s\S]*)$/, (_, fecha, abre) => `${abre}\n${fecha}`, 'O dia da mudança'],
  ['a-casa-mudou', 7, 'historico.sql', 'UPDATE dim_casas SET valido_ate = NULL WHERE valido_ate = :ds;', '', 'A mudança era engano'],
  ['a-casa-mudou', 7, 'historico.sql', ['BEGIN;', 'COMMIT;'], '', 'Queda em cada comando'],
  // testes de dados
  ['testes-que-pegam', 5, 'calibrar.sql', 'abs(d.linhas - d.esperado)', '(d.esperado - d.linhas)', 'Oito dias conhecidos'],
  ['testes-que-pegam', 5, 'calibrar.sql', '100 * abs(d.linhas - d.esperado) > l.tolerancia * d.esperado', '100 * abs(d.linhas - d.esperado) >= l.tolerancia * d.esperado', 'Bem em cima do limite'],
  ['testes-que-pegam', 5, 'calibrar.sql', 'FROM julgado\n', 'FROM julgado WHERE tocou <> defeito\n', 'História sem defeito'],
  ['testes-que-pegam', 2, 'teste_leituras.sql', 'WHERE litros IS NULL OR litros < 0', 'WHERE NOT litros >= 0', 'Litros vazio'],
  ['testes-que-pegam', 2, 'teste_leituras.sql', /SELECT l\.id_leitura, 'casa'[\s\S]*$/, "SELECT id_leitura, 'casa' FROM silver_leituras WHERE id_casa IS NULL OR id_casa NOT IN (SELECT id_casa FROM silver_casas)", 'NULL dentro do cadastro'],
  ['testes-que-pegam', 7, 'alarme_volume.sql', /data IN \(date[^\n]*/, "data < :ds AND strftime('%w', data) = strftime('%w', :ds)", 'Só as quatro últimas'],
  ['testes-que-pegam', 2, 'teste_leituras.sql', '*', 'SELECT id_leitura FROM silver_leituras', 'Dado bom: silêncio'],
  ['testes-que-pegam', 3, 'conciliacao.sql', 'LEFT JOIN s', 'JOIN s', 'Lote inteiro sumiu'],
  ['testes-que-pegam', 7, 'alarme_volume.sql', 'MAX(3 * historia.desvio, 0.1 * historia.media)', '3 * historia.desvio', 'História igualzinha'],
  ['testes-que-pegam', 7, 'alarme_volume.sql', 'historia.n >= 3', 'historia.n >= 1', 'Pouca história'],
  ['testes-que-pegam', 7, 'alarme_volume.sql', 'COALESCE((SELECT linhas FROM volume_diario WHERE data = :ds), 0)', '(SELECT linhas FROM volume_diario WHERE data = :ds)', 'Não chegou nada'],
  // contrato
  ['fonte-mudou', 3, 'ler_eventos.sql', '*', "SELECT id_evento, COALESCE(json_extract(corpo, '$.casa'), json_extract(corpo, '$.id_casa')) AS id_casa, COALESCE(json_extract(corpo, '$.litros'), json_extract(corpo, '$.consumo_litros')) AS litros FROM bronze_eventos", 'Campo antigo com outro sentido'],
  ['fonte-mudou', 5, 'separar.sql', "WHEN COALESCE(json_type(corpo, '$.litros'), '') NOT IN ('integer', 'real') THEN 1", '', 'Litros em texto e litros ausente'],
  ['fonte-mudou', 6, 'reprocessar.sql', ', 0) NOT IN (1, 2, 3)', ', 0) NOT IN (1, 2, 3, 4)', 'A versão 4 já apareceu'],
  // backfill
  ['refazer-tres-dias', 3, 'gold_do_dia.sql', 'DELETE FROM gold_consumo WHERE data = :ds;', '', 'Três dias, um deles repetido'],
  ['refazer-tres-dias', 3, 'gold_do_dia.sql', 'DELETE FROM gold_consumo WHERE data = :ds;', 'DELETE FROM gold_consumo;', 'Três dias, um deles repetido'],
  ['refazer-tres-dias', 6, 'backfill.sql', "date(de, '-2 days')", 'de', 'Do dia 3 ao 5'],
  // Airflow
  ['dag-em-codigo', 3, 'consumo.py', 'silver >> gold >> painel', 'silver >> [gold, painel]', 'Uma rodada'],
  ['dag-em-codigo', 4, 'consumo.py', /'\{\{ ds \}\}'/g, "date('now')", "O dia 1º, rodado hoje"],
  ['dag-em-codigo', 4, 'consumo.py', '"retries": 2', '"retries": 1', 'A rede falhou duas vezes'],
  ['dag-em-codigo', 6, 'consumo_diario.py', 'catchup=True,', '', 'Ligado no dia 4'],
  ['dag-em-codigo', 6, 'consumo_diario.py', 'silver >> confere >> gold >> painel', 'silver >> [confere, gold]\n    gold >> painel', 'Dia sem leitura'],
  // streaming
  ['janela-fecha', 2, 'janelas.sql', 'SELECT DISTINCT id_evento, litros, medido_em FROM eventos', 'SELECT DISTINCT litros, medido_em FROM eventos', 'Dois eventos iguais e diferentes'],
  ['janela-fecha', 5, 'sessoes.sql', '<= 1800', '< 1800', 'Silêncio de 30 minutos cravados'],
  ['janela-fecha', 6, 'motor.sql', '- 300', '', 'Fora de ordem dentro da tolerância'],
  ['janela-fecha', 6, 'motor.sql', 'ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING', 'ROWS BETWEEN 1 PRECEDING AND 1 PRECEDING', 'A marca não anda para trás'],
  // offsets
  ['offsets-e-queda', 4, 'leitor.sql', ['BEGIN;', 'COMMIT;'], '', 'Queda e religada'],
  ['offsets-e-queda', 6, 'leitor.sql', 'WHERE id_evento NOT IN (SELECT id_evento FROM vistos)', '', 'Reenvio dias depois, em outra partição'],
  ['offsets-e-queda', 6, 'leitor.sql', 'SELECT DISTINCT id_evento, id_casa, litros FROM lote', 'SELECT id_evento, id_casa, litros FROM lote', 'Reenvio na mesma leva'],
  // chave pesada
  ['chave-pesada', 4, 'duas_fases.sql', '1.0 * SUM(soma) / SUM(n)', 'AVG(1.0 * soma / n)', 'Pedaços de tamanho diferente'],
  ['chave-pesada', 6, 'juncao_com_sal.sql', 'WHERE s.sal = 0 OR b.id_bacia IN (SELECT id_bacia FROM pesadas)', 'WHERE s.sal = 0', 'Uma bacia pesada'],
  // dbt
  ['modelos-dbt', 3, 'maior_dia', "{{ ref('consumo_diario') }}", 'consumo_diario', 'Base nova'],
  ['modelos-dbt', 6, 'fato_leituras', ", unique_key='id_leitura'", '', 'Três noites'],
  ['modelos-dbt', 6, 'fato_leituras', "date(MAX(data), '-3 days')", 'MAX(data)', 'Atrasada e corrigida'],
  // custo
  ['custo-da-consulta', 6, 'mais_caras.sql', 'gb DESC, consulta ROWS UNBOUNDED PRECEDING', 'gb DESC', 'Empate no tamanho'],
  ['custo-da-consulta', 7, 'compactar.sql', 'data < :ds', 'data <= :ds', 'Dia 3, olhando para trás'],
  // projeto
  ['noite-da-cheia', 4, 'diagnostico.sql', '*', 'WITH e AS (SELECT data, SUM(litros) AS n FROM silver_leituras GROUP BY data), g AS (SELECT data, SUM(litros) AS n FROM gold_consumo GROUP BY data) SELECT e.data, NULL AS bairro, g.n AS no_gold, e.n AS esperado FROM e JOIN g ON g.data = e.data WHERE g.n <> e.n', 'O Gold daquela manhã'],
  ['noite-da-cheia', 4, 'diagnostico.sql', 'WHERE data IN (SELECT data FROM silver_leituras)', '', 'O Gold daquela manhã'],
  ['noite-da-cheia', 4, 'diagnostico.sql', "COALESCE(d.bairro, 'SEM CADASTRO')", 'd.bairro', 'O Gold daquela manhã'],
  ['noite-da-cheia', 6, 'silver.sql', 'WHERE excluded.versao > silver_leituras.versao', '', 'Correção velha chega depois'],
  ['noite-da-cheia', 6, 'silver.sql', 'DELETE FROM quarentena WHERE lote = :ds;', '', 'Lote com defeito'],
  ['noite-da-cheia', 6, 'gold.sql', 'ON d.id_casa = l.id_casa AND l.data >= d.valido_de\n AND (l.data < d.valido_ate OR d.valido_ate IS NULL)', 'ON d.id_casa = l.id_casa AND d.valido_ate IS NULL', 'A casa mudou de bairro'],
  ['noite-da-cheia', 6, 'casas.sql', 'UPDATE dim_casas SET valido_ate = NULL WHERE valido_ate = :ds;', '', 'A foto veio corrigida'],
  ['noite-da-cheia', 6, 'gold.sql', /DELETE FROM gold_consumo WHERE data IN \([\s\S]*?\);/, 'DELETE FROM gold_consumo;', 'Duas noites calmas'],
  ['noite-da-cheia', 6, 'silver.sql', "WHEN NOT json_valid(corpo) THEN 1", '', 'Lote com defeito'],
  ['noite-da-cheia', 6, 'testes.sql', '*', "SELECT 'sempre' AS defeito", 'Testes calados com dado bom'],
  ['noite-da-cheia', 6, 'testes.sql', '*', "SELECT 'nunca' AS defeito WHERE 1 = 0", 'Testes pegam o Gold adulterado'],
];
let barrados = 0;
for (const [id, i, arq, de, para, prova] of ERROS.filter(e => !so || e[0] === so)) {
  const p = missoes[id].passos[i], c = codigos(p, 'solucao'), antes = c[arq], onde = `${id} ${i} (${String(JSON.stringify(para) ?? de).slice(0, 60)})`;
  assert.ok(antes, `${onde}: não há o arquivo ${arq}`);
  c[arq] = de === '*' ? para : [de].flat().reduce((s, d) => s.replace(d, typeof para === 'function' ? para : () => para), antes);
  assert.notEqual(c[arq], antes, `${onde}: o trecho a trocar não está mais na solução`);
  const r = await avaliar(abrir, p, c), k = r.provas.findIndex(x => !x.ok);
  assert.ok(!r.ok, `${onde}: um erro típico passou em todas as provas`);
  if (process.env.LISTA) console.log(id, i, onde, '=>', k, p.provas[k]?.nome.pt, r.erro?.pt || '', '| esperado:', prova);
  else assert.equal(p.provas[k]?.nome.pt, prova, `${onde}: barrado pela prova errada${r.erro ? `: ${r.erro.pt}` : ''}`);
  barrados++;
}

// ---------- 2b. respostas certas escritas de outro jeito: as provas olham o que ficou no banco, e não o texto ----------
const OUTRAS = [
  ['so-o-que-mudou', 7, "BEGIN; INSERT OR IGNORE INTO bronze_leituras SELECT * FROM origem_leituras WHERE atualizado_em > datetime((SELECT marca FROM controle), '-2 hours'); UPDATE controle SET marca = max(marca, COALESCE((SELECT MAX(atualizado_em) FROM origem_leituras), marca)); COMMIT;"],
  ['uma-linha-e-o-que', 3, 'SELECT bairro, SUM(COALESCE((SELECT SUM(litros) FROM leituras l WHERE l.id_casa = c.id_casa), 0)) AS litros, SUM(COALESCE((SELECT SUM(valor) FROM contas f WHERE f.id_casa = c.id_casa), 0)) AS valor FROM casas c GROUP BY bairro'],
  ['sem-duplicar', 2, 'SELECT DISTINCT id_leitura, FIRST_VALUE(id_casa) OVER w AS id_casa, FIRST_VALUE(litros) OVER w AS litros FROM bronze_leituras WINDOW w AS (PARTITION BY id_leitura ORDER BY versao DESC, arquivo DESC)'],
  ['a-casa-mudou', 3, "SELECT bairro, SUM(litros) AS litros FROM leituras l JOIN dim_casas d ON d.id_casa = l.id_casa AND data >= valido_de AND data < COALESCE(valido_ate, '9999-12-31') GROUP BY 1"],
  ['testes-que-pegam', 3, 'SELECT lote, SUM(a) AS chegaram, SUM(b) AS gravadas, SUM(c) AS separadas FROM (SELECT lote, 1 AS a, 0 AS b, 0 AS c FROM bronze UNION ALL SELECT lote, 0, 1, 0 FROM silver UNION ALL SELECT lote, 0, 0, 1 FROM quarentena) GROUP BY lote HAVING SUM(a) <> SUM(b) + SUM(c)'],
  ['testes-que-pegam', 5, 'SELECT tolerancia, SUM(defeito = 0 AND abs(1.0 * linhas / esperado - 1) > tolerancia / 100.0) AS falsos, SUM(defeito = 1 AND NOT abs(1.0 * linhas / esperado - 1) > tolerancia / 100.0) AS perdidos FROM limites, dias GROUP BY 1'],
  ['fonte-mudou', 3, "SELECT id_evento, iif(corpo->>'$.versao' = 1, corpo->>'$.casa', corpo->>'$.id_casa') AS id_casa, iif(corpo->>'$.versao' = 1, corpo->>'$.litros', corpo->>'$.consumo_litros') AS litros FROM bronze_eventos"],
  ['refazer-tres-dias', 3, 'BEGIN; INSERT INTO gold_consumo SELECT data, bairro, SUM(litros) FROM silver_leituras WHERE data = :ds GROUP BY 1, 2 ON CONFLICT (data, bairro) DO UPDATE SET litros = excluded.litros; DELETE FROM gold_consumo WHERE data = :ds AND bairro NOT IN (SELECT bairro FROM silver_leituras WHERE data = :ds); COMMIT;'],
  ['chave-pesada', 3, 'SELECT id_bacia, linhas, parte FROM (SELECT id_bacia, COUNT(*) AS linhas, 100.0 * COUNT(*) / SUM(COUNT(*)) OVER () AS parte, AVG(COUNT(*)) OVER () AS m FROM leituras GROUP BY 1) WHERE linhas > 3 * m'],
  ['custo-da-consulta', 6, 'WITH a AS (SELECT consulta, SUM(gb_lidos) AS gb FROM historico GROUP BY 1) SELECT consulta, gb FROM a WHERE (SELECT COALESCE(SUM(gb), 0) FROM a b WHERE b.gb > a.gb OR (b.gb = a.gb AND b.consulta < a.consulta)) < 0.8 * (SELECT SUM(gb) FROM a)'],
  ['dag-em-codigo', 6, `with DAG("outro", schedule="@daily", start_date=datetime(2026, 3, 1), catchup=True, default_args={"retries": 3}) as dag:
    s = SQLExecuteQueryOperator(task_id="carregar", sql=["DELETE FROM silver WHERE data = '{{ ds }}'", "INSERT INTO silver SELECT * FROM bronze WHERE data = '{{ ds }}'"])
    c = SQLCheckOperator(task_id="conferir", sql="SELECT COUNT(*), MIN(litros) >= 0 FROM silver WHERE data = '{{ ds }}'")
    g = SQLExecuteQueryOperator(task_id="somar", sql="INSERT OR REPLACE INTO gold SELECT data, SUM(litros) FROM silver WHERE data = '{{ ds }}' GROUP BY data")
    p = SQLExecuteQueryOperator(task_id="publicar", sql="INSERT OR REPLACE INTO painel SELECT * FROM gold WHERE data = '{{ ds }}'")
    chain(s, c, g, p)`],
];
for (const [id, i, codigo] of OUTRAS.filter(o => !so || o[0] === so)) {
  const p = missoes[id].passos[i], r = await avaliar(abrir, p, { [p.arquivos[0].nome]: codigo });
  assert.ok(r.ok, `${id} ${i}: uma resposta certa diferente da oficial foi recusada: ${r.erro?.pt || JSON.stringify(r.provas)}`);
  if (id === 'dag-em-codigo') {
    const sem = async c => avaliar(abrir, p, { [p.arquivos[0].nome]: c });
    assert.equal(p.provas[(await sem(codigo.replace('"retries": 3', '"retries": 0'))).provas.findIndex(x => !x.ok)]?.nome.pt, 'Um soluço em cada tarefa', 'a falha de rede vale para qualquer nome de tarefa');
    assert.match((await sem(codigo.replaceAll("'{{ ds }}'", '{{ ds }}'))).erro.pt, /sem aspas/);
  }
}
assert.match((await avaliar(abrir, missoes['refazer-tres-dias'].passos[3], { 'gold_do_dia.sql': "DELETE FROM gold_consumo WHERE data = ':ds'" })).erro.pt, /:ds sem aspas/);

// ---------- 3. entrada absurda, erro de sintaxe, laço infinito ----------
{
  const p = missoes['so-o-que-mudou'].passos[3], tenta = async s => (await avaliar(abrir, p, { 'carga.sql': s }));
  for (const [s, re] of [['', /nenhum comando/], ['-- só um comentário', /nenhum comando/], ['SELEC * FROM x', /não entendeu o comando perto de "SELEC"/], ['SELECT (1', /terminou no meio/], ['SELECT * FROM leitura', /Não existe tabela chamada leitura/], ['BEGIN; SELECT 1', /BEGIN sem COMMIT/], ['🦫'.repeat(2000), /./], ["SELECT 'aspa aberta", /./]]) {
    const r = await tenta(s);
    assert.ok(!r.ok && r.erro && re.test(r.erro.pt) && r.erro.en, `mensagem de "${s.slice(0, 20)}": ${r.erro?.pt}`);
  }
  // No navegador, passou do tempo o worker é encerrado e o motor devolve "tempo" (testes/avancado.cjs faz o laço de verdade)
  const preso = async () => { const db = await abrir(); return { exec: async s => { if (/^with recursive/i.test(s)) throw new Error('tempo'); return db.exec(s); } }; };
  const r = await avaliar(preso, p, { 'carga.sql': 'WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n) SELECT COUNT(*) FROM n' });
  assert.match(r.erro.pt, /demorou demais/);
  const d = missoes['dag-em-codigo'].passos[3], dag = async s => (await avaliar(abrir, d, { 'consumo.py': s })).erro;
  const ok = txt(d.arquivos[0].solucao);
  for (const [s, re] of [['', /./], ['while True: pass', /./], [ok.replace('silver >> gold >> painel', 'silver >> gold >> silver'), /ciclo|volta/i], [ok.replace('silver >> gold >> painel', 'silver >> ouro'), /ouro/], [ok.replace('"0 6 * * *",', '"0 6 * * *"'), /./]]) {
    const e = await dag(s);
    assert.ok(e?.pt && e?.en && re.test(e.pt), `DAG com erro: ${e?.pt}`);
  }
  assert.deepEqual(comandos("SELECT ';' -- fim;\n; /* ; */ SELECT 2"), ["SELECT ';'", 'SELECT 2']);
}

// ---------- 4. índice, textos, forma ----------
const estacoes = new Set(ESTACOES.map(e => e.id)), slugs = new Set(Object.values(ordem).map(id => JSON.parse(le(`conteudo/missoes/${id}.json`)).seo.slug));
assert.deepEqual(readdirSync(new URL('../conteudo/avancado/', import.meta.url)).filter(f => !/^_|^indice/.test(f)).map(f => f.replace('.js', '')).sort(), [...IDS_AVANCADAS].sort(), 'índice e arquivos precisam ter as mesmas missões');
const bilingue = (o, onde) => {
  if (Array.isArray(o)) return o.forEach((x, i) => bilingue(x, `${onde}[${i}]`));
  if (!o || typeof o !== 'object') return;
  if ('pt' in o || 'en' in o) { assert.ok(String(o.pt ?? '').trim() && String(o.en ?? '').trim(), `texto sem tradução em ${onde}`); return; }
  for (const [k, v] of Object.entries(o)) bilingue(v, `${onde}.${k}`);
};
for (const a of AVANCADAS) {
  const m = missoes[a.id], ex = m.passos.filter(p => !['fala', 'ideia'].includes(p.tipo));
  assert.ok(!ordem.includes(a.id), `${a.id}: id já usado no curso`);
  assert.ok(a.id.length <= 17 && estacoes.has(a.estacao) && mundos.some(w => w.n === a.mundo), `${a.id}: id, estação ou mundo`);
  assert.equal(a.passos, m.passos.length, `${a.id}: passos no índice`);
  assert.deepEqual(a.titulo, m.titulo, `${a.id}: título no índice`);
  bilingue(a, a.id); bilingue(m, a.id);
  assert.ok(ex.length >= 3 && ex.length <= 6, `${a.id}: ${ex.length} exercícios`);
  assert.ok(m.passos.at(-1).transf && m.passos.at(-1).tipo === 'sql', `${a.id}: termina construindo, sem copiar`);
  assert.ok(!slugs.has(m.seo.slug), `${a.id}: endereço repetido`); slugs.add(m.seo.slug);
  for (const [i, p] of m.passos.entries()) {
    const onde = `${a.id} ${i}`;
    if (['fala', 'ideia'].includes(p.tipo)) continue;
    assert.equal(p.dicas.length, p.tipo === 'sql' ? 2 : 3, `${onde}: dicas em três degraus (no código, a terceira é a solução)`);
    if (p.opcoes) { assert.equal(p.opcoes.filter(o => o.ok).length, 1, onde); assert.ok(p.opcoes.every(o => o.fb), `${onde}: retorno por opção`); }
    if (p.tipo === 'marcar') assert.ok(p.certas.length && p.certas.every(c => p.linhas[c]), onde);
    if (p.tipo === 'classificar') assert.ok(p.itens.every(x => p.categorias.some(c => c.id === x.cat)), onde);
    if (p.tipo === 'sql') for (const v of p.provas) assert.ok(v.nome && v.falha && v.roteiro.some(x => x.roda || x.cai), `${onde}: prova sem nome, explicação ou execução`);
  }
}

// a ementa promete o que o jogo tem
{
  const ementa = new Function('window', `${le('js/ementa.js')};return window.EMENTA`)({}), textos = new Function('window', `${le('js/textos.js')};return window.TEXTOS`)({});
  assert.deepEqual(ementa.avancado.map(e => ({ arte: e.arte, nome: e.nome, tema: e.tema, missoes: e.missoes })), ESTACOES.map(e => ({ arte: e.arte, nome: e.nome, tema: e.tema, missoes: AVANCADAS.filter(m => m.estacao === e.id).map(m => ({ mundo: m.mundo, titulo: m.titulo, resumo: m.resumo })) })), 'ementa e índice do avançado');
  for (const l of ['pt', 'en']) assert.ok([AVANCADAS.length, exercicios, deCodigo].every(n => new RegExp(`\\b${n}\\b`).test(textos[l].avSub)), `ementa (${l}): contagens do avançado`);
}

// ---------- 5. progresso à parte ----------
{
  const guarda = new Map();
  globalThis.localStorage = { getItem: k => guarda.get(k) ?? null, setItem: (k, v) => guarda.set(k, String(v)), removeItem: k => guarda.delete(k) };
  const completo = { v: 1, liberado: 11, missoes: Object.fromEntries(ordem.map(id => [id, { passo: 0, etapas: {}, concluida: true, concluidaEm: 1 }])) };
  guarda.set('beaver-flow:v1', JSON.stringify(completo)); // estado antigo, sem o campo
  const E = await import('../js/jogo/estado.js'), J = await import('../js/jogo/jornada.js'), Q = await import('../js/jogo/conquistas.js');
  E.carregar();
  const conteudoCurso = Object.fromEntries(ordem.map(id => [id, JSON.parse(le(`conteudo/missoes/${id}.json`))]));
  const C = { mundos, ordem, missoes: conteudoCurso };
  const selos = () => Q.idsGanhas(C, E.estado()).filter(x => x !== 'nivel-avancado').sort();
  assert.deepEqual(E.estado().avancado, {}, 'estado antigo carrega com o campo vazio');
  assert.ok(ordem.every(id => E.estado().missoes[id].concluida));
  const antes = selos();
  assert.ok(AVANCADAS.every(a => J.avancadaAberta(C, a)), 'curso completo abre tudo');
  for (const id of IDS_AVANCADAS) E.concluirMissao(id);
  assert.equal(Object.keys(E.estado().missoes).length, ordem.length, 'a contagem do certificado não muda');
  assert.equal(Object.keys(E.estado().avancado).length, AVANCADAS.length);
  assert.deepEqual(selos(), antes, 'os selos do curso não mudam');
  assert.ok(Q.idsGanhas(C, E.estado()).includes('nivel-avancado'));
  assert.equal(J.proximaMissao(C), null, 'nenhuma avançada vira a próxima do curso');
  // nuvem antiga (sem o campo) não apaga o avançado do aparelho; aparelho limpo recebe o avançado da nuvem
  const nuvem = JSON.parse(JSON.stringify(E.progresso()));
  E.juntarProgresso({ ...nuvem, avancado: undefined });
  assert.equal(Object.values(E.estado().avancado).filter(m => m.concluida).length, AVANCADAS.length);
  E.limparProgresso();
  assert.equal(Object.keys(E.estado().avancado).length, 0);
  E.concluirMissao(IDS_AVANCADAS[0]); delete nuvem.avancado[IDS_AVANCADAS[0]];
  E.juntarProgresso(nuvem);
  assert.equal(Object.values(E.estado().avancado).filter(m => m.concluida).length, AVANCADAS.length, 'a união soma os dois lados');
}
const nCodigo = Math.round(deCodigo / exercicios * 100);
assert.ok(nCodigo >= 55, 'a maioria dos exercícios é de código');
console.log(`nível avançado ok: ${AVANCADAS.length} missões, ${exercicios} exercícios (${deCodigo} de código, ${nCodigo}%), ${provas} provas executadas, ${barrados} erros típicos barrados, ${OUTRAS.length} respostas alternativas aceitas`);
