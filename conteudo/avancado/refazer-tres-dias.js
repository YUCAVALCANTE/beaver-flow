import { t, roda, tab, cod } from './_base.js';

const ESQ = `CREATE TABLE silver_leituras (id_leitura TEXT PRIMARY KEY, bairro TEXT, data TEXT, litros INTEGER);
CREATE TABLE gold_consumo (data TEXT, bairro TEXT, litros INTEGER, PRIMARY KEY (data, bairro));
INSERT INTO silver_leituras VALUES
 ('L1','Ribeira','2026-03-01',100), ('L2','Ponte','2026-03-01',80), ('L3','Ribeira','2026-03-02',110),
 ('L4','Ponte','2026-03-02',85), ('L5','Ilha','2026-03-02',40), ('L6','Ribeira','2026-03-03',120);`;
const VE = 'SELECT data, bairro, litros FROM gold_consumo';
const D = n => roda({ ds: `2026-03-0${n}` });

const ESQ_B = `CREATE TABLE bairros (bairro TEXT PRIMARY KEY);
CREATE TABLE silver_leituras (id_leitura TEXT PRIMARY KEY, bairro TEXT, data TEXT, litros INTEGER);
CREATE TABLE gold_diario (data TEXT, bairro TEXT, litros INTEGER, soma3 INTEGER, PRIMARY KEY (data, bairro));
CREATE TABLE pedido (de TEXT, ate TEXT);
INSERT INTO bairros VALUES ('Ribeira'), ('Ponte');
INSERT INTO silver_leituras VALUES
 ('L1','Ribeira','2026-03-01',100), ('L2','Ribeira','2026-03-02',110), ('L3','Ribeira','2026-03-03',120), ('L4','Ribeira','2026-03-05',90),
 ('L5','Ponte','2026-03-01',50), ('L6','Ponte','2026-03-04',60), ('L7','Ponte','2026-03-04',5);
INSERT INTO gold_diario VALUES ('2026-03-02','Ribeira',999,999), ('2026-03-03','Ribeira',0,0), ('2026-03-06','Ponte',7,7);
INSERT INTO pedido VALUES ('2026-03-03','2026-03-05');`;
const VE_B = 'SELECT data, bairro, litros, soma3 FROM gold_diario';

