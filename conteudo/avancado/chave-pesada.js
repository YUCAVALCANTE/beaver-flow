import { t, roda, tab, cod } from './_base.js';

// n leituras da mesma bacia, com ids em sequência
const enche = (bacia, de, ate) => `INSERT INTO leituras WITH RECURSIVE n(i) AS (SELECT ${de} UNION ALL SELECT i + 1 FROM n WHERE i < ${ate}) SELECT i, ${bacia}, 10 + i % 7 FROM n;`;
const TAB_L = 'CREATE TABLE leituras (id_leitura INTEGER PRIMARY KEY, id_bacia TEXT, litros INTEGER);\n';
const ESQ = `${TAB_L}${enche("'B1'", 1, 60)}${enche("'B2'", 101, 105)}${enche("'B3'", 201, 204)}${enche("'B4'", 301, 306)}${enche("'B5'", 401, 405)}`;
const ESQ_A = `${ESQ}
CREATE TABLE parcial (id_bacia TEXT, sal INTEGER, soma INTEGER, n INTEGER, PRIMARY KEY (id_bacia, sal));
CREATE TABLE media_bacia (id_bacia TEXT PRIMARY KEY, media REAL);`;
const VE_A = `SELECT 'parcial' AS onde, id_bacia, sal, soma, n FROM parcial
UNION ALL SELECT 'media', id_bacia, NULL, media, NULL FROM media_bacia`;
const ESQ_J = `${ESQ}
CREATE TABLE bacias (id_bacia TEXT PRIMARY KEY, nome TEXT);
CREATE TABLE pesadas (id_bacia TEXT PRIMARY KEY);
CREATE TABLE lado_fato (id_leitura INTEGER PRIMARY KEY, id_bacia TEXT, sal INTEGER, litros INTEGER);
CREATE TABLE lado_dim (id_bacia TEXT, sal INTEGER, nome TEXT, PRIMARY KEY (id_bacia, sal));
CREATE TABLE por_nome (nome TEXT PRIMARY KEY, litros INTEGER);
INSERT INTO bacias VALUES ('B1','Rio Grande'), ('B2','Ribeira'), ('B3','Ponte'), ('B4','Ilha'), ('B5','Ponte');
INSERT INTO pesadas VALUES ('B1');`;
const VE_J = `SELECT 'fato' AS onde, id_bacia AS a, sal AS b, COUNT(*) AS n FROM lado_fato GROUP BY id_bacia, sal
UNION ALL SELECT 'dim', id_bacia, sal, 1 FROM lado_dim
UNION ALL SELECT 'total', nome, NULL, litros FROM por_nome`;

