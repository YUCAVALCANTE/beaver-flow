import { t, roda, tab, cod } from './_base.js';

const L = (lote, n, corpo) => `('${lote}',${n},'${corpo}')`;
const lei = (id, casa, dia, litros, v = 1) => `{"id":"${id}","casa":"${casa}","dia":"2026-03-0${dia}","litros":${litros},"versao":${v}}`;
const lote = (d, corpos, casas) => `DELETE FROM bronze WHERE lote = '2026-03-0${d}'; INSERT INTO bronze VALUES ${corpos.map((c, i) => L(`2026-03-0${d}`, i + 1, c)).join(', ')};
DELETE FROM foto_casas WHERE lote = '2026-03-0${d}'; INSERT INTO foto_casas VALUES ${casas.map(([c, b]) => `('2026-03-0${d}','${c}','${b}')`).join(', ')}`;
const C0 = [['C1', 'Ribeira'], ['C2', 'Ponte'], ['C3', 'Ponte']];
const TABS = `CREATE TABLE bronze (lote TEXT, linha INTEGER, corpo TEXT, PRIMARY KEY (lote, linha));
CREATE TABLE foto_casas (lote TEXT, id_casa TEXT, bairro TEXT, PRIMARY KEY (lote, id_casa));
CREATE TABLE silver_leituras (id_leitura TEXT PRIMARY KEY, id_casa TEXT NOT NULL, data TEXT NOT NULL, litros INTEGER NOT NULL CHECK (litros >= 0), versao INTEGER NOT NULL);
CREATE TABLE quarentena (lote TEXT, linha INTEGER, motivo TEXT NOT NULL, PRIMARY KEY (lote, linha));
CREATE TABLE dim_casas (id_casa TEXT NOT NULL, bairro TEXT NOT NULL, valido_de TEXT NOT NULL, valido_ate TEXT);
CREATE TABLE gold_consumo (data TEXT, bairro TEXT, litros INTEGER, PRIMARY KEY (data, bairro));
INSERT INTO gold_consumo VALUES ('2025-12-31','Ribeira',777);\n`;
const ESQ = `${TABS}${lote(1, [lei('L1', 'C1', 1, 100), lei('L2', 'C2', 1, 50), lei('L3', 'C3', 1, 30)], C0)};`;
const LOTE2 = lote(2, [lei('L4', 'C1', 2, 110), lei('L5', 'C2', 2, 60)], C0);
const VE = `SELECT 'silver' AS onde, id_leitura AS a, id_casa AS b, data AS c, litros AS d, versao AS e FROM silver_leituras
UNION ALL SELECT 'quarentena', lote, linha, motivo, NULL, NULL FROM quarentena
UNION ALL SELECT 'casas', id_casa, bairro, valido_de, valido_ate, NULL FROM dim_casas
UNION ALL SELECT 'gold', data, bairro, NULL, litros, NULL FROM gold_consumo`;
const VE_G = 'SELECT data, bairro, litros FROM gold_consumo';
const D = (n, o = {}) => roda({ ds: `2026-03-0${n}`, ...o });
const T = n => roda({ ds: `2026-03-0${n}`, arquivo: 'testes.sql' });

