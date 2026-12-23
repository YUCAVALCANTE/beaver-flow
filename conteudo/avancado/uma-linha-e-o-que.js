import { t, roda, tab, cod } from './_base.js';

const ESQ = `CREATE TABLE casas (id_casa TEXT PRIMARY KEY, bairro TEXT);
CREATE TABLE leituras (id_leitura TEXT PRIMARY KEY, id_casa TEXT, data TEXT, litros INTEGER);
CREATE TABLE contas (id_conta TEXT PRIMARY KEY, id_casa TEXT, valor INTEGER);
INSERT INTO casas VALUES ('C1','Ribeira'), ('C2','Ribeira'), ('C3','Ponte');
INSERT INTO leituras VALUES ('L1','C1','2026-03-01',120), ('L2','C1','2026-03-02',130), ('L3','C1','2026-03-03',110), ('L4','C2','2026-03-01',90), ('L5','C2','2026-03-02',95), ('L6','C3','2026-03-01',150);
INSERT INTO contas VALUES ('F1','C1',50), ('F2','C2',30), ('F3','C3',45);`;

const ESQ_FATO = `CREATE TABLE silver_leituras (id_leitura TEXT PRIMARY KEY, id_casa TEXT, data TEXT, litros INTEGER);
CREATE TABLE silver_casas (id_casa TEXT PRIMARY KEY, bairro TEXT);
CREATE TABLE dim_casa (id_casa TEXT PRIMARY KEY, bairro TEXT NOT NULL);
CREATE TABLE fato_consumo (id_casa TEXT NOT NULL REFERENCES dim_casa, data TEXT NOT NULL, litros INTEGER, leituras INTEGER, PRIMARY KEY (id_casa, data));
INSERT INTO silver_casas VALUES ('C1','Ribeira'), ('C2','Ponte');
INSERT INTO silver_leituras VALUES ('L1','C1','2026-03-01',60), ('L2','C1','2026-03-01',70), ('L3','C1','2026-03-02',110), ('L4','C2','2026-03-01',90);`;
const VE_FATO = `SELECT 'casa' AS o_que, id_casa, bairro AS detalhe, NULL AS litros, NULL AS leituras FROM dim_casa
UNION ALL SELECT 'consumo', id_casa, data, litros, leituras FROM fato_consumo`;

const ESQ_NIVEL = `CREATE TABLE nivel_diario (reservatorio TEXT, data TEXT, nivel_m3 INTEGER, saida_m3 INTEGER, PRIMARY KEY (reservatorio, data));
INSERT INTO nivel_diario VALUES ('Alto','2026-03-01',500,40), ('Alto','2026-03-02',480,45), ('Alto','2026-03-31',450,50),
 ('Baixo','2026-03-01',200,20), ('Baixo','2026-03-30',210,25), ('Alto','2026-04-01',440,30), ('Baixo','2026-04-01',205,22);`;

