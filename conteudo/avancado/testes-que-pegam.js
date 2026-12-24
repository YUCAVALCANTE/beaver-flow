import { t, roda, tab, cod } from './_base.js';

const ESQ = `CREATE TABLE silver_casas (id_casa TEXT, bairro TEXT);
CREATE TABLE silver_leituras (id_leitura TEXT, id_casa TEXT, data TEXT, litros INTEGER);
INSERT INTO silver_casas VALUES ('C1','Ribeira'), ('C2','Ponte'), ('C3','Ilha');
INSERT INTO silver_leituras VALUES ('L1','C1','2026-03-01',120), ('L2','C2','2026-03-01',0), ('L3','C1','2026-03-02',130), ('L4','C3','2026-03-02',4000);`;
const ESQ_LOTE = `CREATE TABLE bronze (lote TEXT, linha INTEGER, id_leitura TEXT);
CREATE TABLE silver (id_leitura TEXT PRIMARY KEY, lote TEXT);
CREATE TABLE quarentena (id_leitura TEXT, lote TEXT, motivo TEXT);
INSERT INTO bronze VALUES ('A',1,'L1'), ('A',2,'L2'), ('A',3,'L3'), ('B',1,'L4'), ('B',2,'L5');
INSERT INTO silver VALUES ('L1','A'), ('L2','A'), ('L4','B'), ('L5','B');
INSERT INTO quarentena VALUES ('L3','A','sem_casa');`;
const dias = (linhas) => `DELETE FROM volume_diario; INSERT INTO volume_diario VALUES ${linhas.map(([d, n]) => `('${d}',${n})`).join(', ')}`;
// 2026-03-02 é segunda-feira. Domingos têm pouco movimento.
const NORMAL = [['2026-02-02', 1000], ['2026-02-09', 1040], ['2026-02-16', 980], ['2026-02-23', 1020], ['2026-02-01', 200], ['2026-02-08', 210], ['2026-02-15', 190], ['2026-02-22', 205]];
const SEG = { ds: '2026-03-02' }, DOM = { ds: '2026-03-01' };

const ESQ_CAL = `CREATE TABLE dias (data TEXT PRIMARY KEY, linhas INTEGER, esperado INTEGER, defeito INTEGER);
CREATE TABLE limites (tolerancia INTEGER PRIMARY KEY);
INSERT INTO limites VALUES (5), (10), (20), (40);
INSERT INTO dias VALUES ('2026-03-02',1000,1000,0), ('2026-03-03',930,1000,0), ('2026-03-04',880,1000,0), ('2026-03-05',700,1000,1),
 ('2026-03-06',1060,1000,0), ('2026-03-07',2000,1000,1), ('2026-03-08',150,200,0), ('2026-03-09',850,1000,1);`;

