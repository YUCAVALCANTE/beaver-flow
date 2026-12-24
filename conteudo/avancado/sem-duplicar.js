import { t, roda, tab, cod } from './_base.js';

const ESQ_B = `CREATE TABLE bronze_leituras (id_leitura TEXT, id_casa TEXT, litros INTEGER, versao INTEGER, arquivo TEXT);
INSERT INTO bronze_leituras VALUES
 ('L1','C1',120,1,'a.json'), ('L2','C2',900,1,'a.json'), ('L3','C3',150,1,'a.json'),
 ('L2','C2',90,2,'b.json'), ('L1','C1',120,1,'b.json');`;
const ESQ_L = `CREATE TABLE silver_leituras (id_leitura TEXT PRIMARY KEY, id_casa TEXT, litros INTEGER, versao INTEGER);
CREATE TABLE lote (id_leitura TEXT, id_casa TEXT, litros INTEGER, versao INTEGER);
INSERT INTO silver_leituras VALUES ('L1','C1',120,1), ('L2','C2',900,1);
INSERT INTO lote VALUES ('L2','C2',90,2), ('L3','C3',150,1);`;
const VE = 'SELECT id_leitura, id_casa, litros, versao FROM silver_leituras';
const ESQ_CDC = `CREATE TABLE cdc_casas (lsn INTEGER, op TEXT, id_casa TEXT, nome TEXT, bairro TEXT);
CREATE TABLE silver_casas (id_casa TEXT PRIMARY KEY, nome TEXT, bairro TEXT, lsn INTEGER, apagada INTEGER NOT NULL);
INSERT INTO cdc_casas VALUES (101,'I','C1','Ana','Ribeira'), (102,'I','C2','Bento','Ponte'), (103,'U','C1','Ana','Ilha'), (104,'I','C3','Caio','Ponte');`;
const VE_CDC = 'SELECT id_casa, nome, bairro, lsn, apagada FROM silver_casas';