const SILVER = `BEGIN;

DELETE FROM quarentena WHERE lote = :ds;
INSERT INTO quarentena
SELECT lote, linha,
       CASE WHEN NOT json_valid(corpo) THEN 'json_invalido'
            WHEN json_extract(corpo, '$.casa') IS NULL THEN 'sem_casa'
            ELSE 'litros_invalido' END
FROM bronze
WHERE lote = :ds
  AND CASE WHEN NOT json_valid(corpo) THEN 1
           WHEN json_extract(corpo, '$.casa') IS NULL THEN 1
           WHEN COALESCE(json_type(corpo, '$.litros'), '') NOT IN ('integer', 'real') THEN 1
           WHEN json_extract(corpo, '$.litros') < 0 THEN 1
           ELSE 0 END = 1;

INSERT INTO silver_leituras (id_leitura, id_casa, data, litros, versao)
SELECT id, casa, dia, litros, versao
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY id ORDER BY versao DESC, linha DESC) AS n
  FROM (
    SELECT linha, json_extract(corpo, '$.id') AS id, json_extract(corpo, '$.casa') AS casa,
           json_extract(corpo, '$.dia') AS dia, json_extract(corpo, '$.litros') AS litros,
           json_extract(corpo, '$.versao') AS versao
    FROM bronze b
    WHERE lote = :ds
      AND NOT EXISTS (SELECT 1 FROM quarentena q WHERE q.lote = b.lote AND q.linha = b.linha)
  )
)
WHERE n = 1
ON CONFLICT (id_leitura) DO UPDATE
SET id_casa = excluded.id_casa, data = excluded.data, litros = excluded.litros, versao = excluded.versao
WHERE excluded.versao > silver_leituras.versao;

COMMIT;`;
const CASAS = `BEGIN;

DELETE FROM dim_casas WHERE valido_de = :ds;
UPDATE dim_casas SET valido_ate = NULL WHERE valido_ate = :ds;

UPDATE dim_casas SET valido_ate = :ds
WHERE valido_ate IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM foto_casas f
    WHERE f.lote = :ds AND f.id_casa = dim_casas.id_casa AND f.bairro = dim_casas.bairro
  );

INSERT INTO dim_casas
SELECT id_casa, bairro, :ds, NULL
FROM foto_casas f
WHERE lote = :ds
  AND NOT EXISTS (SELECT 1 FROM dim_casas d WHERE d.id_casa = f.id_casa AND d.valido_ate IS NULL);

COMMIT;`;
const DIAS = `SELECT DISTINCT json_extract(corpo, '$.dia') FROM bronze
  WHERE lote = :ds AND json_valid(corpo) AND json_extract(corpo, '$.dia') IS NOT NULL`;
const GOLD = `BEGIN;

-- refaz inteiros os dias que o lote tocou
DELETE FROM gold_consumo WHERE data IN (
  ${DIAS}
);

INSERT INTO gold_consumo
SELECT l.data, COALESCE(d.bairro, 'SEM CADASTRO'), SUM(l.litros)
FROM silver_leituras l
LEFT JOIN dim_casas d
  ON d.id_casa = l.id_casa AND l.data >= d.valido_de
 AND (l.data < d.valido_ate OR d.valido_ate IS NULL)
WHERE l.data IN (
  ${DIAS}
)
GROUP BY 1, 2;

COMMIT;`;
const TESTES = `SELECT 'gold não fecha com o silver' AS defeito, s.data AS onde
FROM (SELECT data, SUM(litros) AS litros FROM silver_leituras GROUP BY data) s
LEFT JOIN (SELECT data, SUM(litros) AS litros FROM gold_consumo GROUP BY data) g ON g.data = s.data
WHERE g.litros IS NULL OR g.litros <> s.litros
UNION ALL
SELECT 'casa com duas versões abertas', id_casa
FROM dim_casas
WHERE valido_ate IS NULL
GROUP BY id_casa
HAVING COUNT(*) > 1
UNION ALL
SELECT 'lote não fecha', b.lote
FROM bronze b
LEFT JOIN quarentena q ON q.lote = b.lote AND q.linha = b.linha
WHERE b.lote <= :ds AND q.linha IS NULL
  AND NOT EXISTS (SELECT 1 FROM silver_leituras s
                  WHERE s.id_leitura = CASE WHEN json_valid(b.corpo) THEN json_extract(b.corpo, '$.id') END);`;