export default {
  id: 'chave-pesada', mundo: 8, estacao: 'cais', quem: 'beaver',
  titulo: t('A chave que pesa demais', 'The key that weighs too much'),
  resumo: t('Shuffle, desequilíbrio entre partições, agregação em duas fases e junção com sal.', 'Shuffle, partition skew, two-phase aggregation and salted joins.'),
  seo: { slug: 'data-skew-shuffle-salting-spark', titulo: t('Data skew, shuffle e salting em Spark: aula avançada', 'Data skew, shuffle and salting in Spark: advanced lesson') },
  passos: [
    { tipo: 'fala', quem: 'beaver', texto: t('Aluguei vinte barcaças para levar as leituras. Dezenove voltaram em um minuto. A última levou quarenta, porque toda a água do Rio Grande foi parar nela.', 'I hired twenty barges to carry the readings. Nineteen came back in a minute. The last took forty, because all the water of the Rio Grande ended up in it.') },
    { tipo: 'ideia', quem: 'beaver', titulo: t('Shuffle: cada chave no seu barco', 'Shuffle: each key in its boat'),
      texto: t('Para somar por bacia ou juntar duas tabelas grandes, um motor como o Spark precisa pôr todas as linhas da mesma chave na mesma máquina. Ele faz uma conta com a chave e manda a linha pela rede. Isso é o shuffle, e costuma ser a parte cara do trabalho.', 'To sum by basin or join two large tables, an engine such as Spark must put every row with the same key on the same machine. It runs a calculation on the key and sends the row over the network. That is the shuffle, usually the expensive part of the job.'),
      mais: [
        tab([t('tarefa', 'task'), t('linhas', 'rows'), t('tempo', 'time')], [['1', '184.000', '55 s'], ['2', '179.000', '52 s'], ['7', '6.690.000', '39 min'], ['20', '188.000', '56 s']], t('O sinal na tela do Spark: a mediana é de segundos e o máximo é de minutos. Valores simulados.', 'The sign in the Spark UI: the median is seconds and the maximum is minutes. Simulated values.')),
        t('O estágio só acaba quando a última tarefa acaba. Dobrar as máquinas não ajuda: a chave pesada continua inteira numa só. Isso se chama skew, ou desequilíbrio. Um suspeito comum é o vazio: se 30% das linhas têm chave NULL, todas vão juntas.', 'The stage only ends when the last task ends. Doubling the machines does not help: the heavy key stays whole on one of them. This is called skew. A common suspect is the empty value: if 30% of the rows have a NULL key, they all go together.'),
        t('Três saídas, da mais simples à mais trabalhosa. Se um lado da junção é pequeno, mande uma cópia dele para todas as máquinas (broadcast) e não há shuffle do lado grande. Se é soma, faça em duas fases: parcial em cada pedaço, final depois. Se é junção de dois lados grandes, espalhe a chave pesada com um sal, um número a mais na chave. O Spark 3.2 em diante já tenta dividir partições pesadas em junções sozinho (AQE), e nem sempre basta.', 'Three ways out, from simplest to hardest. If one side of the join is small, send a copy of it to every machine (broadcast) and the large side is not shuffled. If it is a sum, do it in two phases: partial in each piece, final afterwards. If it joins two large sides, spread the heavy key with a salt, an extra number in the key. Spark 3.2 and later already tries to split heavy join partitions by itself (AQE), and it is not always enough.'),
      ] },
    { tipo: 'previsao', quem: 'beaver', pergunta: t('São 10.000.000 de linhas e 65% delas têm a mesma chave. O trabalho usa 20 tarefas e agrupa por essa chave, sem soma parcial antes. Quantas linhas, no mínimo, a tarefa mais pesada processa?', 'There are 10,000,000 rows and 65% of them have the same key. The job uses 20 tasks and groups by that key, with no partial sum before. How many rows, at least, does the heaviest task process?'),
      resposta: 6500000, fb: t('6.500.000, contra 500.000 se tudo fosse equilibrado: 13 vezes mais. Com 40 tarefas continuariam sendo 6,5 milhões numa só. O tempo do estágio é o tempo dela.', '6,500,000, against 500,000 if all were balanced: 13 times more. With 40 tasks it would still be 6.5 million in a single one. The stage takes as long as that task.'),
      dicas: [t('Linhas com a mesma chave podem ficar em tarefas diferentes?', 'Can rows with the same key sit in different tasks?'), t('65% de 10 milhões.', '65% of 10 million.'), t('6.500.000.', '6,500,000.')] },
    { tipo: 'sql', modo: 'consulta', quem: 'brook', pergunta: t('Ache as chaves pesadas: as que têm mais de 3 vezes a média de linhas por chave. Colunas: id_bacia, linhas, parte (percentual do total, sem arredondar). O vazio também é uma chave.', 'Find the heavy keys: those with more than 3 times the average rows per key. Columns: id_bacia, linhas, parte (percentage of the total, unrounded). Empty is a key too.'),
      esquema: ESQ, arquivos: [{ nome: 'pesadas.sql', inicial: `SELECT id_bacia, COUNT(id_bacia) AS linhas
FROM leituras
GROUP BY id_bacia
ORDER BY linhas DESC
LIMIT 1;`, solucao: `WITH por_chave AS (
  SELECT id_bacia, COUNT(*) AS linhas FROM leituras GROUP BY id_bacia
)
SELECT id_bacia, linhas, 100.0 * linhas / (SELECT SUM(linhas) FROM por_chave) AS parte
FROM por_chave
WHERE linhas > 3 * (SELECT AVG(linhas) FROM por_chave);` }],
      provas: [
        { nome: t('Uma bacia domina', 'One basin dominates'), roteiro: [roda()], falha: t('São 80 linhas em 5 chaves: média 16, limite 48. Só a B1 passa, com 60 linhas, 75% do total.', 'There are 80 rows in 5 keys: average 16, limit 48. Only B1 passes, with 60 rows, 75% of the total.') },
        { nome: t('Ninguém pesa', 'No heavy key'), roteiro: ["DELETE FROM leituras WHERE id_leitura BETWEEN 7 AND 60", roda()], falha: t('Agora as chaves são parecidas e a resposta é vazia. A maior nem sempre é pesada.', 'Now the keys are similar and the answer is empty. The largest is not always heavy.') },
        { nome: t('A chave vazia', 'The empty key'), roteiro: [`${enche('NULL', 1001, 1200)}`, roda()], falha: t('Entraram 200 linhas sem bacia: elas são a chave mais pesada de todas. COUNT(id_bacia) não conta NULL.', '200 rows with no basin came in: they are the heaviest key of all. COUNT(id_bacia) does not count NULL.') },
      ],
      fb: t('Rode uma consulta assim antes de mexer em configuração. Se a chave pesada for o vazio, tire essas linhas da junção, já que NULL não casa com ninguém. Se era um LEFT JOIN, junte-as de volta no fim com UNION ALL, senão elas somem do resultado.', 'Run a query like this before touching configuration. If the heavy key is the empty one, take those rows out of the join, since NULL matches nobody. If it was a LEFT JOIN, add them back at the end with UNION ALL, or they vanish from the result.'),
      dicas: [t('Primeiro conte por chave. Depois compare cada contagem com a média das contagens.', 'First count per key. Then compare each count with the average of the counts.'), t('COUNT(*) conta também o grupo NULL. A média é AVG(linhas) sobre a CTE.', 'COUNT(*) counts the NULL group too. The average is AVG(linhas) over the CTE.')] },
    { tipo: 'sql', quem: 'beaver', pergunta: t('Calcule a média de litros por bacia em duas fases. Fase 1, tabela `parcial`: `soma` e `n` por (id_bacia, `sal`), com `sal` = id_leitura % 4. Fase 2, media_bacia, usando só a parcial. As tabelas começam vazias a cada rodada.', 'Compute the average litres per basin in two phases. Phase 1, table `parcial`: `soma` and `n` per (id_bacia, `sal`), with `sal` = id_leitura % 4. Phase 2, media_bacia, using only `parcial`. Both tables start empty on each run.'),
      esquema: ESQ_A, arquivos: [{ nome: 'duas_fases.sql', inicial: `DELETE FROM parcial;
DELETE FROM media_bacia;

INSERT INTO parcial
SELECT id_bacia, 0, SUM(litros), COUNT(*)
FROM leituras
GROUP BY id_bacia;

INSERT INTO media_bacia
SELECT id_bacia, AVG(soma / n)
FROM parcial
GROUP BY id_bacia;`, solucao: `DELETE FROM parcial;
DELETE FROM media_bacia;

INSERT INTO parcial
SELECT id_bacia, id_leitura % 4, SUM(litros), COUNT(*)
FROM leituras
GROUP BY id_bacia, id_leitura % 4;

INSERT INTO media_bacia
SELECT id_bacia, 1.0 * SUM(soma) / SUM(n)
FROM parcial
GROUP BY id_bacia;` }],
      provas: [
        { nome: t('Pedaços de tamanho diferente', 'Pieces of different sizes'), roteiro: [roda()], consulta: VE_A, falha: t('A B2 tem 5 leituras em 4 pedaços: um tem 2, os outros têm 1. Média das médias dá peso igual a pedaços desiguais. Carregue soma e n, e divida só no fim, sem perder as casas decimais.', 'B2 has 5 readings in 4 pieces: one has 2, the others 1. An average of averages gives equal weight to unequal pieces. Carry soma and n, and divide only at the end, keeping the decimals.') },
        { nome: t('Um valor fora do comum', 'An unusual value'), roteiro: ["UPDATE leituras SET litros = 9000 WHERE id_leitura = 101", roda(), roda()], consulta: VE_A, falha: t('Com uma leitura de 9.000 litros o erro da média das médias aparece grande. Rodei duas vezes.', 'With a 9,000-litre reading the average-of-averages mistake shows up large. I ran it twice.') },
      ],
      fb: t('A B1 virou 4 grupos de 15 linhas, que cabem em 4 tarefas. Soma, contagem, mínimo e máximo aceitam duas fases. Mediana e contagem de distintos não: a contagem de distintos das partes não se soma. Para ela existem estruturas aproximadas, como a que está por trás de APPROX_COUNT_DISTINCT.', 'B1 became 4 groups of 15 rows, which fit in 4 tasks. Sum, count, minimum and maximum accept two phases. Median and distinct count do not: the distinct counts of the parts cannot be added. For that there are approximate structures, like the one behind APPROX_COUNT_DISTINCT.'),
      dicas: [t('O sal entra na chave da primeira fase. E o que a segunda fase precisa receber para calcular uma média exata?', 'The salt joins the key of the first phase. And what must the second phase receive to compute an exact average?'), t('GROUP BY id_bacia, id_leitura % 4. Depois 1.0 * SUM(soma) / SUM(n).', 'GROUP BY id_bacia, id_leitura % 4. Then 1.0 * SUM(soma) / SUM(n).')] },
    { tipo: 'escolha', quem: 'reed', pergunta: t('Junção de 2 bilhões de leituras com o cadastro de casas, 800 MB em Parquet. Cada máquina tem 4 GB de memória, divididos entre 4 tarefas ao mesmo tempo. Alguém propõe forçar o broadcast do cadastro. Qual a melhor resposta?', 'A join of 2 billion readings with the house list, 800 MB in Parquet. Each machine has 4 GB of memory, shared by 4 tasks at once. Someone suggests forcing a broadcast of the house list. What is the best answer?'),
      opcoes: [
        { texto: t('Pode forçar: 800 MB é bem menos que 4 GB, então a cópia cabe com folga em cada máquina, mesmo com 4 tarefas', 'Go ahead: 800 MB is well below 4 GB, so the copy fits comfortably on each machine, even with 4 tasks'), ok: false, fb: t('800 MB é o tamanho comprimido no disco. Aberto na memória, como tabela de busca, pode passar de 3 GB, e ainda há 4 tarefas usando a mesma memória.', '800 MB is the compressed size on disk. Opened in memory as a lookup table it may exceed 3 GB, and 4 tasks are still using the same memory.') },
        { texto: t('Primeiro reduzir o cadastro às 2 colunas e às casas usadas, medir de novo e só então decidir pelo broadcast', 'First cut the list to the 2 columns and the houses in use, measure again and only then decide on the broadcast'), ok: true, fb: t('Isso. Com id e bairro só, os 800 MB podem virar 40. O limite automático do Spark é de 10 MB; passar dele por escolha exige medir o tamanho em memória.', 'Right. With only id and neighbourhood the 800 MB may become 40. Spark\'s automatic limit is 10 MB; going past it by choice calls for measuring the size in memory.') },
        { texto: t('Fazer o broadcast das leituras no lugar do cadastro, porque é nelas que está a chave pesada', 'Broadcast the readings instead of the house list, because the heavy key is in them'), ok: false, fb: t('Broadcast copia a tabela inteira para cada máquina: com 2 bilhões de linhas, nenhuma aguenta.', 'Broadcast copies the whole table to every machine: with 2 billion rows, none survives.') }],
      dicas: [t('800 MB onde: no disco ou na memória?', '800 MB where: on disk or in memory?'), t('A junção usa todas as colunas do cadastro?', 'Does the join use every column of the list?'), t('Reduzir, medir e então decidir.', 'Reduce, measure and then decide.')] },
    { tipo: 'sql', transf: true, quem: 'beaver', pergunta: t('Monte a junção com sal. lado_fato: cada leitura com sal = id_leitura % 4 se a bacia está em `pesadas`, 0 se não. lado_dim: a bacia pesada repetida com sal 0 a 3, as outras uma vez com sal 0. por_nome: litros por nome, juntando os dois lados por (id_bacia, sal). Bacia fora do cadastro não entra no total.', 'Build the salted join. lado_fato: each reading with sal = id_leitura % 4 if the basin is in `pesadas`, 0 otherwise. lado_dim: the heavy basin repeated with sal 0 to 3, the others once with sal 0. por_nome: litres per nome, joining both sides by (id_bacia, sal). Basins not in the list do not enter the total.'),
      esquema: ESQ_J, arquivos: [{ nome: 'juncao_com_sal.sql', inicial: `DELETE FROM lado_fato;
DELETE FROM lado_dim;
DELETE FROM por_nome;
`, solucao: `DELETE FROM lado_fato;
DELETE FROM lado_dim;
DELETE FROM por_nome;

INSERT INTO lado_fato
SELECT id_leitura, id_bacia,
       CASE WHEN id_bacia IN (SELECT id_bacia FROM pesadas) THEN id_leitura % 4 ELSE 0 END,
       litros
FROM leituras;

INSERT INTO lado_dim
WITH sais(sal) AS (VALUES (0), (1), (2), (3))
SELECT b.id_bacia, s.sal, b.nome
FROM bacias b CROSS JOIN sais s
WHERE s.sal = 0 OR b.id_bacia IN (SELECT id_bacia FROM pesadas);

INSERT INTO por_nome
SELECT d.nome, SUM(f.litros)
FROM lado_fato f
JOIN lado_dim d ON d.id_bacia = f.id_bacia AND d.sal = f.sal
GROUP BY d.nome;` }],
      provas: [
        { nome: t('Uma bacia pesada', 'One heavy basin'), roteiro: [roda()], consulta: VE_J, falha: t('A B1 se divide em 4 grupos de 15 leituras e aparece 4 vezes no lado_dim. As outras ficam com sal 0, uma vez. O total por nome precisa ser igual ao da junção simples.', 'B1 splits into 4 groups of 15 readings and shows 4 times in lado_dim. The others keep sal 0, once. The total per nome must equal that of the plain join.') },
        { nome: t('Duas pesadas, rodando duas vezes', 'Two heavy ones, run twice'), roteiro: [`${enche("'B3'", 2001, 2040)} INSERT INTO pesadas VALUES ('B3')`, roda(), roda()], consulta: VE_J, falha: t('A lista de pesadas mudou: agora B1 e B3. Leia a tabela pesadas, em vez de escrever B1 no código.', 'The heavy list changed: now B1 and B3. Read the pesadas table instead of writing B1 in the code.') },
        { nome: t('Bacia fora do cadastro', 'Basin not in the list'), roteiro: [`${enche("'B9'", 3001, 3003)}`, roda()], consulta: VE_J, falha: t('A B9 não está em bacias: ela aparece no lado_fato, com sal 0, e não entra no por_nome.', 'B9 is not in bacias: it shows in lado_fato, with sal 0, and does not enter por_nome.') },
      ],
      fb: t('A partição mais pesada caiu de 60 para 15 linhas, e o resultado é idêntico. O preço está no lado_dim: a bacia pesada foi copiada 4 vezes. Por isso só se põe sal em quem pesa, e o número de sais sai da conta de quanto falta para equilibrar.', 'The heaviest partition fell from 60 to 15 rows, and the result is identical. The price is in lado_dim: the heavy basin was copied 4 times. That is why you salt only what is heavy, and the number of salts comes from how far you are from balance.'),
      dicas: [t('Se a leitura recebe um sal de 0 a 3, o cadastro precisa ter uma linha esperando em cada sal.', 'If the reading gets a salt from 0 to 3, the list must have a row waiting at each salt.'), t('WITH sais(sal) AS (VALUES (0), (1), (2), (3)) e CROSS JOIN, ficando com sal = 0 ou bacia pesada. Junte pelas duas colunas.', 'WITH sais(sal) AS (VALUES (0), (1), (2), (3)) and CROSS JOIN, keeping sal = 0 or heavy basin. Join on both columns.')] },
  ],
};