export default {
  id: 'sem-duplicar', mundo: 4, estacao: 'comportas', quem: 'brook',
  titulo: t('Atualizar sem duplicar', 'Update without duplicating'),
  resumo: t('Deduplicação com janela, upsert que aguenta repetição e o diário de mudanças (CDC).', 'Deduplication with window functions, an upsert that survives repeats and the change log (CDC).'),
  seo: { slug: 'upsert-merge-deduplicacao-cdc', titulo: t('Upsert, MERGE, deduplicação com ROW_NUMBER e CDC: aula avançada', 'Upsert, MERGE, ROW_NUMBER deduplication and CDC: advanced lesson') },
  passos: [
    { tipo: 'fala', quem: 'brook', texto: t('O Bronze guarda tudo o que chegou, inclusive a mesma leitura três vezes. O Silver promete uma linha por leitura, na versão certa. Entre os dois mora o script mais importante desta barragem.', 'Bronze keeps everything that arrived, including the same reading three times. Silver promises one row per reading, in the right version. Between them lives the most important script of this dam.') },
    { tipo: 'ideia', quem: 'brook', titulo: t('Escolher uma por chave, sempre a mesma', 'Pick one per key, always the same one'),
      texto: t('No Mole.sql você conheceu as funções de janela. Aqui elas viram ferramenta de limpeza: numere as versões de cada chave da melhor para a pior e fique com a número 1.', 'In Mole.sql you met window functions. Here they become a cleaning tool: number the versions of each key from best to worst and keep number 1.'),
      mais: [
        cod(`SELECT id_leitura, litros, versao, arquivo,
       ROW_NUMBER() OVER (
         PARTITION BY id_leitura           -- um grupo por leitura
         ORDER BY versao DESC, arquivo DESC -- a melhor primeiro
       ) AS n
FROM bronze_leituras;`),
        tab(['id_leitura', 'litros', 'versao', 'arquivo', 'n'], [['L1', 120, 1, 'b.json', 1], ['L1', 120, 1, 'a.json', 2], ['L2', 90, 2, 'b.json', 1], ['L2', 900, 1, 'a.json', 2]]),
        t('Por que dois critérios no ORDER BY? Se duas linhas empatam em versao, o banco pode numerar como quiser, e a escolha muda de uma rodada para a outra. O desempate por uma coluna que nunca empata dentro do grupo deixa o resultado repetível. SELECT DISTINCT não serve aqui: ele só junta linhas idênticas em todas as colunas.', 'Why two criteria in ORDER BY? If two rows tie on versao, the database may number them however it likes, and the choice changes from one run to the next. Breaking the tie with a column that never ties inside the group makes the result repeatable. SELECT DISTINCT does not work here: it only merges rows identical in every column.'),
      ] },
    { tipo: 'sql', modo: 'consulta', quem: 'brook', pergunta: t('Devolva uma linha por leitura (id_leitura, id_casa, litros): vale a maior `versao`; no empate, o arquivo de nome maior.', 'Return one row per reading (id_leitura, id_casa, litros): the highest `versao` wins; on a tie, the file with the greater name.'),
      esquema: ESQ_B, arquivos: [{ nome: 'uma_por_leitura.sql', inicial: 'SELECT id_leitura, id_casa, litros\nFROM bronze_leituras;', solucao: `SELECT id_leitura, id_casa, litros
FROM (
  SELECT *, ROW_NUMBER() OVER (
    PARTITION BY id_leitura ORDER BY versao DESC, arquivo DESC
  ) AS n
  FROM bronze_leituras
)
WHERE n = 1;` }],
      provas: [
        { nome: t('Reenvio e correção', 'Resend and correction'), roteiro: [roda()], falha: t('São três leituras: L1, L2 e L3. A L2 vale 90, a versão 2.', 'There are three readings: L1, L2 and L3. L2 is worth 90, version 2.') },
        { nome: t('Empate de versão', 'Version tie'), roteiro: ["INSERT INTO bronze_leituras VALUES ('L3','C3',155,1,'c.json'), ('L3','C3',140,1,'b.json')", roda()], falha: t('A L3 veio três vezes com a versão 1 e valores diferentes. O desempate combinado é o arquivo de nome maior: c.json, 155.', 'L3 came three times with version 1 and different values. The agreed tiebreak is the file with the greater name: c.json, 155.') },
        { nome: t('A correção chegou antes', 'The correction arrived first'), roteiro: ["DELETE FROM bronze_leituras; INSERT INTO bronze_leituras VALUES ('L9','C1',50,3,'a.json'), ('L9','C1',70,2,'z.json'), ('L10','C2',80,10,'a.json'), ('L10','C2',85,9,'b.json')", roda()], falha: t('A ordem de chegada não importa: quem manda é a versao, e como número (10 é maior que 9).', 'Arrival order does not matter: versao rules, as a number (10 is greater than 9).') },
      ],
      fb: t('Uma linha por chave, com uma escolha que se repete em qualquer rodada. Em Snowflake, BigQuery e DuckDB, QUALIFY n = 1 faz esse filtro sem a subconsulta.', 'One row per key, with a choice that repeats on every run. In Snowflake, BigQuery and DuckDB, QUALIFY n = 1 does this filter without the subquery.'),
      dicas: [t('Numere dentro de cada id_leitura e filtre a número 1 numa consulta de fora.', 'Number inside each id_leitura and filter number 1 in an outer query.'), t('O WHERE não enxerga a função de janela no mesmo nível: use subconsulta ou CTE.', 'WHERE cannot see the window function at the same level: use a subquery or a CTE.')] },
    { tipo: 'ideia', quem: 'brook', titulo: t('Upsert: insere o novo, atualiza o que já existe', 'Upsert: insert what is new, update what exists'),
      texto: t('Anexar (INSERT puro) duplica quando o lote volta. Apagar tudo e recarregar é caro. O upsert olha a chave: se não existe, insere; se existe, atualiza. No SQLite e no PostgreSQL ele se escreve com ON CONFLICT.', 'Appending (plain INSERT) duplicates when the batch comes back. Deleting everything and reloading is expensive. The upsert looks at the key: if it does not exist, insert; if it does, update. In SQLite and PostgreSQL it is written with ON CONFLICT.'),
      mais: [
        cod(`INSERT INTO casas (id_casa, bairro)
SELECT id_casa, bairro FROM lote_casas
WHERE true                      -- o SQLite exige um WHERE aqui
ON CONFLICT (id_casa) DO UPDATE
SET bairro = excluded.bairro;   -- excluded = a linha que chegou`),
        cod(`MERGE INTO casas AS c
USING lote_casas AS l ON c.id_casa = l.id_casa
WHEN MATCHED THEN UPDATE SET bairro = l.bairro
WHEN NOT MATCHED THEN INSERT (id_casa, bairro) VALUES (l.id_casa, l.bairro);`, t('O mesmo em MERGE, como em BigQuery, Snowflake, Databricks e PostgreSQL 15 ou mais novo', 'The same with MERGE, as in BigQuery, Snowflake, Databricks and PostgreSQL 15 or later')),
        t('Quando a mesma chave vem duas vezes no lote, o MERGE costuma parar com erro, e o ON CONFLICT do SQLite fica com a última que passar, sem avisar. Por isso a ordem é sempre a mesma: deduplicar o lote e só depois gravar.', 'When the same key comes twice in the batch, MERGE usually stops with an error, and SQLite\'s ON CONFLICT keeps whichever passes last, without telling you. That is why the order is always the same: deduplicate the batch, then write.'),
      ] },
    { tipo: 'previsao', quem: 'beaver', pergunta: t('O Silver tem 5 leituras (L1 a L5). Chega um lote com L4, L5 e L6, e por engano ele é gravado três vezes seguidas com upsert. Quantas linhas o Silver tem no fim?', 'Silver has 5 readings (L1 to L5). A batch arrives with L4, L5 and L6, and by mistake it is written three times in a row with an upsert. How many rows does Silver have at the end?'),
      resposta: 6, fb: t('L1 a L6. Gravar três vezes deu o mesmo que gravar uma: isso é idempotência. Com INSERT puro seriam 5 + 9 = 14 linhas.', 'L1 to L6. Writing three times gave the same as writing once: that is idempotence. With plain INSERT it would be 5 + 9 = 14 rows.'),
      dicas: [t('Quais chaves do lote já existem?', 'Which keys in the batch already exist?'), t('Só a L6 é nova. Nas outras vezes, ela também já existe.', 'Only L6 is new. On the other passes, it already exists too.'), t('6.', '6.')] },
    { tipo: 'sql', quem: 'brook', pergunta: t('Grave o lote no Silver com upsert. O lote pode trazer a mesma leitura mais de uma vez, e um lote velho pode ser entregue depois do novo: versão antiga nunca passa por cima da mais nova.', 'Write the batch into Silver with an upsert. The batch may bring the same reading more than once, and an old batch may be delivered after the new one: an old version never overwrites a newer one.'),
      esquema: ESQ_L, arquivos: [{ nome: 'upsert.sql', inicial: `INSERT INTO silver_leituras (id_leitura, id_casa, litros, versao)
SELECT id_leitura, id_casa, litros, versao
FROM lote;`, solucao: `INSERT INTO silver_leituras (id_leitura, id_casa, litros, versao)
SELECT id_leitura, id_casa, litros, versao
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY id_leitura ORDER BY versao DESC) AS n
  FROM lote
)
WHERE n = 1
ON CONFLICT (id_leitura) DO UPDATE
SET id_casa = excluded.id_casa,
    litros  = excluded.litros,
    versao  = excluded.versao
WHERE excluded.versao > silver_leituras.versao;` }],
      provas: [
        { nome: t('Uma correção e uma nova', 'One correction and one new'), roteiro: [roda()], consulta: VE, falha: t('A L2 passa a valer 90 na versão 2, a L3 entra e a L1 fica como estava.', 'L2 becomes 90 at version 2, L3 comes in and L1 stays as it was.') },
        { nome: t('O mesmo lote três vezes', 'The same batch three times'), roteiro: [roda(), roda(), roda()], consulta: VE, falha: t('O lote foi entregue três vezes, e o Silver precisa ficar igual à primeira.', 'The batch was delivered three times, and Silver must stay as after the first.') },
        { nome: t('Lote velho entregue depois', 'Old batch delivered later'), roteiro: [roda(), "DELETE FROM lote; INSERT INTO lote VALUES ('L2','C2',900,1), ('L4','C4',60,1)", roda()], consulta: VE, falha: t('Chegou de novo a versão 1 da L2, com 900. O Silver já tinha a versão 2, com 90, e não pode voltar. Falta uma condição no DO UPDATE.', 'Version 1 of L2 arrived again, with 900. Silver already had version 2, with 90, and must not go back. A condition is missing in DO UPDATE.') },
        { nome: t('Chave repetida dentro do lote', 'Repeated key inside the batch'), roteiro: ["DELETE FROM lote; INSERT INTO lote VALUES ('L8','C8',33,3), ('L8','C8',22,2), ('L1','C1',125,5), ('L1','C1',121,2)", roda()], consulta: VE, falha: t('O mesmo lote trouxe duas versões da L8 e da L1. Fica a maior versao, seja qual for a ordem em que vierem.', 'The same batch brought two versions of L8 and L1. The highest versao stays, whatever order they come in.') },
      ],
      fb: t('Esse script aguenta reenvio, correção e entrega fora de ordem. O WHERE no fim do DO UPDATE é a peça que mais falta nos pipelines de verdade.', 'This script survives resends, corrections and out-of-order delivery. The WHERE at the end of DO UPDATE is the piece most often missing in real pipelines.'),
      dicas: [t('Três partes: uma linha por chave no lote, ON CONFLICT (id_leitura) DO UPDATE e uma condição de versão.', 'Three parts: one row per key in the batch, ON CONFLICT (id_leitura) DO UPDATE and a version condition.'), t('Depois do SET cabe um WHERE que compara excluded.versao com silver_leituras.versao.', 'After SET you can add a WHERE comparing excluded.versao with silver_leituras.versao.')] },
    { tipo: 'sql', transf: true, quem: 'reed', pergunta: t('Aplique o diário de mudanças do cadastro (cdc_casas) em silver_casas. `op` é I, U ou D; `lsn` é a ordem de confirmação. Exclusão marca `apagada` = 1 e limpa nome e bairro. O diário inteiro é relido a cada rodada, e pedaços podem chegar atrasados.', 'Apply the house list change log (cdc_casas) to silver_casas. `op` is I, U or D; `lsn` is the commit order. A delete sets `apagada` = 1 and clears `nome` and `bairro`. The whole log is reread on each run, and pieces may arrive late.'),
      esquema: ESQ_CDC, arquivos: [{ nome: 'aplicar_cdc.sql', inicial: t('-- num evento D, nome e bairro já vêm vazios (NULL)\n', '-- in a D event, nome and bairro already come empty (NULL)\n'), solucao: `INSERT INTO silver_casas (id_casa, nome, bairro, lsn, apagada)
SELECT id_casa, nome, bairro, lsn, op = 'D'
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY id_casa ORDER BY lsn DESC) AS n
  FROM cdc_casas
)
WHERE n = 1
ON CONFLICT (id_casa) DO UPDATE
SET nome = excluded.nome, bairro = excluded.bairro,
    lsn = excluded.lsn, apagada = excluded.apagada
WHERE excluded.lsn > silver_casas.lsn;` }],
      provas: [
        { nome: t('Inclusões e uma alteração', 'Inserts and one update'), roteiro: [roda()], consulta: VE_CDC, falha: t('A C1 entrou na Ribeira e mudou para a Ilha: vale o maior lsn, 103. Todas com apagada = 0.', 'C1 came in at Ribeira and moved to the Island: the highest lsn wins, 103. All with apagada = 0.') },
        { nome: t('Exclusão no diário', 'Delete in the log'), roteiro: [roda(), "INSERT INTO cdc_casas VALUES (110,'D','C2',NULL,NULL)", roda(), roda()], consulta: VE_CDC, falha: t('A C2 pediu para sair. Ela vira apagada = 1, sem nome e sem bairro, com o lsn 110. Remover a linha parece igual, mas apaga a memória de que ela foi excluída.', 'C2 asked to leave. It becomes apagada = 1, with no name or neighbourhood, at lsn 110. Removing the row looks the same but erases the memory that it was deleted.') },
        { nome: t('Alteração antiga depois da exclusão', 'Old update after the delete'), roteiro: ["INSERT INTO cdc_casas VALUES (110,'D','C2',NULL,NULL)", roda(), "DELETE FROM cdc_casas; INSERT INTO cdc_casas VALUES (105,'U','C2','Bento','Ilha')", roda()], consulta: VE_CDC, falha: t('Um pedaço velho do diário (lsn 105) chegou depois da exclusão (lsn 110) e a C2 ressuscitou, com nome e tudo. A marca de exclusão existe para barrar isso.', 'An old piece of the log (lsn 105) arrived after the delete (lsn 110) and C2 came back to life, name and all. The delete marker exists to block that.') },
        { nome: t('A casa voltou', 'The house came back'), roteiro: ["INSERT INTO cdc_casas VALUES (110,'D','C2',NULL,NULL)", roda(), "INSERT INTO cdc_casas VALUES (120,'I','C2','Berta','Ribeira'), (118,'U','C3','Caio','Ilha')", roda()], consulta: VE_CDC, falha: t('A C2 foi excluída no 110 e cadastrada de novo no 120, com outra moradora. Ela volta com apagada = 0.', 'C2 was deleted at 110 and registered again at 120, with another resident. It comes back with apagada = 0.') },
      ],
      fb: t('Você aplicou um diário de mudanças como fazem as ferramentas de CDC. A linha marcada como excluída (tombstone) guarda só o necessário: a chave e a ordem. O dado pessoal saiu.', 'You applied a change log the way CDC tools do. The row marked as deleted (a tombstone) keeps only what is needed: the key and the order. The personal data is gone.'),
      dicas: [t('É o mesmo desenho do exercício anterior, com lsn no papel da versao.', 'It is the same design as the previous exercise, with lsn playing the role of versao.'), t('A comparação op = \'D\' devolve 1 ou 0: serve direto como apagada. Não filtre os D: eles são gravados.', 'The comparison op = \'D\' returns 1 or 0: it works directly as apagada. Do not filter out the D events: they are stored.')] },
  ],
};