export default {
  id: 'refazer-tres-dias', mundo: 6, estacao: 'torre', quem: 'beaver',
  titulo: t('Refazer três dias', 'Redo three days'),
  resumo: t('Rodada parametrizada pela data, troca de partição inteira e backfill sem estragar o que já estava certo.', 'Runs parameterised by date, whole-partition replacement and backfill without breaking what was right.'),
  seo: { slug: 'backfill-reprocessamento-idempotente', titulo: t('Backfill e reprocessamento idempotente em SQL: aula avançada', 'Backfill and idempotent reprocessing in SQL: advanced lesson') },
  passos: [
    { tipo: 'fala', quem: 'beaver', texto: t('Descobrimos hoje que o medidor da Ilha mandou dado errado nos dias 1, 2 e 3. O Silver já foi corrigido. Apertei "rodar de novo" três vezes e consegui três cópias do dia de hoje.', 'Today we found that the Island meter sent wrong data on days 1, 2 and 3. Silver has been fixed. I pressed "run again" three times and got three copies of today.') },
    { tipo: 'ideia', quem: 'beaver', titulo: t('A rodada tem uma data, e ela não é hoje', 'The run has a date, and it is not today'),
      texto: t('Um pipeline que pergunta as horas ao relógio só sabe fazer hoje. Se a data vem de fora, a mesma rodada faz hoje, ontem ou o dia 2 de março. E se a rodada troca a partição inteira do seu dia, repetir não soma: substitui.', 'A pipeline that asks the clock only knows how to do today. If the date comes from outside, the same run does today, yesterday or 2 March. And if the run replaces the whole partition of its day, repeating does not add: it replaces.'),
      mais: [
        cod(`BEGIN;
DELETE FROM painel WHERE data = :ds;     -- esvazia a gaveta do dia
INSERT INTO painel
SELECT data, COUNT(*) FROM visitas
WHERE data = :ds                         -- a mesma data na leitura
GROUP BY data;
COMMIT;`, t('Troca de partição: a data aparece no DELETE e no SELECT', 'Partition replacement: the date appears in the DELETE and in the SELECT')),
        t('Por que não um upsert? Imagine que a Ilha tinha 40 litros no dia 2 e a correção mostrou que aquelas leituras eram de outro dia. O upsert atualiza os bairros que ainda existem e deixa a linha velha da Ilha lá, para sempre. Trocar a partição inteira também apaga o que deixou de existir.', 'Why not an upsert? Imagine the Island had 40 litres on day 2 and the correction showed those readings belonged to another day. The upsert updates the neighbourhoods that still exist and leaves the old Island row there forever. Replacing the whole partition also removes what no longer exists.'),
        t('Em tabelas Iceberg e Delta, o mesmo desenho aparece como INSERT OVERWRITE da partição. No BigQuery, como DELETE e INSERT do dia na mesma transação. Refazer uma faixa de dias antigos se chama backfill.', 'On Iceberg and Delta tables the same design appears as INSERT OVERWRITE of the partition. On BigQuery, as DELETE and INSERT of the day in the same transaction. Redoing a range of old days is called a backfill.'),
      ] },
    { tipo: 'previsao', quem: 'brook', pergunta: t('Só o dia 10 de março foi corrigido. O painel guarda, para cada dia, a soma daquele dia com os 6 anteriores. Hoje é dia 30. Quantos dias do painel precisam ser refeitos?', 'Only 10 March was corrected. The dashboard stores, for each day, the sum of that day and the 6 before it. Today is the 30th. How many days of the dashboard must be redone?'),
      resposta: 7, fb: t('Do dia 10 ao dia 16: todos esses têm o dia 10 dentro da sua janela de 7. O dia 17 soma do 11 ao 17 e está certo. Antes de um backfill, a pergunta é até onde a correção escorre rio abaixo.', 'Days 10 to 16: all of them have day 10 inside their 7-day window. Day 17 sums days 11 to 17 and is right. Before a backfill, the question is how far downstream the correction flows.'),
      dicas: [t('O dia 9 usa o dia 10? E o dia 11?', 'Does day 9 use day 10? And day 11?'), t('Procure o último dia cuja janela de 7 ainda alcança o dia 10.', 'Find the last day whose 7-day window still reaches day 10.'), t('7: do dia 10 ao 16.', '7: days 10 to 16.')] },
    { tipo: 'sql', quem: 'beaver', pergunta: t('Este script soma o Gold do dia, mas usa a tabela inteira e só acrescenta. Conserte: a rodada de :ds troca apenas o dia :ds, quantas vezes for preciso.', 'This script builds Gold for the day, but it uses the whole table and only appends. Fix it: the :ds run replaces only day :ds, as many times as needed.'),
      esquema: ESQ, arquivos: [{ nome: 'gold_do_dia.sql', inicial: `INSERT INTO gold_consumo
SELECT data, bairro, SUM(litros)
FROM silver_leituras
GROUP BY data, bairro;`, solucao: `BEGIN;
DELETE FROM gold_consumo WHERE data = :ds;
INSERT INTO gold_consumo
SELECT data, bairro, SUM(litros)
FROM silver_leituras
WHERE data = :ds
GROUP BY data, bairro;
COMMIT;` }],
      provas: [
        { nome: t('Só o dia pedido', 'Only the requested day'), roteiro: [D(2)], consulta: VE, falha: t('Pedi o dia 2 e o Gold ganhou outros dias. O SELECT também precisa da data.', 'I asked for day 2 and Gold got other days. The SELECT needs the date too.') },
        { nome: t('Três dias, um deles repetido', 'Three days, one of them repeated'), roteiro: [D(1), D(2), D(3), D(2), D(2)], consulta: VE, falha: t('Rodei os dias 1, 2 e 3 e repeti o 2 duas vezes. Os outros dias precisam continuar lá, e o 2 não pode dobrar.', 'I ran days 1, 2 and 3 and repeated 2 twice. The other days must remain, and 2 must not double.') },
        { nome: t('Bairro que sumiu na correção', 'Neighbourhood gone after the correction'), roteiro: [D(1), D(2), "DELETE FROM silver_leituras WHERE id_leitura = 'L5'; UPDATE silver_leituras SET litros = 200 WHERE id_leitura = 'L3'", D(2)], consulta: VE, falha: t('A leitura da Ilha no dia 2 era engano e saiu do Silver. A linha antiga da Ilha não pode sobrar no Gold: é o que um upsert deixaria.', 'The Island reading on day 2 was a mistake and left Silver. The old Island row must not remain in Gold: that is what an upsert would leave.') },
        { nome: t('Fora de ordem', 'Out of order'), roteiro: [D(3), D(1)], consulta: VE, falha: t('Num backfill o dia 3 pode rodar antes do 1. Um dia não pode mexer no outro.', 'In a backfill day 3 may run before day 1. One day must not touch another.') },
        { nome: t('Queda em cada comando', 'Crash at every command'), roteiro: [D(1), D(2), "UPDATE silver_leituras SET litros = 200 WHERE id_leitura = 'L3'", roda({ ds: '2026-03-02', cai: true })], tudoOuNada: true, consulta: VE, falha: t('A rodada morreu depois do DELETE e o dia 2 sumiu do painel. Com BEGIN e COMMIT, quem lê vê o dia velho ou o novo, nunca o vazio.', 'The run died after the DELETE and day 2 vanished from the dashboard. With BEGIN and COMMIT, readers see the old day or the new one, never an empty one.') },
      ],
      fb: t('Agora "rodar de novo" é seguro. Essa propriedade, idempotência por data, é a que deixa o orquestrador repetir, atrasar e paralelizar sem te acordar.', 'Now "run again" is safe. This property, idempotence by date, is what lets the orchestrator retry, delay and parallelise without waking you up.'),
      dicas: [t('Faltam duas coisas com :ds e uma em volta de tudo.', 'Two things with :ds are missing, and one around everything.'), t('DELETE do dia, INSERT só do dia, entre BEGIN e COMMIT.', 'DELETE the day, INSERT only that day, between BEGIN and COMMIT.')] },
    { tipo: 'previsao', quem: 'brook', pergunta: t('Uma tarefa leva 5 minutos até falhar. Ela tem 3 novas tentativas (retries=3), com 2 minutos de espera antes de cada uma. Quantos minutos do início até a falha definitiva, se todas falharem?', 'A task takes 5 minutes to fail. It has 3 retries (retries=3), with a 2-minute wait before each. How many minutes from the start to the final failure, if they all fail?'),
      resposta: 26, fb: t('São 4 execuções: a primeira e mais 3. 4 × 5 = 20, mais 3 esperas de 2 = 6, total 26. Se o painel sai às 7h e a tarefa começa às 6h40, o aviso chega quando já não dá tempo. Tentativa nova cura falha passageira, como uma rede que piscou; para SQL errado ela só atrasa a notícia.', 'There are 4 runs: the first plus 3. 4 × 5 = 20, plus 3 waits of 2 = 6, total 26. If the dashboard is due at 7:00 and the task starts at 6:40, the alert comes too late. A retry cures a passing failure, such as a network blip; for wrong SQL it only delays the news.'),
      dicas: [t('retries=3 quer dizer quantas execuções no total?', 'retries=3 means how many runs in total?'), t('Quatro execuções e três esperas entre elas.', 'Four runs and three waits between them.'), t('26 minutos.', '26 minutes.')] },
    { tipo: 'escolha', quem: 'reed', pergunta: t('É preciso refazer 90 dias do Silver por causa de uma regra corrigida. A fonte é a API dos medidores, que guarda 30 dias, e o Bronze tem tudo. Como fazer?', '90 days of Silver must be redone because of a corrected rule. The source is the meters API, which keeps 30 days, and Bronze has everything. How to do it?'),
      opcoes: [
        { texto: t('Pedir os 90 dias de novo à API, um por vez, para ter certeza de que o dado é o mais atual', 'Ask the API for the 90 days again, one at a time, to be sure the data is the most current'), ok: false, fb: t('A API só guarda 30 dias: os outros 60 voltariam vazios e apagariam o que existe. E ela atende os moradores durante o dia: 90 pedidos grandes disputam com eles.', 'The API keeps only 30 days: the other 60 would come back empty and wipe what exists. And it serves the residents during the day: 90 large requests compete with them.') },
        { texto: t('Reler do Bronze, poucos dias por vez, e conferir os totais de alguns dias antes de seguir com o resto', 'Reread from Bronze, a few days at a time, and check the totals of some days before going on with the rest'), ok: true, fb: t('Isso. O Bronze existe para esse dia. O limite de dias simultâneos protege o banco, e conferir uma amostra evita refazer 90 dias com a regra nova também errada.', 'Right. Bronze exists for this day. Limiting concurrent days protects the database, and checking a sample avoids redoing 90 days with a new rule that is also wrong.') },
        { texto: t('Reler do Bronze os 90 dias em paralelo, para que o painel fique com a regra antiga pelo menor tempo', 'Reread the 90 days from Bronze in parallel, so the dashboard keeps the old rule for the shortest time'), ok: false, fb: t('A fonte está certa, mas 90 rodadas juntas disputam o banco com a carga de hoje. E se a regra nova tiver erro, ele já está nos 90 dias.', 'The source is right, but 90 runs together compete with today\'s load for the database. And if the new rule has a mistake, it is already in all 90 days.') },
        { texto: t('Aplicar a regra nova só daqui para a frente e pôr uma nota no painel sobre os 90 dias anteriores', 'Apply the new rule only from now on and put a note on the dashboard about the previous 90 days'), ok: false, fb: t('Às vezes é a saída, quando o passado não pode ser refeito. Aqui o Bronze tem tudo, e a comparação entre meses ficaria quebrada sem necessidade.', 'Sometimes that is the way out, when the past cannot be redone. Here Bronze has everything, and month-to-month comparison would be broken for no reason.') }],
      dicas: [t('Quem ainda tem os 90 dias?', 'Who still has the 90 days?'), t('E o que acontece com a carga de hoje enquanto os dias antigos rodam?', 'And what happens to today\'s load while the old days run?'), t('Bronze, poucos por vez, com conferência no começo.', 'Bronze, a few at a time, with an early check.')] },
    { tipo: 'sql', transf: true, quem: 'beaver', pergunta: t('Escreva o backfill de uma faixa. A tabela `pedido` traz o começo (`de`) e o fim (`ate`). Para cada dia da faixa e cada bairro de `bairros`: `litros` do dia (0 se não houve leitura) e `soma3`, a soma do dia com os 2 anteriores. Fora da faixa, nada muda.', 'Write a range backfill. The table `pedido` brings the start (`de`) and the end (`ate`). For each day in the range and each neighbourhood in `bairros`: `litros` of the day (0 if no reading) and `soma3`, the sum of the day and the 2 before it. Outside the range, nothing changes.'),
      esquema: ESQ_B, arquivos: [{ nome: 'backfill.sql', inicial: t(`-- uma lista de datas com recursão:
-- WITH RECURSIVE dias(data) AS (
--   SELECT de FROM pedido
--   UNION ALL
--   SELECT date(data, '+1 day') FROM dias WHERE data < (SELECT ate FROM pedido)
-- )
`, `-- a list of dates with recursion:
-- WITH RECURSIVE dias(data) AS (
--   SELECT de FROM pedido
--   UNION ALL
--   SELECT date(data, '+1 day') FROM dias WHERE data < (SELECT ate FROM pedido)
-- )
`), solucao: `BEGIN;

DELETE FROM gold_diario
WHERE data BETWEEN (SELECT de FROM pedido) AND (SELECT ate FROM pedido);

INSERT INTO gold_diario
WITH RECURSIVE dias(data) AS (
  SELECT date(de, '-2 days') FROM pedido          -- a janela precisa dos 2 dias anteriores
  UNION ALL
  SELECT date(data, '+1 day') FROM dias WHERE data < (SELECT ate FROM pedido)
), por_dia AS (
  SELECT data, bairro, SUM(litros) AS litros FROM silver_leituras GROUP BY data, bairro
), completo AS (
  SELECT d.data, b.bairro, COALESCE(p.litros, 0) AS litros
  FROM dias d CROSS JOIN bairros b
  LEFT JOIN por_dia p ON p.data = d.data AND p.bairro = b.bairro
), somado AS (
  SELECT data, bairro, litros,
         SUM(litros) OVER (PARTITION BY bairro ORDER BY data ROWS BETWEEN 2 PRECEDING AND CURRENT ROW) AS soma3
  FROM completo
)
SELECT data, bairro, litros, soma3 FROM somado
WHERE data >= (SELECT de FROM pedido);

COMMIT;` }],
      provas: [
        { nome: t('Do dia 3 ao 5', 'From day 3 to 5'), roteiro: [roda()], consulta: VE_B, falha: t('São 3 dias × 2 bairros = 6 linhas na faixa. A Ribeira no dia 3 soma 100 + 110 + 120 = 330, usando dias de fora da faixa. No dia 4 ela mede 0. As linhas dos dias 2 e 6 ficam como estavam.', 'That is 3 days × 2 neighbourhoods = 6 rows in the range. Ribeira on day 3 sums 100 + 110 + 120 = 330, using days from outside the range. On day 4 it measures 0. The rows of days 2 and 6 stay as they were.') },
        { nome: t('Repetir o pedido', 'Repeat the request'), roteiro: [roda(), roda()], consulta: VE_B, falha: t('O mesmo pedido, duas vezes, precisa dar no mesmo.', 'The same request, twice, must give the same.') },
        { nome: t('Um dia só, virando o mês', 'A single day, across months'), roteiro: ["UPDATE pedido SET de = '2026-03-01', ate = '2026-03-01'; INSERT INTO silver_leituras VALUES ('L8','Ponte','2026-02-28',10), ('L9','Ponte','2026-02-27',20)", roda()], consulta: VE_B, falha: t('Pedido de 1º de março apenas. A soma3 da Ponte junta 27 e 28 de fevereiro com o dia 1: 20 + 10 + 50 = 80.', 'A request for 1 March only. Ponte\'s soma3 adds 27 and 28 February to day 1: 20 + 10 + 50 = 80.') },
        { nome: t('Bairro sem nenhuma leitura', 'Neighbourhood with no readings'), roteiro: ["INSERT INTO bairros VALUES ('Ilha')", roda()], consulta: VE_B, falha: t('A Ilha acabou de entrar e não tem leitura. Ela aparece nos 3 dias com 0 e 0. Um gráfico sem o dia zerado liga os pontos e esconde a parada.', 'The Island just joined and has no readings. It shows on the 3 days with 0 and 0. A chart without the zero day joins the dots and hides the stoppage.') },
        { nome: t('Queda em cada comando', 'Crash at every command'), roteiro: [roda({ cai: true })], tudoOuNada: true, consulta: VE_B, falha: t('O backfill morreu no meio e deixou a faixa vazia. Ele precisa ser tudo ou nada.', 'The backfill died halfway and left the range empty. It must be all or nothing.') },
      ],
      fb: t('Faixa trocada inteira, zeros explícitos e janela que enxerga antes do começo. Esse último erro, a média que sai baixa nos primeiros dias da faixa, é o mais comum em backfill de métrica móvel. Falta uma decisão, de quem faz o pedido: se o dia 5 foi corrigido, a soma3 dos dias 6 e 7 também mudou, e a faixa precisa ir até lá.', 'A range replaced whole, explicit zeros and a window that sees before the start. That last mistake, a moving metric that comes out low in the first days of the range, is the most common one in backfills. One decision is left to whoever makes the request: if day 5 was corrected, soma3 for days 6 and 7 changed too, and the range must reach them.'),
      dicas: [t('Monte em camadas: dias, dias × bairros com zeros, soma da janela e, por último, o corte na faixa.', 'Build in layers: days, days × neighbourhoods with zeros, window sum and, last, the cut to the range.'), t('Comece a lista de dias 2 dias antes de "de" e filtre só depois da janela. ROWS BETWEEN 2 PRECEDING AND CURRENT ROW só vale porque não há dia faltando.', 'Start the list of days 2 days before "de" and filter only after the window. ROWS BETWEEN 2 PRECEDING AND CURRENT ROW only works because no day is missing.')] },
  ],
};
