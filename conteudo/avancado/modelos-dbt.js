import { t, roda, tab, cod } from './_base.js';

const TAB_B = 'CREATE TABLE bronze_leituras (id TEXT, casa TEXT, litros TEXT, medido_em TEXT, recebido_em TEXT);\nCREATE TABLE bronze_casas (id_casa TEXT PRIMARY KEY, bairro TEXT);\nINSERT INTO bronze_casas VALUES (\'C1\',\'Ribeira\'), (\'C2\',\'Ponte\');\n';
const LINHAS = `INSERT INTO bronze_leituras VALUES
 ('L1','C1','120','2026-03-01 08:00','2026-03-01 09:00'), ('L2','C2','90','2026-03-01 10:00','2026-03-01 11:00'),
 ('L3','C1','130','2026-03-02 08:00','2026-03-02 09:00'), ('L2','C2','95','2026-03-01 10:00','2026-03-02 11:00');`;
const ESQ = TAB_B + LINHAS;
const STG = `SELECT id AS id_leitura, casa AS id_casa, CAST(litros AS INTEGER) AS litros,
       date(medido_em) AS data, recebido_em
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY id ORDER BY recebido_em DESC) AS n
  FROM {{ source('bronze', 'leituras') }}
)
WHERE n = 1`;
const CASAS = "SELECT id_casa, bairro FROM {{ source('bronze', 'casas') }}";
const FONTES = ['bronze.leituras', 'bronze.casas'];
const ins = l => `INSERT INTO bronze_leituras VALUES ${l.map(r => `(${r.map(x => x == null ? 'NULL' : `'${x}'`).join(',')})`).join(', ')}`;