export default {
  id: 'uma-linha-e-o-que', mundo: 3, estacao: 'oficina', quem: 'beaver',
  titulo: t('Uma linha é o quê?', 'What is one row?'),
  resumo: t('Grão, fato e dimensão: modelar para a soma nunca dobrar sozinha.', 'Grain, facts and dimensions: modelling so a sum never doubles by itself.'),
  seo: { slug: 'modelagem-dimensional-grao-fato-dimensao', titulo: t('Modelagem dimensional: grão, fato e dimensão na prática (avançado)', 'Dimensional modelling: grain, facts and dimensions in practice (advanced)') },
  passos: [
    { tipo: 'fala', quem: 'beaver', texto: t('A diretoria pediu consumo e valor cobrado por bairro na mesma tabela. Fiz uma junção caprichada e a Ribeira faturou quase três vezes o que faturou de verdade. A consulta não deu erro nenhum.', 'The board asked for usage and amount billed per neighbourhood in one table. I wrote a careful join and Ribeira billed almost three times its real figure. The query raised no error at all.') },
    { tipo: 'ideia', quem: 'beaver', titulo: t('Declare o grão antes da primeira coluna', 'Declare the grain before the first column'),
      texto: t('Grão é a resposta para "uma linha desta tabela é o quê?". Em leituras, uma linha é uma medição. Em contas, uma linha é a cobrança de uma casa. São grãos diferentes. Quando você junta as duas pela casa, cada conta se repete uma vez por leitura, e a soma do valor cresce junto.', 'Grain is the answer to "one row of this table is what?". In leituras, one row is one measurement. In contas, one row is the bill of one house. These are different grains. When you join them by house, each bill repeats once per reading, and the summed amount grows with it.'),
      mais: [
        cod(`SELECT c.id_casa, l.id_leitura, l.litros, f.valor
FROM casas c
JOIN leituras l ON l.id_casa = c.id_casa
JOIN contas   f ON f.id_casa = c.id_casa
WHERE c.id_casa = 'C1';`),
        tab(['id_casa', 'id_leitura', 'litros', 'valor'], [['C1', 'L1', 120, 50], ['C1', 'L2', 130, 50], ['C1', 'L3', 110, 50]], t('A conta de 50 apareceu três vezes: SUM(valor) dá 150', 'The bill of 50 appears three times: SUM(valor) gives 150')),
        t('O conserto é levar cada tabela ao mesmo grão antes de juntar: some as leituras por casa, some as contas por casa, e só então junte. SUM(DISTINCT valor) parece resolver, até duas casas pagarem o mesmo valor.', 'The fix is to bring each table to the same grain before joining: sum the readings per house, sum the bills per house, and only then join. SUM(DISTINCT valor) seems to solve it, until two houses pay the same amount.'),
        t('Desse cuidado nasce o modelo em estrela. A tabela fato guarda acontecimentos medidos, num grão declarado, com números que se somam. As dimensões guardam o contexto que filtra e agrupa: a casa, o bairro, o calendário. Muitas linhas na fato, uma linha por coisa na dimensão.', 'The star schema grows out of that care. The fact table stores measured events, at a declared grain, with numbers that add up. Dimensions store the context that filters and groups: the house, the neighbourhood, the calendar. Many rows in the fact, one row per thing in the dimension.'),
      ] },
    { tipo: 'classificar', quem: 'brook', pergunta: t('Estamos desenhando a fato de consumo, com grão "uma casa em um dia". Onde mora cada coluna?', 'We are designing the usage fact, with grain "one house on one day". Where does each column live?'),
      categorias: [{ id: 'medida', nome: t('Medida da fato', 'Measure in the fact') }, { id: 'chave', nome: t('Chave da fato', 'Key of the fact') }, { id: 'dim', nome: t('Atributo de dimensão', 'Dimension attribute') }, { id: 'fora', nome: t('Não cabe neste grão', 'Does not fit this grain') }],
      itens: [
        { texto: t('Litros gastos pela casa no dia', 'Litres used by the house on the day'), cat: 'medida' }, { texto: t('Identificador da casa', 'House identifier'), cat: 'chave' }, { texto: t('Data do consumo', 'Date of the usage'), cat: 'chave' },
        { texto: t('Bairro onde fica a casa', 'Neighbourhood where the house is'), cat: 'dim' }, { texto: t('Se a data cai em feriado', 'Whether the date is a holiday'), cat: 'dim' }, { texto: t('Valor da conta do mês inteiro', 'Amount of the bill for the whole month'), cat: 'fora' }, { texto: t('Quantas leituras formaram o total', 'How many readings made up the total'), cat: 'medida' }],
      fb: t('A conta mensal tem outro grão: repetida em cada dia, ela seria somada 30 vezes. Ela pede uma fato própria, "uma casa em um mês". Feriado é atributo do calendário, e não do consumo.', 'The monthly bill has another grain: repeated on each day, it would be summed 30 times. It needs its own fact, "one house in one month". Holiday is an attribute of the calendar, not of the usage.'),
      dicas: [t('Pergunte: isso se mede, identifica ou descreve?', 'Ask: is this measured, does it identify or does it describe?'), t('A conta é por mês. Quantas linhas do mês ela apareceria?', 'The bill is per month. On how many rows of the month would it appear?'), t('Medida: litros e quantidade de leituras. Chave: casa e data. Dimensão: bairro e feriado. Fora: conta do mês.', 'Measure: litres and number of readings. Key: house and date. Dimension: neighbourhood and holiday. Out: monthly bill.')] },
    { tipo: 'sql', modo: 'consulta', quem: 'beaver', pergunta: t('Conserte a consulta: uma linha por bairro, com litros e valor corretos. Bairro sem conta ou sem leitura aparece com 0.', 'Fix the query: one row per neighbourhood, with correct litres and valor. A neighbourhood with no bill or no reading shows 0.'),
      esquema: ESQ, arquivos: [{ nome: 'consumo_e_valor.sql', inicial: `SELECT c.bairro,
       SUM(l.litros) AS litros,
       SUM(f.valor)  AS valor
FROM casas c
JOIN leituras l ON l.id_casa = c.id_casa
JOIN contas   f ON f.id_casa = c.id_casa
GROUP BY c.bairro;`, solucao: `WITH consumo AS (
  SELECT id_casa, SUM(litros) AS litros FROM leituras GROUP BY id_casa
), cobranca AS (
  SELECT id_casa, SUM(valor) AS valor FROM contas GROUP BY id_casa
)
SELECT c.bairro,
       SUM(COALESCE(s.litros, 0)) AS litros,
       SUM(COALESCE(b.valor, 0))  AS valor
FROM casas c
LEFT JOIN consumo  s ON s.id_casa = c.id_casa
LEFT JOIN cobranca b ON b.id_casa = c.id_casa
GROUP BY c.bairro;` }],
      provas: [
        { nome: t('Os três bairros de hoje', 'Today\'s houses'), roteiro: [roda()], falha: t('A Ribeira cobrou 80 (50 + 30). Se deu mais, a conta foi repetida uma vez por leitura.', 'Ribeira billed 80 (50 + 30). If you got more, the bill was repeated once per reading.') },
        { nome: t('Duas casas pagam o mesmo valor', 'Two houses pay the same amount'), roteiro: ["UPDATE contas SET valor = 50 WHERE id_casa = 'C2'", roda()], falha: t('Agora C1 e C2 pagam 50 cada, e a Ribeira soma 100. SUM(DISTINCT) conta o 50 uma vez só.', 'Now C1 and C2 pay 50 each, so Ribeira adds up to 100. SUM(DISTINCT) counts the 50 only once.') },
        { nome: t('Casa com conta e sem leitura', 'House with a bill and no reading'), roteiro: ["INSERT INTO casas VALUES ('C4','Ilha'); INSERT INTO contas VALUES ('F4','C4',20)", roda()], falha: t('A C4, da Ilha, tem conta mínima e nenhuma leitura. A Ilha precisa aparecer com litros 0 e valor 20.', 'C4, on the Island, has a minimum bill and no reading. The Island must show litres 0 and valor 20.') },
        { nome: t('Casa com duas contas', 'House with two bills'), roteiro: ["INSERT INTO contas VALUES ('F5','C3',15); INSERT INTO leituras VALUES ('L7','C3','2026-03-02',140)", roda()], falha: t('A C3 agora tem duas contas e duas leituras. A repetição acontece nos dois sentidos: os litros também podem dobrar.', 'C3 now has two bills and two readings. The repetition happens both ways: the litres can double too.') },
      ],
      fb: t('Cada tabela chegou ao grão "uma linha por casa" antes da junção, e aí nada tem como se repetir. Esse formato (somar em CTEs, juntar depois) é o que se procura numa revisão de código de análise.', 'Each table reached the grain "one row per house" before the join, so nothing can repeat. That shape (sum in CTEs, join afterwards) is what people look for when reviewing analytics code.'),
      dicas: [t('Quantas linhas cada tabela tem por casa? Reduza as duas para uma linha por casa antes de juntar.', 'How many rows per house does each table have? Reduce both to one row per house before joining.'), t('Duas CTEs com GROUP BY id_casa e LEFT JOIN a partir de casas. COALESCE troca o vazio por 0.', 'Two CTEs with GROUP BY id_casa and LEFT JOIN starting from casas. COALESCE turns empty into 0.')] },
    { tipo: 'sql', quem: 'brook', pergunta: t('Carregue a estrela: dim_casa e fato_consumo no grão casa × dia. Leitura de casa sem cadastro vai para a casa \'?\', bairro \'SEM CADASTRO\'. O script refaz tudo a cada rodada.', 'Load the star: dim_casa and fato_consumo at house × day grain. Readings from unregistered houses go to house \'?\', neighbourhood \'SEM CADASTRO\'. The script rebuilds everything on each run.'),
      esquema: ESQ_FATO, arquivos: [{ nome: 'estrela.sql', inicial: t(`DELETE FROM fato_consumo;
DELETE FROM dim_casa;

-- a dimensão: as casas de silver_casas e mais a casa '?'

-- a fato: uma linha por casa e dia, com litros e leituras
`, `DELETE FROM fato_consumo;
DELETE FROM dim_casa;

-- the dimension: houses from silver_casas plus the house '?'

-- the fact: one row per house and day, with litros and leituras
`), solucao: `DELETE FROM fato_consumo;
DELETE FROM dim_casa;

INSERT INTO dim_casa SELECT id_casa, bairro FROM silver_casas;
INSERT INTO dim_casa VALUES ('?', 'SEM CADASTRO');

INSERT INTO fato_consumo
SELECT COALESCE(d.id_casa, '?'), l.data, SUM(l.litros), COUNT(*)
FROM silver_leituras l
LEFT JOIN dim_casa d ON d.id_casa = l.id_casa
GROUP BY COALESCE(d.id_casa, '?'), l.data;` }],
      provas: [
        { nome: t('Carga do dia', 'Today\'s load'), roteiro: [roda()], consulta: VE_FATO, falha: t('A C1 teve duas leituras no dia 01: no grão casa × dia isso é uma linha só, com 130 litros e 2 leituras. A dimensão tem as casas e mais a \'?\'.', 'C1 had two readings on day 01: at house × day grain that is a single row, with 130 litres and 2 readings. The dimension has the houses plus \'?\'.') },
        { nome: t('Casas sem cadastro', 'Unregistered houses'), roteiro: ["INSERT INTO silver_leituras VALUES ('L8','C77','2026-03-01',40), ('L9','C78','2026-03-01',35)", roda()], consulta: VE_FATO, falha: t('Duas casas desconhecidas mediram no mesmo dia. As duas somam na linha da casa \'?\': 75 litros. Se elas somem, o total do rio não fecha com o Silver.', 'Two unknown houses measured on the same day. Both add up in the row of house \'?\': 75 litres. If they vanish, the river total does not match Silver.') },
        { nome: t('Rodar de novo com correção', 'Run again with a correction'), roteiro: [roda(), "UPDATE silver_leituras SET litros = 100 WHERE id_leitura = 'L4'; UPDATE silver_casas SET bairro = 'Ilha' WHERE id_casa = 'C2'", roda()], consulta: VE_FATO, falha: t('Na segunda rodada houve correção no Silver. A estrela precisa refletir o Silver de agora, sem sobras da rodada anterior.', 'On the second run Silver had a correction. The star must reflect Silver as it is now, with no leftovers from the previous run.') },
      ],
      fb: t('A casa \'?\' é o membro desconhecido: a leitura continua na soma e o problema fica visível no painel, com nome. Com chave estrangeira ligada, ela também impede fato sem dimensão.', 'House \'?\' is the unknown member: the reading stays in the sum and the problem is visible on the dashboard, with a name. With foreign keys on, it also prevents facts without a dimension.'),
      dicas: [t('Comece pela dimensão. A fato precisa saber quais casas existem.', 'Start with the dimension. The fact needs to know which houses exist.'), t('LEFT JOIN com dim_casa e COALESCE(d.id_casa, \'?\'). Agrupe por essa mesma expressão e pela data.', 'LEFT JOIN with dim_casa and COALESCE(d.id_casa, \'?\'). Group by that same expression and by the date.')] },
    { tipo: 'sql', modo: 'consulta', transf: true, quem: 'beaver', pergunta: t('nivel_diario é uma foto por reservatório e dia. Devolva por mês: saida (total que saiu) e nivel_final (soma da ÚLTIMA foto de cada reservatório no mês). Colunas: mes, saida, nivel_final.', 'nivel_diario is one snapshot per reservoir and day. Return per month: saida (total that left) and nivel_final (sum of the LAST snapshot of each reservoir in the month). Columns: mes, saida, nivel_final.'),
      esquema: ESQ_NIVEL, arquivos: [{ nome: 'nivel_do_mes.sql', inicial: t('-- mes no formato 2026-03: substr(data, 1, 7)\n', '-- mes as 2026-03: substr(data, 1, 7)\n'), solucao: `WITH fotos AS (
  SELECT substr(data, 1, 7) AS mes, nivel_m3, saida_m3,
         ROW_NUMBER() OVER (PARTITION BY reservatorio, substr(data, 1, 7) ORDER BY data DESC) AS n
  FROM nivel_diario
)
SELECT mes, SUM(saida_m3) AS saida, SUM(CASE WHEN n = 1 THEN nivel_m3 END) AS nivel_final
FROM fotos
GROUP BY mes;` }],
      provas: [
        { nome: t('Março e abril', 'March and April'), roteiro: [roda()], falha: t('Em março a última foto do Alto é do dia 31 (450) e a do Baixo é do dia 30 (210): nível final 660. Água que saiu se soma no tempo; nível, não.', 'In March the last snapshot of Alto is day 31 (450) and of Baixo is day 30 (210): final level 660. Water that left adds up over time; level does not.') },
        { nome: t('Reservatório novo no meio do mês', 'New reservoir mid-month'), roteiro: ["INSERT INTO nivel_diario VALUES ('Novo','2026-04-10',90,5), ('Novo','2026-04-12',110,6), ('Alto','2026-04-12',430,31)", roda()], falha: t('Em abril cada reservatório tem a sua última data: Alto dia 12, Baixo dia 1, Novo dia 12. Procurar a última data do mês inteiro perde o Baixo.', 'In April each reservoir has its own last date: Alto day 12, Baixo day 1, Novo day 12. Looking for the last date of the whole month loses Baixo.') },
        { nome: t('Níveis iguais', 'Equal levels'), roteiro: ["UPDATE nivel_diario SET nivel_m3 = 300", roda()], falha: t('Com todos os níveis em 300, dois reservatórios somam 600. SUM(DISTINCT) engoliria um deles.', 'With every level at 300, two reservoirs add up to 600. SUM(DISTINCT) would swallow one of them.') },
      ],
      fb: t('Nível é uma medida semiaditiva: soma entre reservatórios, mas não entre dias. Saldo de conta, estoque e número de assinantes são iguais. Quem modela marca isso na documentação da fato, porque a ferramenta de painel vai somar tudo por padrão.', 'Level is a semi-additive measure: it adds across reservoirs, but not across days. Account balances, stock and subscriber counts are the same. Whoever models it writes that in the fact documentation, because the dashboard tool will sum everything by default.'),
      dicas: [t('São duas regras de soma na mesma consulta. Marque primeiro qual foto é a última de cada reservatório em cada mês.', 'There are two summing rules in the same query. First flag which snapshot is the last of each reservoir in each month.'), t('ROW_NUMBER com PARTITION BY reservatorio e mês, ordem de data decrescente; depois um CASE dentro do SUM.', 'ROW_NUMBER with PARTITION BY reservatorio and month, date descending; then a CASE inside the SUM.')] },
  ],
};