export default {
  id: 'noite-da-cheia', mundo: 11, estacao: 'represa', quem: 'brook', projeto: true,
  titulo: t('Projeto: a noite da cheia', 'Project: the night of the flood'),
  resumo: t('Um pipeline inteiro, em quatro arquivos, conferido com lotes repetidos, atrasados, com defeito e com queda.', 'A whole pipeline, in four files, checked with repeated, late, defective batches and crashes.'),
  seo: { slug: 'projeto-pipeline-de-dados-avancado', titulo: t('Projeto de engenharia de dados: pipeline completo em SQL (avançado)', 'Data engineering project: a complete pipeline in SQL (advanced)') },
  passos: [
    { tipo: 'fala', quem: 'brook', texto: t('Vem cheia. Esta noite os lotes vão chegar repetidos, atrasados e quebrados, e a luz vai cair pelo menos uma vez. Às sete da manhã a cidade abre as comportas olhando o nosso número. Esta represa é sua.', 'A flood is coming. Tonight batches will arrive repeated, late and broken, and the power will fail at least once. At seven in the morning the town opens the sluice gates looking at our number. This dam is yours.') },
    { tipo: 'ideia', quem: 'brook', titulo: t('O que a represa promete', 'What the dam promises'),
      texto: t('Todo dia, às 6h, chega um lote: linhas de JSON no bronze e a foto do cadastro em foto_casas. A rodada recebe a data do lote em :ds. Dela saem o Silver, o histórico das casas e o Gold, e no fim os testes dizem se dá para publicar.', 'Every day at 6 am a batch arrives: JSON rows in bronze and the house list snapshot in foto_casas. The run receives the batch date in :ds. Out of it come Silver, the house history and Gold, and at the end the tests say whether to publish.'),
      mais: [
        cod('{"id":"L1", "casa":"C1", "dia":"2026-03-01", "litros":100, "versao":1}', t('Uma linha do bronze: "dia" é quando a água passou, que pode ser antes do dia do lote', 'One bronze row: "dia" is when the water passed, which may be before the batch day')),
        tab([t('Tabela', 'Table'), t('Promessa', 'Promise')], [['silver_leituras', t('uma linha por leitura, sempre na maior versao já recebida', 'one row per reading, always at the highest versao received')], ['quarentena', t('linha que não dá para usar, com lote, linha e motivo', 'unusable row, with lote, linha and motivo')], ['dim_casas', t('histórico do bairro, valido_de incluído e valido_ate não incluído', 'neighbourhood history, valido_de included and valido_ate excluded')], ['gold_consumo', t('litros por dia e bairro da época; casa sem versão no dia vai para SEM CADASTRO', 'litres per day and neighbourhood at the time; a house with no version that day goes to SEM CADASTRO')]]),
        t('Combinados: os lotes rodam na ordem dos dias, e o mesmo lote pode rodar de novo logo depois, até com a foto corrigida. O Gold guarda dias tão antigos que o Silver nem tem mais: esses ninguém apaga. Se a rodada cair, ela será repetida do começo.', 'Agreements: batches run in day order, and the same batch may run again right after, even with a corrected snapshot. Gold holds days so old that Silver no longer has them: nobody deletes those. If the run crashes, it will be repeated from the start.'),
      ] },
    { tipo: 'cenario', quem: 'reed', pergunta: t('A cidade decide as comportas às 7h, e o alarme de cheia precisa de aviso em até 5 minutos. O orçamento é de 300 por mês. Que desenho você leva para a reunião?', 'The town decides on the gates at 7 am, and the flood alarm needs a warning within 5 minutes. The budget is 300 a month. Which design do you take to the meeting?'),
      colunas: [{ id: 'painel', nome: t('Número das 7h', '7 am number') }, { id: 'alarme', nome: t('Alarme', 'Alarm') }, { id: 'custo', nome: t('Custo por mês', 'Cost per month') }, { id: 'corrige', nome: t('Correção de dado atrasado', 'Late data correction') }],
      opcoes: [
        { texto: t('Tudo em streaming', 'Everything in streaming'), valores: { painel: t('no minuto', 'to the minute'), alarme: t('1 min', '1 min'), custo: t('940', '940'), corrige: t('exige reprocessar o fluxo', 'requires replaying the stream') }, ok: false, fb: t('Atende os dois prazos e custa três vezes o orçamento. O número das 7h não precisa mudar a cada minuto.', 'It meets both deadlines and costs three times the budget. The 7 am number does not need to change every minute.') },
        { texto: t('Lote diário, alarme em streaming', 'Daily batch, alarm in streaming'), valores: { painel: t('pronto às 6h20', 'ready at 6:20'), alarme: t('2 min', '2 min'), custo: t('260', '260'), corrige: t('refaz os dias tocados', 'redoes the touched days') }, ok: true, fb: t('Isso. Só o alarme paga por velocidade, e olha poucos campos. O número oficial vem do lote, que se refaz com calma. Diga na reunião que os dois podem diferir por alguns minutos, e por quê.', 'Right. Only the alarm pays for speed, and it looks at few fields. The official number comes from the batch, which can be redone calmly. Say in the meeting that the two may differ for some minutes, and why.') },
        { texto: t('Lote de hora em hora para o painel e o alarme', 'Hourly batch for the dashboard and the alarm'), valores: { painel: t('pronto às 6h20', 'ready at 6:20'), alarme: t('até 65 min', 'up to 65 min'), custo: t('210', '210'), corrige: t('refaz os dias tocados', 'redoes the touched days') }, ok: false, fb: t('É o mais barato e serve ao painel. O alarme chega uma hora depois da água.', 'It is the cheapest and serves the dashboard. The alarm arrives an hour after the water.') },
        { texto: t('Lote diário e alarme pelo Gold', 'Daily batch, alarm from Gold'), valores: { painel: t('pronto às 6h20', 'ready at 6:20'), alarme: t('no dia seguinte', 'the next day'), custo: t('150', '150'), corrige: t('refaz os dias tocados', 'redoes the touched days') }, ok: false, fb: t('Um alarme do dia seguinte é um relatório.', 'A next-day alarm is a report.') }],
      dicas: [t('São dois prazos diferentes. Precisam da mesma solução?', 'These are two different deadlines. Do they need the same solution?'), t('Risque quem estoura 300 e quem passa de 5 minutos.', 'Cross out whoever exceeds 300 and whoever takes more than 5 minutes.'), t('Lote para o painel e streaming só para o alarme.', 'Batch for the dashboard and streaming only for the alarm.')] },
    { tipo: 'marcar', quem: 'beaver', pergunta: t('Chegou o lote do dia 5, com as linhas abaixo. Marque as que obrigam a refazer um dia do Gold ANTERIOR ao dia 5.', 'The day 5 batch arrived with the rows below. Mark those that force a Gold day BEFORE day 5 to be redone.'),
      colunas: ['id', 'dia', 'litros', 'versao', t('no Silver hoje', 'in Silver now')],
      linhas: [['L40', '2026-03-05', '80', '1', ''], ['L22', '2026-03-03', '95', '2', t('versão 1', 'version 1')], ['L31', '2026-03-04', '60', '1', ''], ['L17', '2026-03-02', '70', '1', t('versão 2', 'version 2')], ['L41', '2026-03-05', '-3', '1', ''], ['L18', '2026-03-02', '55', '3', t('versão 3', 'version 3')], ['L33', '2026-03-04', '-9', '1', '']],
      certas: [1, 2], fb: t('A L22 corrige o dia 3 e a L31 é uma atrasada do dia 4. A L17 é mais velha que a do Silver, a L18 é repetida e a L33 vai para a quarentena: nenhuma muda o Gold. Refazer um dia a mais custa pouco; esquecer um, custa o número errado.', 'L22 corrects day 3 and L31 is a late arrival for day 4. L17 is older than Silver\'s, L18 is a repeat and L33 goes to quarantine: none changes Gold. Redoing one extra day costs little; forgetting one costs a wrong number.'),
      dicas: [t('Primeiro tire as do próprio dia 5. Das outras, quais mudam alguma coisa no Silver?', 'First remove those from day 5 itself. Of the others, which change anything in Silver?'), t('Compare a versao que chegou com a que está lá, e olhe se os litros prestam.', 'Compare the arriving versao with the stored one, and check whether litros is usable.'), t('L22 e L31.', 'L22 and L31.')] },
    { tipo: 'sql', transf: true, quem: 'brook', pergunta: t('Escreva os quatro arquivos. Eles rodam na ordem silver, casas, gold; testes.sql roda no fim e devolve uma linha por defeito, ou nenhuma. Motivos da quarentena, nesta ordem: json_invalido, sem_casa, litros_invalido.', 'Write the four files. They run in the order silver, casas, gold; testes.sql runs at the end and returns one row per defect, or none. Quarantine reasons, in this order: json_invalido, sem_casa, litros_invalido.'),
      esquema: ESQ, arquivos: [
        { nome: 'silver.sql', inicial: t('-- 1. separe as linhas ruins do lote :ds em quarentena(lote, linha, motivo)\n-- 2. grave as boas em silver_leituras(id_leitura, id_casa, data, litros, versao)\n', '-- 1. set the bad rows of batch :ds aside in quarentena(lote, linha, motivo)\n-- 2. store the good ones in silver_leituras(id_leitura, id_casa, data, litros, versao)\n'), solucao: SILVER },
        { nome: 'casas.sql', inicial: t('-- compare foto_casas do lote :ds com as versões abertas de dim_casas\n', '-- compare foto_casas of batch :ds with the open versions in dim_casas\n'), solucao: CASAS },
        { nome: 'gold.sql', inicial: t('-- refaça em gold_consumo(data, bairro, litros) só os dias que o lote tocou\n', '-- in gold_consumo(data, bairro, litros) redo only the days the batch touched\n'), solucao: GOLD },
        { nome: 'testes.sql', roda: false, inicial: t('-- um SELECT que devolve defeitos: Gold e Silver fecham por dia? Há casa com duas versões abertas?\n', '-- a SELECT that returns defects: do Gold and Silver match per day? Any house with two open versions?\n'), solucao: TESTES }],
      provas: [
        { nome: t('Duas noites calmas', 'Two quiet nights'), roteiro: [D(1), LOTE2, D(2)], consulta: VE, falha: t('Nem precisou de cheia: com dois lotes limpos alguma tabela já ficou diferente do prometido. Compare linha por linha abaixo.', 'It did not even take a flood: with two clean batches some table already differs from the promise. Compare row by row below.') },
        { nome: t('O lote chegou de novo', 'The batch arrived again'), roteiro: [D(1), D(1), LOTE2, D(2), D(2), D(2)], consulta: VE, falha: t('O mesmo lote rodou mais de uma vez e alguma tabela mudou. Procure um INSERT sem DELETE do lote ou sem ON CONFLICT.', 'The same batch ran more than once and some table changed. Look for an INSERT with no DELETE of the batch or no ON CONFLICT.') },
        { nome: t('Correção velha chega depois', 'An old correction arrives later'), roteiro: [D(1), lote(2, [lei('L1', 'C1', 1, 140, 3), lei('L1', 'C1', 1, 130, 2), lei('L4', 'C1', 2, 110)], C0), D(2), lote(3, [lei('L1', 'C1', 1, 130, 2), lei('L6', 'C2', 3, 20)], C0), D(3)], consulta: VE, falha: t('A versão 3 da L1 (140) chegou antes da versão 2 (130). O Silver ficou com a errada, ou o Gold do dia 1 não acompanhou.', 'Version 3 of L1 (140) arrived before version 2 (130). Silver kept the wrong one, or Gold for day 1 did not follow.') },
        { nome: t('Leitura atrasada', 'Late reading'), roteiro: [D(1), LOTE2, D(2), lote(3, [lei('L7', 'C2', 1, 9), lei('L8', 'C1', 3, 100)], C0), D(3)], consulta: VE_G, falha: t('No lote do dia 3 veio uma leitura do dia 1. O dia 1 inteiro precisa ser refeito (Ponte 89), o dia 2 fica como estava e o Gold de 2025 continua lá.', 'The day 3 batch brought a reading from day 1. Day 1 must be redone in full (Ponte 89), day 2 stays as it was and the 2025 Gold remains.') },
        { nome: t('A casa mudou de bairro', 'The house moved'), roteiro: [D(1), lote(2, [lei('L4', 'C1', 2, 110), lei('L9', 'C2', 1, 6)], [['C1', 'Ilha'], ['C2', 'Ponte'], ['C3', 'Ponte']]), D(2), lote(3, [lei('L10', 'C1', 1, 1), lei('L11', 'C77', 3, 4)], [['C1', 'Ilha'], ['C2', 'Ponte']]), D(3)], consulta: VE, falha: t('A C1 foi para a Ilha no dia 2. A leitura atrasada dela, do dia 1, ainda conta para a Ribeira. No dia 3 a C3 saiu da foto (fecha) e a C77 mediu sem estar no cadastro.', 'C1 moved to the Island on day 2. Its late reading from day 1 still counts for Ribeira. On day 3 C3 left the snapshot (it closes) and C77 measured without being registered.') },
        { nome: t('A foto veio corrigida', 'The snapshot came corrected'), roteiro: [D(1), lote(2, [lei('L4', 'C1', 2, 110)], [['C1', 'Ilha'], ['C2', 'Ponte'], ['C3', 'Ponte']]), D(2), LOTE2, D(2)], consulta: VE, falha: t('A foto do dia 2 dizia Ilha e foi reenviada: a C1 nunca saiu da Ribeira. Ao refazer o dia, desfaça primeiro o que ele gravou no histórico.', 'The day 2 snapshot said Island and was resent: C1 never left Ribeira. When redoing the day, first undo what it wrote in the history.') },
        { nome: t('Lote com defeito', 'Defective batch'), roteiro: [D(1), lote(2, [lei('L4', 'C1', 2, 110), '{"id":"L5","casa":"C2","dia":', '{"id":"L6","dia":"2026-03-02","litros":-1,"versao":1}', lei('L7', 'C2', 2, -5), lei('L8', 'C2', 2, '"muito"'), lei('L9', 'C3', 2, 0)], C0), D(2), D(2)], consulta: VE, falha: t('Quatro linhas ruins: uma cortada, uma sem casa, uma negativa e uma com texto. As duas boas passam, e 0 litro é bom. A noite não pode parar por causa delas.', 'Four bad rows: one cut short, one with no house, one negative and one with text. The two good ones go through, and 0 litres is good. The night must not stop because of them.') },
        { nome: t('A luz caiu', 'The power failed'), roteiro: [D(1), lote(2, [lei('L4', 'C1', 2, 110), lei('L7', 'C2', 1, 9), lei('L5', 'C2', 2, -60)], [['C1', 'Ilha'], ['C2', 'Ponte'], ['C3', 'Ponte']]), D(2, { cai: true }), D(2)], consulta: VE, falha: t('Derrubei a rodada depois de cada comando dos três arquivos e repeti do começo. Em algum ponto a repetição não chegou ao mesmo lugar.', 'I crashed the run after every command of the three files and repeated from the start. At some point the repeat did not reach the same place.') },
        { nome: t('Testes calados com dado bom', 'Tests quiet on good data'), espera: 'zero', roteiro: [D(1), lote(2, [lei('L4', 'C1', 2, 110), lei('L7', 'C77', 1, 9), lei('L5', 'C2', 2, -60)], [['C1', 'Ilha'], ['C2', 'Ponte'], ['C3', 'Ponte']]), D(2), T(2)], falha: t('Tudo certo na represa e testes.sql acusou defeito. Lembre: o Gold tem o dia 31/12, que o Silver não tem mais; casa que mudou tem uma versão fechada; linha em quarentena é esperada.', 'All is well at the dam and testes.sql flagged a defect. Remember: Gold has 31 December, which Silver no longer has; a house that moved has a closed version; a quarantined row is expected.') },
        { nome: t('Testes pegam o Gold adulterado', 'Tests catch a tampered Gold'), espera: 'alguma', roteiro: [D(1), LOTE2, D(2), "UPDATE gold_consumo SET litros = litros + 1 WHERE data = '2026-03-01' AND bairro = 'Ponte'", T(2)], falha: t('Pus 1 litro a mais na Ponte e testes.sql ficou calado. Compare o total do dia no Gold com o do Silver.', 'I added 1 litre to Ponte and testes.sql stayed quiet. Compare the day total in Gold with Silver\'s.') },
        { nome: t('Testes pegam o dia que sumiu', 'Tests catch the missing day'), espera: 'alguma', roteiro: [D(1), LOTE2, D(2), "DELETE FROM gold_consumo WHERE data = '2026-03-02'", T(2)], falha: t('Apaguei o dia 2 do Gold e testes.sql ficou calado. Parta do Silver com LEFT JOIN: o dia que falta não aparece num JOIN comum.', 'I deleted day 2 from Gold and testes.sql stayed quiet. Start from Silver with LEFT JOIN: a missing day does not show in a plain JOIN.') },
        { nome: t('Testes pegam a casa duplicada', 'Tests catch the duplicated house'), espera: 'alguma', roteiro: [D(1), LOTE2, D(2), "INSERT INTO dim_casas VALUES ('C2','Ilha','2026-03-02',NULL)", T(2)], falha: t('Abri uma segunda versão da C2 e testes.sql ficou calado. A partir de amanhã, a água dela contaria em dobro.', 'I opened a second version of C2 and testes.sql stayed quiet. From tomorrow, its water would count twice.') },
      ],
      fb: t('Doze provas, uma noite inteira, e o número das sete está certo. Você tem um pipeline que se pode repetir, corrigir e derrubar. Guarde os quatro arquivos: com outros nomes de tabela, eles servem de ponto de partida no trabalho.', 'Twelve proofs, a whole night, and the seven o\'clock number is right. You have a pipeline that can be repeated, corrected and knocked down. Keep the four files: with other table names, they are a starting point at work.'),
      dicas: [t('Monte um arquivo por vez e use Experimentar: o primeiro caso só precisa de silver, casas e gold simples. Cada peça veio de uma missão: quarentena (A fonte mudou), versão no upsert (Atualizar sem duplicar), desfazer e refazer o dia (A casa mudou), dias tocados (Refazer três dias).', 'Build one file at a time and use Try it: the first case only needs simple silver, casas and gold. Each piece came from a mission: quarantine (The source changed), version in the upsert (Update without duplicating), undo and redo the day (The house moved), touched days (Redo three days).'), t('Os dias tocados saem do próprio bronze: SELECT DISTINCT json_extract(corpo, \'$.dia\') do lote, protegido por json_valid. Ponha cada arquivo entre BEGIN e COMMIT. No teste, parta do Silver.', 'The touched days come from bronze itself: SELECT DISTINCT json_extract(corpo, \'$.dia\') of the batch, guarded by json_valid. Put each file between BEGIN and COMMIT. In the test, start from Silver.')] },
  ],
};