export default {
  id: 'modelos-dbt', mundo: 9, estacao: 'oficina', quem: 'brook',
  titulo: t('Modelos que se conhecem', 'Models that know each other'),
  resumo: t('ref, source, camada de staging e modelos incrementais no estilo do dbt, rodando de verdade.', 'ref, source, a staging layer and incremental models in dbt style, really running.'),
  seo: { slug: 'dbt-modelos-incrementais-ref-staging', titulo: t('dbt na prática: ref, staging e modelos incrementais (avançado)', 'dbt in practice: ref, staging and incremental models (advanced)') },
  passos: [
    { tipo: 'fala', quem: 'brook', texto: t('Herdei 40 scripts numerados: 01, 02, 02b, 02b_final. Só rodam nessa ordem, e a ordem mora na cabeça de quem saiu. Quero que os próprios modelos digam de quem dependem.', 'I inherited 40 numbered scripts: 01, 02, 02b, 02b_final. They only run in that order, and the order lives in the head of someone who left. I want the models themselves to say what they depend on.') },
    { tipo: 'ideia', quem: 'brook', titulo: t('Escreva o SELECT; a ferramenta cuida do resto', 'Write the SELECT; the tool does the rest'),
      texto: t('No dbt, um modelo é um arquivo com um SELECT. O nome do arquivo vira o nome da tabela. Em vez de escrever o nome de outra tabela, você escreve ref(\'nome\') para um modelo e source(\'origem\', \'tabela\') para um dado que veio de fora. É lendo esses ref que o dbt descobre a ordem e desenha a linhagem.', 'In dbt, a model is a file with a SELECT. The file name becomes the table name. Instead of writing another table\'s name, you write ref(\'name\') for a model and source(\'origin\', \'table\') for data from outside. By reading those refs dbt works out the order and draws the lineage.'),
      mais: [
        cod(`-- visitas_por_dia.sql
{{ config(materialized='table') }}

SELECT data, COUNT(*) AS visitas
FROM {{ ref('stg_visitas') }}
GROUP BY data`),
        t('materialized diz como guardar. view: nada é guardado, a consulta roda a cada leitura. table: refaz a tabela inteira a cada rodada. incremental: na primeira vez cria tudo e, nas seguintes, só processa o que o seu filtro deixar passar.', 'materialized says how to store. view: nothing is stored, the query runs on every read. table: rebuilds the whole table on each run. incremental: creates everything the first time and afterwards processes only what your filter lets through.'),
        t('As camadas do dbt conversam com Bronze, Silver e Gold. Um modelo de staging por tabela de origem: ali se renomeia, converte o tipo e tira repetição, e mais ninguém lê a origem direto. Daí para a frente, todo mundo parte do mesmo dado limpo.', 'dbt layers match Bronze, Silver and Gold. One staging model per source table: there you rename, cast and deduplicate, and nobody else reads the source directly. From there on, everyone starts from the same clean data.'),
      ] },
    { tipo: 'ordenar', quem: 'brook', pergunta: t('Leia os quatro modelos e ponha na ordem em que o dbt precisa construir.', 'Read the four models and put them in the order dbt must build them.'),
      codigo: `-- aviso_do_dia.sql
SELECT ... FROM {{ ref('stg_leituras') }}
JOIN {{ ref('casas_em_alta') }} USING (id_casa)

-- casas_em_alta.sql
SELECT ... FROM {{ ref('consumo_por_casa') }}
WHERE litros > 500

-- stg_leituras.sql
SELECT ... FROM {{ source('bronze', 'leituras') }}

-- consumo_por_casa.sql
SELECT ... FROM {{ ref('stg_leituras') }}
GROUP BY id_casa`,
      itens: ['stg_leituras', 'consumo_por_casa', 'casas_em_alta', 'aviso_do_dia'].map(x => t(x, x)),
      fb: t('Só há uma ordem possível, e ela está nos ref. O aviso cita stg_leituras, que fica pronto cedo, mas também espera casas_em_alta. Ninguém numerou nada.', 'Only one order is possible, and it is in the refs. aviso_do_dia names stg_leituras, which is ready early, but it also waits for casas_em_alta. Nobody numbered anything.'),
      dicas: [t('Qual modelo não dá ref em ninguém?', 'Which model has no ref at all?'), t('Um modelo entra quando todos os seus ref já estão prontos. source não conta: já existe.', 'A model gets in when all its refs are ready. source does not count: it already exists.'), t('stg_leituras, consumo_por_casa, casas_em_alta, aviso_do_dia.', 'stg_leituras, consumo_por_casa, casas_em_alta, aviso_do_dia.')] },
    { tipo: 'sql', modo: 'dbt', quem: 'brook', pergunta: t('Este projeto funciona na máquina de quem fez e quebra numa base nova. Os dois modelos escrevem nomes de tabela direto. Conserte para o dbt enxergar as dependências.', 'This project works on its author\'s machine and breaks on a fresh database. Both models write table names directly. Fix them so dbt can see the dependencies.'),
      esquema: ESQ, fontes: FONTES, prontos: { stg_leituras: STG, stg_casas: CASAS },
      arquivos: [
        { nome: 'consumo_diario', inicial: `{{ config(materialized='table') }}

SELECT l.data, c.bairro, SUM(l.litros) AS litros
FROM stg_leituras l
JOIN stg_casas c ON c.id_casa = l.id_casa
GROUP BY l.data, c.bairro`, solucao: `{{ config(materialized='table') }}

SELECT l.data, c.bairro, SUM(l.litros) AS litros
FROM {{ ref('stg_leituras') }} l
JOIN {{ ref('stg_casas') }} c ON c.id_casa = l.id_casa
GROUP BY l.data, c.bairro` },
        { nome: 'maior_dia', inicial: `{{ config(materialized='table') }}

SELECT bairro, MAX(litros) AS recorde
FROM consumo_diario
GROUP BY bairro`, solucao: `{{ config(materialized='table') }}

SELECT bairro, MAX(litros) AS recorde
FROM {{ ref('consumo_diario') }}
GROUP BY bairro` }],
      provas: [
        { nome: t('Base nova', 'Fresh database'), roteiro: [roda()], consulta: 'SELECT * FROM maior_dia', falha: t('Numa base vazia, um modelo rodou antes daquele de que depende.', 'On an empty database, a model ran before the one it depends on.') },
        { nome: t('Segunda noite, dado novo', 'Second night, new data'), roteiro: [roda(), ins([['L9', 'C2', '400', '2026-03-03 08:00', '2026-03-03 09:00']]), roda()], consulta: 'SELECT * FROM maior_dia', falha: t('Na segunda noite as tabelas já existem e nada quebra, mas maior_dia leu o consumo_diario de ontem. O recorde da Ponte devia ser 400.', 'On the second night the tables already exist and nothing breaks, but maior_dia read yesterday\'s consumo_diario. Ponte\'s record should be 400.') },
      ],
      fb: t('Com ref, a ordem sai do código. O segundo caso é o traiçoeiro: sem ref, o projeto roda sem erro e entrega o dado de ontem.', 'With ref, the order comes from the code. The second case is the treacherous one: without ref the project runs with no error and delivers yesterday\'s data.'),
      dicas: [t('Todo FROM e JOIN que aponta para outro modelo precisa ser ref.', 'Every FROM and JOIN pointing to another model must be a ref.'), t('São três trocas: stg_leituras, stg_casas e consumo_diario viram {{ ref(\'...\') }}.', 'Three swaps: stg_leituras, stg_casas and consumo_diario become {{ ref(\'...\') }}.')] },
    { tipo: 'sql', modo: 'dbt', quem: 'reed', pergunta: t('Escreva stg_leituras a partir de source(\'bronze\', \'leituras\'). Colunas: id_leitura, id_casa, litros (inteiro), data (só o dia de medido_em) e recebido_em. Uma linha por leitura: vale a recebida por último. Leitura sem casa fica de fora.', 'Write stg_leituras from source(\'bronze\', \'leituras\'). Columns: id_leitura, id_casa, litros (integer), data (only the day of medido_em) and recebido_em. One row per reading: the last received wins. Readings with no house stay out.'),
      esquema: ESQ, fontes: FONTES,
      arquivos: [{ nome: 'stg_leituras', inicial: t("{{ config(materialized='view') }}\n\n-- a origem traz: id, casa, litros (texto), medido_em, recebido_em\nSELECT *\nFROM {{ source('bronze', 'leituras') }}\n", "{{ config(materialized='view') }}\n\n-- the source brings: id, casa, litros (text), medido_em, recebido_em\nSELECT *\nFROM {{ source('bronze', 'leituras') }}\n"), solucao: `{{ config(materialized='view') }}

SELECT id AS id_leitura, casa AS id_casa,
       CAST(litros AS INTEGER) AS litros,
       date(medido_em) AS data, recebido_em
FROM (
  SELECT *, ROW_NUMBER() OVER (PARTITION BY id ORDER BY recebido_em DESC) AS n
  FROM {{ source('bronze', 'leituras') }}
)
WHERE n = 1 AND casa IS NOT NULL` }],
      provas: [
        { nome: t('Renomear, converter, deduplicar', 'Rename, cast, deduplicate'), roteiro: [roda()], consulta: 'SELECT * FROM stg_leituras', falha: t('São 3 leituras. A L2 vale 95, recebida por último. litros precisa ser número: em texto, "95" é maior que "120".', 'There are 3 readings. L2 is worth 95, the last received. litros must be a number: as text, "95" is greater than "120".') },
        { nome: t('A última versão perdeu a casa', 'The last version lost the house'), roteiro: [ins([['L3', null, '130', '2026-03-02 08:00', '2026-03-03 09:00'], ['L7', null, '10', '2026-03-02 08:00', '2026-03-02 09:00']]), roda()], consulta: 'SELECT * FROM stg_leituras', falha: t('A versão mais nova da L3 veio sem casa. Se você filtra o vazio antes de escolher a última, ressuscita a versão velha. Escolha primeiro, filtre depois.', 'The newest version of L3 came with no house. If you filter empties before picking the last, you bring the old version back. Pick first, filter later.') },
      ],
      fb: t('O staging é o único lugar que conhece os nomes estranhos da origem. Quando a origem mudar, conserta-se um arquivo.', 'Staging is the only place that knows the source\'s odd names. When the source changes, one file gets fixed.'),
      dicas: [t('Duas camadas: a de dentro numera as versões, a de fora escolhe, renomeia e converte.', 'Two layers: the inner one numbers the versions, the outer one picks, renames and casts.'), t('CAST(litros AS INTEGER), date(medido_em), ROW_NUMBER por id com recebido_em DESC. O filtro da casa fica junto do n = 1.', 'CAST(litros AS INTEGER), date(medido_em), ROW_NUMBER by id with recebido_em DESC. The house filter sits next to n = 1.')] },
    { tipo: 'ideia', quem: 'reed', titulo: t('Incremental: a tabela que se lembra', 'Incremental: the table that remembers'),
      texto: t('Num modelo incremental, o bloco is_incremental() só entra na consulta quando a tabela já existe e ninguém pediu para refazer tudo. Dentro dele, {{ this }} é a própria tabela, como a última rodada a deixou.', 'In an incremental model, the is_incremental() block only joins the query when the table already exists and nobody asked for a full rebuild. Inside it, {{ this }} is the table itself, as the last run left it.'),
      mais: [
        cod(`{{ config(materialized='incremental', unique_key='id_visita') }}

SELECT id_visita, pagina, data
FROM {{ ref('stg_visitas') }}
{% if is_incremental() %}
WHERE data >= (SELECT MAX(data) FROM {{ this }})
{% endif %}`),
        t('unique_key diz o que fazer com linha que já existe: substituir. Sem ela, o dbt só acrescenta. Se a mesma chave vier duas vezes no lote novo, muitos bancos param com erro.', 'unique_key says what to do with a row that already exists: replace it. Without it, dbt only appends. If the same key comes twice in the new batch, many databases stop with an error.'),
        t('dbt run --full-refresh ignora a memória e refaz do zero. É a saída quando a regra muda, e também a prova final de um modelo incremental: rodando aos poucos ou de uma vez, o resultado deveria ser o mesmo.', 'dbt run --full-refresh ignores the memory and rebuilds from scratch. It is the way out when the rule changes, and also the ultimate test of an incremental model: running bit by bit or all at once, the result should be the same.'),
      ] },
    { tipo: 'sql', modo: 'dbt', quem: 'reed', pergunta: t('Torne fato_leituras incremental, com uma linha por id_leitura. Cada rodada relê os últimos 3 dias (a partir da maior data já gravada, menos 3 dias), para pegar atrasos e correções.', 'Make fato_leituras incremental, with one row per id_leitura. Each run rereads the last 3 days (from the highest date already stored, minus 3 days), to catch late rows and corrections.'),
      esquema: ESQ, fontes: FONTES, prontos: { stg_leituras: STG },
      arquivos: [{ nome: 'fato_leituras', inicial: `{{ config(materialized='incremental') }}

SELECT id_leitura, id_casa, litros, data
FROM {{ ref('stg_leituras') }}
{% if is_incremental() %}
WHERE data > (SELECT MAX(data) FROM {{ this }})
{% endif %}`, solucao: `{{ config(materialized='incremental', unique_key='id_leitura') }}

SELECT id_leitura, id_casa, litros, data
FROM {{ ref('stg_leituras') }}
{% if is_incremental() %}
WHERE data >= (SELECT date(MAX(data), '-3 days') FROM {{ this }})
{% endif %}` }],
      provas: [
        { nome: t('Três noites', 'Three nights'), roteiro: [roda(), roda(), ins([['L4', 'C1', '70', '2026-03-03 08:00', '2026-03-03 09:00']]), roda()], consulta: 'SELECT * FROM fato_leituras', falha: t('Depois de três rodadas há leitura repetida ou faltando. Ao reler dias já gravados, a unique_key substitui em vez de somar.', 'After three runs there is a repeated or missing reading. When rereading stored days, unique_key replaces instead of adding.') },
        { nome: t('Atrasada e corrigida', 'Late and corrected'), roteiro: [roda(), ins([['L5', 'C2', '33', '2026-03-01 23:00', '2026-03-04 09:00'], ['L3', 'C1', '131', '2026-03-02 08:00', '2026-03-04 09:00']]), roda()], consulta: 'SELECT * FROM fato_leituras', falha: t('A L5 é do dia 1 e chegou agora; a L3, do dia 2, foi corrigida. As duas estão na faixa de 3 dias.', 'L5 is from day 1 and arrived now; L3, from day 2, was corrected. Both are inside the 3-day range.') },
        { nome: t('A origem limpou o passado', 'The source purged the past'), roteiro: [roda(), "DELETE FROM bronze_leituras WHERE recebido_em < '2026-03-02'", ins([['L6', 'C1', '10', '2026-03-05 08:00', '2026-03-05 09:00']]), roda()], consulta: 'SELECT * FROM fato_leituras', falha: t('A L1 saiu da origem e sumiu do fato. Um modelo incremental guarda o que já tinha; table refaz do zero e perde.', 'L1 left the source and vanished from the fact. An incremental model keeps what it had; table rebuilds from scratch and loses it.') },
        { nome: t('Atraso de 10 dias, e o conserto', 'A 10-day delay, and the fix'), roteiro: [ins([['L8', 'C1', '10', '2026-03-20 08:00', '2026-03-20 09:00']]), roda(), ins([['L9', 'C1', '44', '2026-03-10 08:00', '2026-03-21 09:00']]), roda()], consulta: 'SELECT * FROM fato_leituras', falha: t('A L9 é de 10 dias antes da última data. Fora da faixa combinada, ela espera a próxima carga completa. Ler tudo a cada noite pega a L9, mas deixa de ser incremental.', 'L9 is 10 days before the last date. Outside the agreed range, it waits for the next full refresh. Reading everything each night catches L9, but stops being incremental.') },
        { nome: t('--full-refresh', '--full-refresh'), roteiro: [roda(), ins([['L9', 'C1', '44', '2026-02-10 08:00', '2026-03-21 09:00']]), roda(), roda({ cheia: true })], consulta: 'SELECT * FROM fato_leituras', falha: t('Na carga completa o filtro sai de cena e a L9, muito antiga, precisa entrar. O filtro tem que estar dentro do is_incremental().', 'In a full refresh the filter leaves the stage and the very old L9 must come in. The filter has to be inside is_incremental().') },
      ],
      fb: t('Reler 3 dias com unique_key cobre atraso e correção. Muitas equipes fazem uma carga completa por semana para recolher o que passou da faixa.', 'Rereading 3 days with unique_key covers lateness and corrections. Many teams run a weekly full refresh to pick up what fell outside the range.'),
      dicas: [t('Falta a unique_key, e o filtro só olha para a frente.', 'The unique_key is missing, and the filter only looks forward.'), t('WHERE data >= (SELECT date(MAX(data), \'-3 days\') FROM {{ this }}), dentro do bloco.', 'WHERE data >= (SELECT date(MAX(data), \'-3 days\') FROM {{ this }}), inside the block.')] },
    { tipo: 'sql', modo: 'dbt', transf: true, quem: 'brook', pergunta: t('Escreva consumo_diario incremental: data, bairro, litros e ultimo_recebido (o maior recebido_em do grupo). A cada rodada, refaça inteiros só os dias que receberam leitura nova desde o maior ultimo_recebido gravado. Bairro vem de stg_casas; casa sem cadastro fica em \'SEM CADASTRO\'.', 'Write an incremental consumo_diario: data, bairro, litros and ultimo_recebido (the highest recebido_em of the group). On each run, rebuild in full only the days that got new readings since the highest stored ultimo_recebido. Bairro comes from stg_casas; unregistered houses go to \'SEM CADASTRO\'.'),
      esquema: ESQ, fontes: FONTES, prontos: { stg_leituras: STG, stg_casas: CASAS },
      arquivos: [{ nome: 'consumo_diario', inicial: t("{{ config(materialized='incremental', unique_key=['data', 'bairro']) }}\n\n", "{{ config(materialized='incremental', unique_key=['data', 'bairro']) }}\n\n"), solucao: `{{ config(materialized='incremental', unique_key=['data', 'bairro']) }}

SELECT l.data,
       COALESCE(c.bairro, 'SEM CADASTRO') AS bairro,
       SUM(l.litros) AS litros,
       MAX(l.recebido_em) AS ultimo_recebido
FROM {{ ref('stg_leituras') }} l
LEFT JOIN {{ ref('stg_casas') }} c ON c.id_casa = l.id_casa
{% if is_incremental() %}
WHERE l.data IN (
  SELECT data FROM {{ ref('stg_leituras') }}
  WHERE recebido_em > (SELECT MAX(ultimo_recebido) FROM {{ this }})
)
{% endif %}
GROUP BY 1, 2` }],
      provas: [
        { nome: t('Primeira rodada', 'First run'), roteiro: [roda()], consulta: 'SELECT * FROM consumo_diario', falha: t('Dia 1: Ribeira 120 e Ponte 95. Dia 2: Ribeira 130.', 'Day 1: Ribeira 120 and Ponte 95. Day 2: Ribeira 130.') },
        { nome: t('Leitura nova num dia que já existia', 'New reading on an existing day'), roteiro: [roda(), ins([['L5', 'C1', '7', '2026-03-01 23:00', '2026-03-04 09:00']]), roda()], consulta: 'SELECT * FROM consumo_diario', falha: t('Chegaram mais 7 litros no dia 1 da Ribeira, que tinha 120: o certo é 127. Se deu 7, a rodada somou só a linha nova e trocou o total antigo por ela. O dia inteiro precisa ser relido.', '7 more litres arrived for Ribeira on day 1, which had 120: the right total is 127. If you got 7, the run summed only the new row and replaced the old total with it. The whole day must be reread.') },
        { nome: t('Só os dias tocados', 'Only the touched days'), roteiro: [roda(), "UPDATE bronze_casas SET bairro = 'Ilha' WHERE id_casa = 'C2'", ins([['L6', 'C1', '10', '2026-03-03 08:00', '2026-03-03 09:00']]), roda()], consulta: 'SELECT * FROM consumo_diario', falha: t('Só o dia 3 recebeu leitura nova. A C2 mudou de bairro no cadastro e o dia 1 não foi tocado, então ele fica como estava, com a Ponte.', 'Only day 3 got a new reading. C2 changed neighbourhood in the list and day 1 was not touched, so it stays as it was, with Ponte.') },
        { nome: t('Noite sem novidade e casa sem cadastro', 'Quiet night and unregistered house'), roteiro: [roda(), roda(), ins([['L7', 'C9', '15', '2026-03-02 08:00', '2026-03-05 09:00'], ['L8', 'C8', '5', '2026-03-02 08:00', '2026-03-05 09:00']]), roda()], consulta: 'SELECT * FROM consumo_diario', falha: t('A C8 e a C9 não estão no cadastro: 20 litros em SEM CADASTRO no dia 2, somados numa linha só. E a Ribeira do dia 2 continua com 130.', 'C8 and C9 are not registered: 20 litres in SEM CADASTRO on day 2, summed in a single row. And Ribeira on day 2 keeps 130.') },
      ],
      fb: t('Esse é o ponto em que quase todo modelo incremental de soma erra: o filtro escolhe os dias, e a soma relê o dia inteiro. Limite que ficou: se todas as leituras de um bairro saírem de um dia, a linha velha dele permanece, porque a unique_key só troca o que voltou. Para isso, troque a partição do dia inteira, como na missão dos três dias.', 'This is where almost every incremental aggregate goes wrong: the filter picks the days, and the sum rereads the whole day. A limit remains: if every reading of a neighbourhood leaves a day, its old row stays, because unique_key only replaces what came back. For that, replace the whole day partition, as in the three-days mission.'),
      dicas: [t('O filtro responde "quais dias mudaram?", e não "quais linhas são novas?".', 'The filter answers "which days changed?", not "which rows are new?".'), t('WHERE l.data IN (SELECT data FROM stg WHERE recebido_em > (SELECT MAX(ultimo_recebido) FROM {{ this }})). Agrupe pelo bairro já com o COALESCE.', 'WHERE l.data IN (SELECT data FROM stg WHERE recebido_em > (SELECT MAX(ultimo_recebido) FROM {{ this }})). Group by the neighbourhood with the COALESCE already applied.')] },
  ],
};