export default {
  id: 'testes-que-pegam', mundo: 5, estacao: 'oficina', quem: 'brook',
  titulo: t('Testes que pegam', 'Tests that catch'),
  resumo: t('Testes de dados que acusam o defeito, calam quando está tudo bem e avisam se o volume estranhar.', 'Data tests that flag the defect, stay quiet when all is well and warn when the volume looks odd.'),
  seo: { slug: 'testes-de-qualidade-de-dados-sql', titulo: t('Testes de qualidade de dados em SQL e alarme de volume: aula avançada', 'Data quality tests in SQL and volume alerts: advanced lesson') },
  passos: [
    { tipo: 'fala', quem: 'brook', texto: t('Tenho 60 testes e um deles apita todo dia. Já ninguém olha. Ontem chegou metade das leituras, os 60 ficaram verdes, e quem descobriu foi a diretoria, no telefone.', 'I have 60 tests and one of them beeps every day. Nobody looks any more. Yesterday half the readings arrived, all 60 stayed green, and it was the board that found out, on the phone.') },
    { tipo: 'ideia', quem: 'brook', titulo: t('Um teste é um SELECT que procura defeito', 'A test is a SELECT that looks for defects'),
      texto: t('O padrão que o dbt e várias ferramentas usam é simples: a consulta devolve as linhas com defeito. Nenhuma linha, teste verde. Alguma linha, teste vermelho, e você já tem na mão o que investigar.', 'The pattern used by dbt and several tools is simple: the query returns the rows with defects. No rows, green test. Any rows, red test, and you already hold what to investigate.'),
      mais: [
        cod(`-- chave repetida
SELECT id_leitura, COUNT(*) AS vezes
FROM silver_leituras
GROUP BY id_leitura
HAVING COUNT(*) > 1;

-- leitura de casa que não existe no cadastro
SELECT l.*
FROM silver_leituras l
LEFT JOIN silver_casas c ON c.id_casa = l.id_casa
WHERE c.id_casa IS NULL;`),
        t('Um teste tem dois jeitos de falhar com você. Ele pode deixar o defeito passar, e pode gritar sem motivo. O segundo é mais traiçoeiro, porque ensina a equipe a ignorar o alarme. Por isso todo teste merece ser testado: com dado bom ele precisa ficar calado, e com cada defeito plantado precisa acusar.', 'A test can fail you in two ways. It can let the defect through, and it can shout for no reason. The second is more treacherous, because it teaches the team to ignore the alarm. That is why every test deserves to be tested: with good data it must stay quiet, and with each planted defect it must speak up.'),
        t('Cuidado com o vazio: litros < 0 não acusa litros NULL, e COUNT(coluna) não conta NULL. E antes de escolher um limite, olhe os dados: casa fechada mede 0 litro de verdade, e uma oficina de barcos pode gastar 4.000 num dia.', 'Beware of empty values: litros < 0 does not flag NULL litros, and COUNT(column) does not count NULL. And before choosing a limit, look at the data: a closed house really measures 0 litres, and a boat workshop may use 4,000 in a day.'),
      ] },
    { tipo: 'sql', modo: 'consulta', quem: 'brook', pergunta: t('Escreva um teste só para silver_leituras. Ele acusa: id_leitura repetido, litros vazio ou negativo, e casa vazia ou fora do cadastro. Com dado bom, não devolve nada.', 'Write a single test for silver_leituras. It flags: repeated id_leitura, empty or negative litros, and a house that is empty or not registered. With good data it returns nothing.'),
      esquema: ESQ, arquivos: [{ nome: 'teste_leituras.sql', inicial: `SELECT id_leitura, 'litros' AS defeito
FROM silver_leituras
WHERE litros <= 0;`, solucao: `SELECT id_leitura, 'repetida' AS defeito
FROM silver_leituras
GROUP BY id_leitura
HAVING COUNT(*) > 1
UNION ALL
SELECT id_leitura, 'litros'
FROM silver_leituras
WHERE litros IS NULL OR litros < 0
UNION ALL
SELECT l.id_leitura, 'casa'
FROM silver_leituras l
LEFT JOIN silver_casas c ON c.id_casa = l.id_casa
WHERE c.id_casa IS NULL;` }],
      provas: [
        { nome: t('Dado bom: silêncio', 'Good data: silence'), espera: 'zero', roteiro: [roda()], falha: t('Seu teste acusou dado bom. A C2 ficou fechada e mediu 0 litro, e a C3 é uma oficina de barcos que gasta 4.000. Os dois são verdadeiros.', 'Your test flagged good data. C2 was closed and measured 0 litres, and C3 is a boat workshop that uses 4,000. Both are true.') },
        { nome: t('Leitura repetida', 'Repeated reading'), espera: 'alguma', roteiro: ["INSERT INTO silver_leituras VALUES ('L1','C1','2026-03-01',120)", roda()], falha: t('Plantei a L1 duas vezes e o teste ficou verde.', 'I planted L1 twice and the test stayed green.') },
        { nome: t('Litros vazio', 'Empty litros'), espera: 'alguma', roteiro: ["INSERT INTO silver_leituras VALUES ('L9','C1','2026-03-02',NULL)", roda()], falha: t('Plantei litros NULL e o teste ficou verde. NULL < 0 não é verdadeiro nem falso: a linha escapa do WHERE.', 'I planted NULL litros and the test stayed green. NULL < 0 is neither true nor false: the row escapes the WHERE.') },
        { nome: t('Litros negativo', 'Negative litros'), espera: 'alguma', roteiro: ["UPDATE silver_leituras SET litros = -5 WHERE id_leitura = 'L3'", roda()], falha: t('Plantei -5 litros e o teste ficou verde.', 'I planted -5 litres and the test stayed green.') },
        { nome: t('Casa fora do cadastro', 'Unregistered house'), espera: 'alguma', roteiro: ["INSERT INTO silver_leituras VALUES ('L9','C77','2026-03-02',50)", roda()], falha: t('Plantei uma leitura da C77, que não existe no cadastro, e o teste ficou verde.', 'I planted a reading from C77, which is not in the house list, and the test stayed green.') },
        { nome: t('Leitura com a casa vazia', 'Reading with an empty house'), espera: 'alguma', roteiro: ["INSERT INTO silver_leituras VALUES ('L8',NULL,'2026-03-02',50)", roda()], falha: t('Plantei uma leitura com id_casa NULL e o teste ficou verde. NULL não é igual nem diferente de nada: um NOT IN sozinho deixa a linha passar.', 'I planted a reading with NULL id_casa and the test stayed green. NULL is neither equal to nor different from anything: a NOT IN on its own lets the row through.') },
        { nome: t('NULL dentro do cadastro', 'A NULL inside the house list'), espera: 'alguma', roteiro: ["INSERT INTO silver_casas VALUES (NULL,'Ilha'); INSERT INTO silver_leituras VALUES ('L9','C77','2026-03-02',50)", roda()], falha: t('O cadastro tem uma linha com id_casa NULL. Com isso, NOT IN nunca dá verdadeiro e o teste fica mudo. Prefira LEFT JOIN ou NOT EXISTS.', 'The house list has a row with NULL id_casa. With that, NOT IN is never true and the test goes mute. Prefer LEFT JOIN or NOT EXISTS.') },
      ],
      fb: t('Sete situações, nenhuma mentira. Em dbt, esses testes já vêm prontos com os nomes unique, not_null e relationships, e o que você escreveu é o que roda por baixo.', 'Seven situations, no lies. In dbt these tests come ready-made as unique, not_null and relationships, and what you wrote is what runs underneath.'),
      dicas: [t('São três perguntas diferentes. Escreva um SELECT para cada uma e junte com UNION ALL.', 'These are three different questions. Write one SELECT for each and combine them with UNION ALL.'), t('Os três precisam das mesmas colunas. Lembre do IS NULL nos litros e use LEFT JOIN para a casa.', 'All three need the same columns. Remember IS NULL for litros and use LEFT JOIN for the house.')] },
    { tipo: 'sql', modo: 'consulta', quem: 'reed', pergunta: t('Nada pode sumir no caminho. Devolva os lotes em que o que chegou no Bronze não bate com Silver + quarentena. Colunas: lote, chegaram, gravadas, separadas (sem linha = 0).', 'Nothing may vanish on the way. Return the batches where what reached Bronze does not match Silver + quarantine. Columns: lote, chegaram (arrived), gravadas (stored), separadas (set aside; no rows = 0).'),
      esquema: ESQ_LOTE, arquivos: [{ nome: 'conciliacao.sql', inicial: `SELECT b.lote, COUNT(*) AS chegaram, COUNT(s.id_leitura) AS gravadas
FROM bronze b
JOIN silver s ON s.lote = b.lote
GROUP BY b.lote;`, solucao: `WITH b AS (SELECT lote, COUNT(*) AS n FROM bronze GROUP BY lote),
     s AS (SELECT lote, COUNT(*) AS n FROM silver GROUP BY lote),
     q AS (SELECT lote, COUNT(*) AS n FROM quarentena GROUP BY lote)
SELECT b.lote, b.n AS chegaram,
       COALESCE(s.n, 0) AS gravadas, COALESCE(q.n, 0) AS separadas
FROM b
LEFT JOIN s ON s.lote = b.lote
LEFT JOIN q ON q.lote = b.lote
WHERE b.n <> COALESCE(s.n, 0) + COALESCE(q.n, 0);` }],
      provas: [
        { nome: t('Um lote com perda', 'One batch with a loss'), roteiro: ["DELETE FROM silver WHERE id_leitura = 'L5'", roda()], falha: t('Só o lote B perdeu uma linha: chegaram 2, foi gravada 1, separadas 0. O lote A fecha (2 + 1 = 3) e não aparece.', 'Only batch B lost a row: 2 arrived, 1 stored, 0 set aside. Batch A matches (2 + 1 = 3) and does not show.') },
        { nome: t('Tudo fechado', 'Everything matches'), roteiro: [roda()], falha: t('Com tudo certo a conciliação volta vazia.', 'When all is right the reconciliation comes back empty.') },
        { nome: t('Lote inteiro sumiu', 'A whole batch vanished'), roteiro: ["INSERT INTO bronze VALUES ('C',1,'L6'), ('C',2,'L7')", roda()], falha: t('O lote C chegou e nenhuma linha dele foi gravada. Com JOIN comum ele some do relatório, justo o pior caso. Ele aparece com gravadas 0 e separadas 0.', 'Batch C arrived and none of its rows was stored. With a plain JOIN it disappears from the report, the worst case of all. It shows with gravadas 0 and separadas 0.') },
        { nome: t('Linha gravada a mais', 'An extra row stored'), roteiro: ["INSERT INTO silver VALUES ('L4x','B'); INSERT INTO quarentena VALUES ('L1','A','litros'), ('L2','A','litros')", roda()], falha: t('O lote B tem mais linhas gravadas do que chegaram, e o A separou linhas que também gravou. Sobrar é defeito tanto quanto faltar.', 'Batch B has more rows stored than arrived, and A set aside rows it also stored. Too many is a defect just like too few.') },
      ],
      fb: t('A conciliação é o teste que pega o que os outros não veem: a linha que não existe não tem coluna para validar. Bancos conciliam assim todo dia, com valores e não só com contagens.', 'Reconciliation catches what other tests cannot see: a missing row has no column to validate. Banks reconcile like this every day, on amounts and not only on counts.'),
      dicas: [t('Conte cada tabela por lote antes de juntar, para uma não multiplicar a outra.', 'Count each table per batch before joining, so one does not multiply the other.'), t('Parta do Bronze com LEFT JOIN para as outras duas e troque o vazio por 0 na conta.', 'Start from Bronze with LEFT JOIN to the other two and turn empty into 0 in the sum.')] },
    { tipo: 'previsao', quem: 'beaver', pergunta: t('O alarme de volume toca quando o dia fica abaixo da média menos 3 desvios-padrão (divida por 5, a quantidade de dias). Abaixo de quantas linhas ele toca? Vale arredondar.', 'The volume alert fires when a day falls below the mean minus 3 standard deviations (divide by 5, the number of days). Below how many rows does it fire? Rounding is fine.'),
      tabela: { colunas: ['data', 'linhas'], linhas: [['2026-03-02', 1000], ['2026-03-03', 980], ['2026-03-04', 1020], ['2026-03-05', 1010], ['2026-03-06', 990]] },
      resposta: 957.6, tolerancia: 1, fb: t('Média 1.000. Os quadrados das distâncias somam 0 + 400 + 400 + 100 + 100 = 1.000; dividido por 5 dá 200, e a raiz é 14,14. O limite fica em 1.000 − 42,4 = 957,6. Um dia com 950 linhas já dispara, e talvez ele fosse normal: com dados muito regulares, o limite fica apertado demais.', 'Mean 1,000. The squared distances add up to 0 + 400 + 400 + 100 + 100 = 1,000; divided by 5 is 200, and the root is 14.14. The limit is 1,000 − 42.4 = 957.6. A day with 950 rows already fires, and it may well be normal: with very regular data the limit gets too tight.'),
      dicas: [t('Média primeiro. Depois, a distância de cada dia até ela, ao quadrado.', 'Mean first. Then the distance of each day from it, squared.'), t('Some os quadrados, divida por 5 e tire a raiz. Esse é o desvio.', 'Add the squares, divide by 5 and take the square root. That is the deviation.'), t('Desvio 14,14; limite perto de 957,6.', 'Deviation 14.14; limit close to 957.6.')] },
    { tipo: 'sql', modo: 'consulta', quem: 'beaver', pergunta: t('Calibre o alarme com o passado. A tabela `dias` traz o volume, o esperado e se houve defeito de verdade (1). O alarme toca quando a distância até o esperado passa da tolerância, em por cento. Para cada tolerância de `limites`, conte `falsos` (tocou sem defeito) e `perdidos` (defeito sem tocar). Colunas: tolerancia, falsos, perdidos.', 'Calibrate the alarm with the past. The table `dias` holds the volume, the expected value and whether there was a real defect (1). The alarm fires when the distance from the expected value exceeds the tolerance, in per cent. For each tolerance in `limites`, count `falsos` (fired with no defect) and `perdidos` (defect with no alarm). Columns: tolerancia, falsos, perdidos.'),
      esquema: ESQ_CAL, arquivos: [{ nome: 'calibrar.sql', inicial: `SELECT l.tolerancia, COUNT(*) AS falsos, 0 AS perdidos
FROM limites l
JOIN dias d ON d.linhas < d.esperado * (1 - l.tolerancia / 100)
GROUP BY l.tolerancia;`, solucao: `WITH julgado AS (
  SELECT l.tolerancia, d.defeito,
         100 * abs(d.linhas - d.esperado) > l.tolerancia * d.esperado AS tocou
  FROM limites l CROSS JOIN dias d
)
SELECT tolerancia,
       SUM(CASE WHEN tocou = 1 AND defeito = 0 THEN 1 ELSE 0 END) AS falsos,
       SUM(CASE WHEN tocou = 0 AND defeito = 1 THEN 1 ELSE 0 END) AS perdidos
FROM julgado
GROUP BY tolerancia;` }],
      provas: [
        { nome: t('Oito dias conhecidos', 'Eight known days'), roteiro: [roda()], falha: t('Com 5% são 4 falsos e 0 perdidos; com 40%, 0 falsos e 2 perdidos. O dia 7 veio em dobro: distância conta para os dois lados. E 5 / 100, com inteiros, dá 0.', 'At 5% there are 4 falsos and 0 perdidos; at 40%, 0 falsos and 2 perdidos. Day 7 came in double: distance counts both ways. And 5 / 100, with integers, is 0.') },
        { nome: t('Bem em cima do limite', 'Right on the limit'), roteiro: ["INSERT INTO dias VALUES ('2026-03-10',900,1000,0), ('2026-03-11',600,1000,1)", roda()], falha: t('O dia 10 está a exatos 10% e o dia 11 a exatos 40%. O combinado é tocar quando passa do limite, e não quando encosta nele.', 'Day 10 is at exactly 10% and day 11 at exactly 40%. The agreement is to fire when the limit is exceeded, not when it is touched.') },
        { nome: t('História sem defeito', 'A history with no defects'), roteiro: ["DELETE FROM dias WHERE defeito = 1; DELETE FROM dias WHERE data = '2026-03-08'", roda()], falha: t('Sem defeito na história, perdidos é 0 em todas, e as tolerâncias que nunca tocam continuam na resposta, com 0 e 0. É justo o que se quer ver ao escolher.', 'With no defects in the history, perdidos is 0 for all, and the tolerances that never fire stay in the answer, with 0 and 0. That is exactly what you want to see when choosing.') },
      ],
      fb: t('Com 10% nada escapa e há 2 falsos em oito dias; com 20% sobra 1 falso e 1 defeito passa. Nenhum limite zera os dois, então a escolha depende do preço de cada erro. Repare que um dos falsos é o domingo, com volume baixo: melhorar o esperado ajuda mais do que afrouxar o limite. É o que você vai construir no fim desta missão.', 'At 10% nothing escapes and there are 2 falsos in eight days; at 20% 1 false alarm remains and 1 defect gets through. No limit brings both to zero, so the choice depends on the price of each error. Notice that one of the false alarms is the Sunday, with its low volume: improving the expected value helps more than loosening the limit. That is what you will build at the end of this mission.'),
      dicas: [t('Primeiro julgue cada dia com cada tolerância: tocou ou não? Só depois conte, por tolerância, as duas formas de errar.', 'First judge each day with each tolerance: did it fire or not? Only then count, per tolerance, the two ways of being wrong.'), t('limites CROSS JOIN dias, com 100 * abs(linhas - esperado) > tolerancia * esperado. Depois SUM(CASE ...) duas vezes, sem WHERE, para nenhuma tolerância sumir.', 'limites CROSS JOIN dias, with 100 * abs(linhas - esperado) > tolerancia * esperado. Then SUM(CASE ...) twice, with no WHERE, so no tolerance disappears.')] },
    { tipo: 'escolha', quem: 'brook', pergunta: t('Quatro testes falharam às 5h da manhã, antes de publicar o painel das 7h. Qual deles deve parar a publicação?', 'Four tests failed at 5 am, before publishing the 7 am dashboard. Which one should stop the publication?'),
      opcoes: [
        { texto: t('Três leituras sem telefone de contato, campo que o painel não usa', 'Three readings with no contact phone, a field the dashboard does not use'), ok: false, fb: t('Vale um aviso para quem cuida do cadastro. O painel não usa esse campo, e parar por ele custa mais do que ajuda.', 'It deserves a notice to whoever maintains the list. The dashboard does not use that field, and stopping for it costs more than it helps.') },
        { texto: t('Volume do dia 8% acima da média, com todas as chaves únicas', 'Volume for the day 8% above the mean, with every key unique'), ok: false, fb: t('Pode ser um dia de calor. Sem chave repetida nem outro defeito, isso é aviso para olhar com calma.', 'It may be a hot day. With no repeated key or other defect, this is a notice to look at calmly.') },
        { texto: t('Chave de casa repetida na dimensão usada na junção do painel', 'Repeated house key in the dimension used by the dashboard join'), ok: true, fb: t('Isso. Cada chave repetida duplica as leituras daquela casa na junção: o número sai errado com cara de certo. É melhor publicar o painel de ontem, avisando.', 'Right. Each repeated key doubles that house\'s readings in the join: the number comes out wrong and looks right. Better to keep yesterday\'s dashboard up, with a notice.') },
        { texto: t('Uma tabela de rascunho da equipe, sem uso desde o mês passado', 'A team scratch table, unused since last month'), ok: false, fb: t('Ninguém lê essa tabela. O certo é apagar o teste ou a tabela, para não treinar a equipe a ignorar alarme.', 'Nobody reads that table. The right move is to delete the test or the table, so the team is not trained to ignore alarms.') }],
      dicas: [t('Qual defeito muda um número que alguém vai ler às 7h?', 'Which defect changes a number someone will read at 7 am?'), t('Pense no que uma chave repetida faz numa junção.', 'Think about what a repeated key does in a join.'), t('A chave repetida na dimensão.', 'The repeated key in the dimension.')] },
    { tipo: 'sql', modo: 'consulta', transf: true, quem: 'beaver', pergunta: t('Construa o alarme de volume do dia :ds. Compare com os 4 mesmos dias da semana anteriores (7, 14, 21 e 28 dias antes). Toca se a diferença passar do maior entre 3 desvios e 10% da média, para mais ou para menos. Se o próprio dia :ds não tem linha, ele vale 0. Se há menos de 3 desses dias na história, fica calado.', 'Build the volume alert for day :ds. Compare with the 4 previous same weekdays (7, 14, 21 and 28 days before). It fires if the difference exceeds the larger of 3 deviations and 10% of the mean, above or below. If day :ds itself has no row, it counts as 0. If fewer than 3 of those days are in the history, it stays quiet.'),
      esquema: `CREATE TABLE volume_diario (data TEXT PRIMARY KEY, linhas INTEGER);`, arquivos: [{ nome: 'alarme_volume.sql', inicial: t(`-- :ds é a data conferida; date(:ds, '-7 days') é uma semana antes
-- desvio-padrão: sqrt(AVG(x*x) - AVG(x)*AVG(x))
`, `-- :ds is the date being checked; date(:ds, '-7 days') is one week before
-- standard deviation: sqrt(AVG(x*x) - AVG(x)*AVG(x))
`), solucao: `WITH historia AS (
  SELECT COUNT(*) AS n, AVG(linhas) AS media,
         sqrt(MAX(0, AVG(1.0 * linhas * linhas) - AVG(linhas) * AVG(linhas))) AS desvio
  FROM volume_diario
  WHERE data IN (date(:ds, '-7 days'), date(:ds, '-14 days'), date(:ds, '-21 days'), date(:ds, '-28 days'))
), hoje AS (
  SELECT COALESCE((SELECT linhas FROM volume_diario WHERE data = :ds), 0) AS linhas
)
SELECT :ds AS data, hoje.linhas, historia.media
FROM hoje, historia
WHERE historia.n >= 3
  AND abs(hoje.linhas - historia.media) > MAX(3 * historia.desvio, 0.1 * historia.media);` }],
      provas: [
        { nome: t('Segunda normal', 'Normal Monday'), espera: 'zero', roteiro: [dias([...NORMAL, ['2026-03-02', 960]]), roda(SEG)], falha: t('960 linhas numa segunda que costuma ter perto de 1.010: diferença de 5%, dentro do tolerado. O alarme não devia tocar.', '960 rows on a Monday that usually has about 1,010: a 5% difference, within tolerance. The alert should not fire.') },
        { nome: t('Domingo normal', 'Normal Sunday'), espera: 'zero', roteiro: [dias([...NORMAL, ['2026-03-01', 198]]), roda(DOM)], falha: t('Domingo tem perto de 200 linhas, sempre. Quem compara com todos os dias da semana acorda a equipe todo domingo.', 'Sundays always have about 200 rows. Comparing with every weekday wakes the team up every Sunday.') },
        { nome: t('Metade das leituras', 'Half the readings'), espera: 'alguma', roteiro: [dias([...NORMAL, ['2026-03-02', 505]]), roda(SEG)], falha: t('Chegou metade do volume de uma segunda e o alarme ficou calado. É o caso que a Brook contou.', 'Half of a Monday\'s volume arrived and the alert stayed quiet. This is the case Brook told you about.') },
        { nome: t('O lote entrou duas vezes', 'The batch came in twice'), espera: 'alguma', roteiro: [dias([...NORMAL, ['2026-03-01', 402]]), roda(DOM)], falha: t('O domingo veio em dobro. Volume a mais também é defeito: compare a distância, sem o sinal.', 'Sunday came in twice. Too much volume is a defect too: compare the distance, without the sign.') },
        { nome: t('Não chegou nada', 'Nothing arrived'), espera: 'alguma', roteiro: [dias(NORMAL), roda(SEG)], falha: t('Não há linha para o dia 2: a carga nem rodou. Se a consulta parte da linha do dia, ela não tem o que comparar e fica muda. Trate a ausência como 0.', 'There is no row for day 2: the load did not even run. If the query starts from the day\'s row, it has nothing to compare and goes mute. Treat absence as 0.') },
        { nome: t('História igualzinha', 'Perfectly flat history'), espera: 'zero', roteiro: [dias([['2026-02-02', 1000], ['2026-02-09', 1000], ['2026-02-16', 1000], ['2026-02-23', 1000], ['2026-03-02', 1003]]), roda(SEG)], falha: t('Quatro segundas com exatamente 1.000 linhas dão desvio 0, e 3 linhas a mais já disparam. O piso de 10% da média existe para isso.', 'Four Mondays with exactly 1,000 rows give deviation 0, and 3 extra rows already fire. The floor of 10% of the mean exists for that.') },
        { nome: t('Pouca história', 'Little history'), espera: 'zero', roteiro: [dias([['2026-02-16', 50], ['2026-02-23', 900], ['2026-03-02', 2000]]), roda(SEG)], falha: t('Só há 2 segundas anteriores. Com menos de 3, o combinado é ficar calado.', 'There are only 2 previous Mondays. With fewer than 3, the agreement is to stay quiet.') },
        { nome: t('Só as quatro últimas', 'Only the last four'), espera: 'alguma', roteiro: [dias([...NORMAL, ['2026-01-26', 9000], ['2026-03-02', 505]]), roda(SEG)], falha: t('Há cinco semanas uma segunda teve 9.000 linhas. Ela está fora das 4 combinadas e, se entrar na conta, estica o desvio até esconder a metade que faltou hoje.', 'Five weeks ago a Monday had 9,000 rows. It is outside the 4 agreed and, if it enters the calculation, it stretches the deviation until it hides the half that is missing today.') },
        { nome: t('História variada', 'Varied history'), espera: 'zero', roteiro: [dias([['2026-02-02', 700], ['2026-02-09', 1300], ['2026-02-16', 900], ['2026-02-23', 1100], ['2026-03-02', 1400]]), roda(SEG)], falha: t('Segundas entre 700 e 1.300 têm desvio perto de 224. O limite é 3 desvios (671), e 1.400 está dentro. Use o maior dos dois limites, e não o menor.', 'Mondays between 700 and 1,300 have a deviation near 224. The limit is 3 deviations (671), and 1,400 is inside. Use the larger of the two limits, not the smaller.') },
      ],
      fb: t('Seu alarme conhece o domingo, percebe o que faltou, o que sobrou e o dia que não veio. Limite da técnica: ele acompanha a história, então uma queda lenta, de 2% por semana, passa por baixo. Para isso, compare também com o mesmo mês do ano anterior.', 'Your alert knows about Sundays and notices what is missing, what is extra and the day that never came. Limit of the technique: it follows history, so a slow fall of 2% a week slips under it. For that, compare with the same month last year too.'),
      dicas: [t('Monte duas partes: a história (quantidade, média, desvio) e o dia de hoje, que existe mesmo quando não há linha.', 'Build two parts: the history (count, mean, deviation) and today, which exists even when there is no row.'), t('COALESCE((SELECT linhas ... WHERE data = :ds), 0) garante o dia vazio. Compare abs(hoje − média) com MAX(3 * desvio, 0.1 * média).', 'COALESCE((SELECT linhas ... WHERE data = :ds), 0) covers the empty day. Compare abs(today − mean) with MAX(3 * deviation, 0.1 * mean).')] },
  ],
};
