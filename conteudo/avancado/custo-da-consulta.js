import { t, roda, tab, cod } from './_base.js';

const grupo = (arq, data, min, max, mb) => `('${arq}','${data}','id_casa',${mb[0]},'${min}','${max}'), ('${arq}','${data}','litros',${mb[1]},'${min}','${max}'), ('${arq}','${data}','observacao',${mb[2]},'${min}','${max}')`;
const ESQ = `CREATE TABLE pedacos (arquivo TEXT, data TEXT, coluna TEXT, mb INTEGER, menor_casa TEXT, maior_casa TEXT);
CREATE TABLE filtro (data TEXT, id_casa TEXT);
CREATE TABLE colunas_usadas (coluna TEXT);
INSERT INTO pedacos VALUES
 ${[grupo('a1', '2026-03-01', 'C001', 'C400', [10, 12, 90]), grupo('a2', '2026-03-01', 'C401', 'C900', [10, 11, 80]), grupo('b1', '2026-03-02', 'C001', 'C450', [9, 13, 95]), grupo('b2', '2026-03-02', 'C451', 'C900', [8, 12, 70])].join(',\n ')};
INSERT INTO filtro VALUES ('2026-03-02','C500');
INSERT INTO colunas_usadas VALUES ('id_casa'), ('litros');`;
const ESQ_L = `CREATE TABLE historico (id INTEGER PRIMARY KEY, consulta TEXT, gb_lidos REAL);
INSERT INTO historico VALUES (1,'painel_cheia',40), (2,'painel_cheia',40), (3,'painel_cheia',40), (4,'exportar_tudo',90), (5,'busca_casa',5), (6,'busca_casa',5), (7,'teste_ana',10), (8,'contas_mes',30), (9,'mapa',20);`;
const ESQ_C = `CREATE TABLE arquivos (data TEXT, arquivo TEXT, mb INTEGER, PRIMARY KEY (data, arquivo));
INSERT INTO arquivos VALUES
 ('2026-03-01','f01',30), ('2026-03-01','f02',25), ('2026-03-01','f03',31), ('2026-03-01','f04',28), ('2026-03-01','f05',20), ('2026-03-01','f06',10), ('2026-03-01','f07',5), ('2026-03-01','f08',400),
 ('2026-03-02','f01',12), ('2026-03-02','f02',300), ('2026-03-03','f01',3), ('2026-03-03','f02',4);`;
const D3 = roda({ ds: '2026-03-03' });

export default {
  id: 'custo-da-consulta', mundo: 10, estacao: 'cais', quem: 'brook',
  titulo: t('Quanto custa esta pergunta', 'What does this question cost'),
  resumo: t('Formato colunar, poda de partições, arquivos pequenos e a conta no fim do mês.', 'Columnar formats, partition pruning, small files and the bill at the end of the month.'),
  seo: { slug: 'parquet-particionamento-custo-de-consulta', titulo: t('Parquet, particionamento e custo de consulta: aula avançada', 'Parquet, partitioning and query cost: advanced lesson') },
  passos: [
    { tipo: 'fala', quem: 'brook', texto: t('O armazém cobra pelo que a consulta lê, e não pelo que ela mostra. Alguém deixou um SELECT * num painel que atualiza sozinho. A conta do mês chegou de barco, porque não coube no envelope.', 'The warehouse charges for what the query reads, not for what it shows. Someone left a SELECT * in a dashboard that refreshes itself. The monthly bill came by boat, because it did not fit in the envelope.') },
    { tipo: 'ideia', quem: 'brook', titulo: t('Ler menos em duas direções', 'Read less in two directions'),
      texto: t('Num CSV, os campos de uma linha ficam juntos: para somar litros, lê-se tudo. Num formato colunar, como o Parquet, os valores de uma coluna ficam juntos: lê-se só a coluna pedida, e ela comprime bem, porque valores parecidos são vizinhos. Isso corta para o lado. A partição corta para baixo: cada dia numa pasta, e a consulta de um dia nem abre as outras.', 'In a CSV the fields of a row sit together: to sum litres you read everything. In a columnar format, such as Parquet, the values of a column sit together: you read only the requested column, and it compresses well, because similar values are neighbours. That cuts sideways. The partition cuts downwards: each day in its folder, and a one-day query does not even open the others.'),
      mais: [
        tab([t('Consulta', 'Query'), t('O que lê', 'What it reads')], [['SELECT *', t('todas as colunas, todos os dias', 'every column, every day')], ["SELECT litros ... WHERE data = '2026-03-02'", t('1 coluna, 1 dia', '1 column, 1 day')], ["... WHERE substr(data, 1, 7) = '2026-03'", t('muitos bancos não conseguem podar: a coluna está dentro de uma função', 'many databases cannot prune: the column is inside a function')], ['SELECT * ... LIMIT 10', t('no BigQuery, em tabela sem agrupamento, cobra o mesmo que sem o LIMIT; outros motores podem parar antes', 'in BigQuery, on a table with no clustering, it costs the same as without LIMIT; other engines may stop early')]]),
        t('Dentro de cada arquivo, o Parquet divide as linhas em grupos e anota o menor e o maior valor de cada coluna. Se você procura a casa C500 e o grupo vai de C001 a C400, ele é pulado. Isso só funciona se os dados foram gravados em ordem: com as casas misturadas, todo grupo vai de C001 a C900 e nada se pula.', 'Inside each file Parquet splits rows into groups and notes the lowest and highest value of each column. If you look for house C500 and the group goes from C001 to C400, it is skipped. That only works if the data was written in order: with houses mixed up, every group goes from C001 to C900 and nothing is skipped.'),
        t('Partição demais também custa. Cada arquivo tem um preço fixo para abrir. Um milhão de arquivos de 50 KB demora mais que 400 de 128 MB com os mesmos dados.', 'Too many partitions also cost. Each file has a fixed price to open. A million files of 50 KB take longer than 400 of 128 MB with the same data.'),
      ] },
    { tipo: 'previsao', quem: 'beaver', pergunta: t('Uma tabela colunar tem 100 GB: 50 dias iguais, 10 colunas de tamanho igual, partição por dia. Quantos MB lê SELECT SUM(litros) ... WHERE data = \'2026-03-02\'? (1 GB = 1.000 MB; a coluna da partição vem do nome da pasta, sem custo.)', 'A columnar table has 100 GB: 50 equal days, 10 columns of equal size, partitioned by day. How many MB does SELECT SUM(litros) ... WHERE data = \'2026-03-02\' read? (1 GB = 1,000 MB; the partition column comes from the folder name, at no cost.)'),
      resposta: 200, fb: t('100.000 MB ÷ 50 dias ÷ 10 colunas = 200 MB. Quinhentas vezes menos que SELECT * na tabela toda, com o mesmo dado e o mesmo banco.', '100,000 MB ÷ 50 days ÷ 10 columns = 200 MB. Five hundred times less than SELECT * on the whole table, with the same data and the same database.'),
      dicas: [t('São dois cortes, um depois do outro.', 'There are two cuts, one after the other.'), t('Divida por 50 e depois por 10.', 'Divide by 50 and then by 10.'), t('200 MB.', '200 MB.')] },
    { tipo: 'sql', modo: 'consulta', quem: 'reed', pergunta: t('Faça o papel do banco antes de abrir os arquivos. A tabela `pedacos` diz quanto pesa cada coluna de cada arquivo e entre que casas ele vai. Para a data e a casa de `filtro` e as colunas de colunas_usadas, devolva uma linha: arquivos (quantos abrir), mb (quanto ler). Se nenhum serve, 0 e 0.', 'Play the database before it opens any file. The table `pedacos` says how much each column of each file weighs and which houses it spans. For the date and house in `filtro` and the columns in colunas_usadas, return one row: arquivos (how many to open), mb (how much to read). If none fits, 0 and 0.'),
      esquema: ESQ, arquivos: [{ nome: 'poda.sql', inicial: `SELECT COUNT(*) AS arquivos, SUM(mb) AS mb
FROM pedacos;`, solucao: `SELECT COUNT(DISTINCT p.arquivo) AS arquivos, COALESCE(SUM(p.mb), 0) AS mb
FROM pedacos p
JOIN filtro f ON p.data = f.data
             AND f.id_casa BETWEEN p.menor_casa AND p.maior_casa
WHERE p.coluna IN (SELECT coluna FROM colunas_usadas);` }],
      provas: [
        { nome: t('A casa C500 no dia 2', 'House C500 on day 2'), roteiro: [roda()], falha: t('Só o b2 é do dia 2 e contém a C500. Dele se leem id_casa (8) e litros (12): 1 arquivo, 20 MB.', 'Only b2 is from day 2 and contains C500. From it you read id_casa (8) and litros (12): 1 file, 20 MB.') },
        { nome: t('SELECT * por descuido', 'A careless SELECT *'), roteiro: ["INSERT INTO colunas_usadas VALUES ('observacao')", roda()], falha: t('Com a coluna observacao na lista, o mesmo arquivo passa a custar 90 MB. É uma coluna de texto comprido, quase nunca olhada.', 'With observacao in the list, the same file now costs 90 MB. It is a long text column, almost never looked at.') },
        { nome: t('Dados gravados sem ordem', 'Data written out of order'), roteiro: ["UPDATE pedacos SET menor_casa = 'C001', maior_casa = 'C900'", roda()], falha: t('Agora todo arquivo pode conter a C500, e os dois do dia 2 precisam ser abertos: 2 arquivos, 42 MB.', 'Now every file may contain C500, and both day 2 files must be opened: 2 files, 42 MB.') },
        { nome: t('Nas pontas e fora', 'At the edges and outside'), roteiro: ["UPDATE filtro SET id_casa = 'C451'", roda()], falha: t('A C451 é a menor do b2: a ponta conta.', 'C451 is the lowest in b2: the edge counts.') },
        { nome: t('Dia sem arquivo', 'Day with no file'), roteiro: ["UPDATE filtro SET data = '2026-04-01'", roda()], falha: t('Nenhum arquivo é de abril: a resposta é 0 e 0, e não 0 e vazio.', 'No file is from April: the answer is 0 and 0, not 0 and empty.') },
      ],
      fb: t('É assim que o motor decide o que ler, só com os metadados. Repare no terceiro caso: gravar em ordem de casa valeu metade da leitura, sem mudar a consulta.', 'This is how the engine decides what to read, with metadata alone. Look at the third case: writing in house order was worth half the reading, without changing the query.'),
      dicas: [t('São três cortes: o dia, a faixa de casas e as colunas.', 'There are three cuts: the day, the range of houses and the columns.'), t('Junte com filtro por data e BETWEEN menor_casa AND maior_casa. Cada arquivo tem várias linhas em pedacos: conte os distintos.', 'Join with filtro by date and BETWEEN menor_casa AND maior_casa. Each file has several rows in pedacos: count distinct ones.')] },
    { tipo: 'escolha', quem: 'reed', pergunta: t('A tabela de leituras recebe 60 GB por dia, de 2 milhões de casas. Quase toda consulta pede poucos dias, e muitas pedem uma casa. Como organizar?', 'The readings table receives 60 GB per day, from 2 million houses. Almost every query asks for a few days, and many ask for one house. How should it be organised?'),
      opcoes: [
        { texto: t('Partição por casa, já que muitas consultas procuram uma casa só e assim abrem uma pasta', 'Partition by house, since many queries look for a single house and so open one folder'), ok: false, fb: t('Seriam 2 milhões de pastas com arquivos minúsculos, e um relatório de um dia abriria todas elas.', 'That would be 2 million folders with tiny files, and a one-day report would open every one of them.') },
        { texto: t('Partição por dia e por casa, para atender os dois tipos de consulta com o menor corte possível', 'Partition by day and house, to serve both kinds of query with the smallest possible cut'), ok: false, fb: t('São 2 milhões de pastas novas por dia, com uns 30 KB cada. O tempo vai embora abrindo arquivo.', 'That is 2 million new folders a day, of about 30 KB each. The time goes into opening files.') },
        { texto: t('Partição por hora do dia, para que cada pasta fique pequena e a leitura seja sempre leve', 'Partition by hour of the day, so each folder stays small and reading is always light'), ok: false, fb: t('Ajudaria se as consultas pedissem horas. Aqui elas pedem dias, e a busca por casa continuaria lendo tudo do dia.', 'It would help if queries asked for hours. Here they ask for days, and the search by house would still read the whole day.') },
        { texto: t('Partição por dia, com as linhas de cada dia gravadas em ordem de casa (agrupamento)', 'Partition by day, with each day\'s rows written in house order (clustering)'), ok: true, fb: t('Isso. A pasta do dia corta por data, e a ordem dentro dela deixa o menor e o maior valor pularem quase tudo na busca por casa. São uns 470 arquivos de 128 MB por dia.', 'Right. The day folder cuts by date, and the order inside it lets the lowest and highest values skip almost everything in the search by house. That is about 470 files of 128 MB per day.') }],
      dicas: [t('Quantas pastas cada proposta cria por dia, e de que tamanho?', 'How many folders does each proposal create per day, and how large?'), t('A casa precisa ser pasta para ser pulada, ou basta a ordem?', 'Must the house be a folder to be skipped, or is order enough?'), t('Dia como partição, casa como ordem.', 'Day as partition, house as order.')] },
    { tipo: 'previsao', quem: 'brook', pergunta: t('Um painel se atualiza a cada 5 minutos, dia e noite, por 30 dias. Cada atualização lê 1,2 GB. O armazém cobra 5,00 por TB lido (1 TB = 1.000 GB). Quanto custa por mês? Use duas casas decimais.', 'A dashboard refreshes every 5 minutes, day and night, for 30 days. Each refresh reads 1.2 GB. The warehouse charges 5.00 per TB read (1 TB = 1,000 GB). What does it cost per month? Use two decimals.'),
      resposta: 51.84, tolerancia: 0.01, fb: t('12 por hora × 24 × 30 = 8.640 leituras. × 1,2 GB = 10.368 GB = 10,368 TB. × 5,00 = 51,84. Se os dados mudam uma vez por hora, atualizar de hora em hora custa 4,32 e mostra o mesmo. Preço simulado.', '12 per hour × 24 × 30 = 8,640 reads. × 1.2 GB = 10,368 GB = 10.368 TB. × 5.00 = 51.84. If the data changes once an hour, refreshing hourly costs 4.32 and shows the same. Simulated price.'),
      dicas: [t('Quantas atualizações há em 30 dias?', 'How many refreshes are there in 30 days?'), t('8.640 × 1,2 GB, passado para TB, vezes 5.', '8,640 × 1.2 GB, converted to TB, times 5.'), t('51,84.', '51.84.')] },
    { tipo: 'sql', modo: 'consulta', quem: 'brook', pergunta: t('Por onde começar a economizar? Some gb_lidos por consulta, ordene da mais cara para a mais barata (empate: nome) e devolva só as primeiras que, juntas, chegam a pelo menos 80% do total. Colunas: consulta, gb.', 'Where to start saving? Sum gb_lidos per consulta, order from most to least expensive (tie: name) and return only the first ones that together reach at least 80% of the total. Columns: consulta, gb.'),
      esquema: ESQ_L, arquivos: [{ nome: 'mais_caras.sql', inicial: `SELECT consulta, SUM(gb_lidos) AS gb
FROM historico
GROUP BY consulta;`, solucao: `WITH por_consulta AS (
  SELECT consulta, SUM(gb_lidos) AS gb FROM historico GROUP BY consulta
), acumulado AS (
  SELECT consulta, gb,
         SUM(gb) OVER (ORDER BY gb DESC, consulta ROWS UNBOUNDED PRECEDING) - gb AS antes,
         SUM(gb) OVER () AS total
  FROM por_consulta
)
SELECT consulta, gb FROM acumulado WHERE antes < 0.8 * total;` }],
      provas: [
        { nome: t('O mês de março', 'The month of March'), roteiro: [roda()], falha: t('Total 280, alvo 224. painel_cheia (120) + exportar_tudo (90) = 210, ainda falta: entra contas_mes (30), que passa do alvo. A que atravessa a linha dos 80% conta.', 'Total 280, target 224. painel_cheia (120) + exportar_tudo (90) = 210, not enough: contas_mes (30) comes in and passes the target. The one crossing the 80% line counts.') },
        { nome: t('Empate no tamanho', 'A tie in size'), roteiro: ["UPDATE historico SET gb_lidos = 10; DELETE FROM historico WHERE id IN (2, 3, 6)", roda()], falha: t('Seis consultas com 10 GB cada: 80% de 60 é 48, são 5 delas, em ordem de nome. Sem ROWS, as empatadas somam todas juntas.', 'Six queries of 10 GB each: 80% of 60 is 48, so 5 of them, in name order. Without ROWS, tied rows are all summed together.') },
        { nome: t('Uma consulta leva tudo', 'One query takes it all'), roteiro: ["INSERT INTO historico VALUES (10,'mapa',5000)", roda()], falha: t('O mapa sozinho já passa de 80%: devolva só ele.', 'mapa alone already exceeds 80%: return only it.') },
      ],
      fb: t('Três consultas em seis explicam o mês. Trocar o SELECT * de exportar_tudo e espaçar o painel_cheia rende mais do que um mês de ajustes finos nas outras.', 'Three queries out of six explain the month. Replacing the SELECT * in exportar_tudo and spacing out painel_cheia pays more than a month of fine-tuning the rest.'),
      dicas: [t('Some por consulta e depois faça um acumulado do maior para o menor.', 'Sum per query and then build a running total from largest to smallest.'), t('Entra quem tem, ANTES dela, menos de 80% acumulado. Use SUM(gb) OVER (ORDER BY gb DESC, consulta ROWS UNBOUNDED PRECEDING) − gb.', 'A query gets in if the running total BEFORE it is under 80%. Use SUM(gb) OVER (ORDER BY gb DESC, consulta ROWS UNBOUNDED PRECEDING) − gb.')] },
    { tipo: 'sql', modo: 'consulta', transf: true, quem: 'beaver', pergunta: t('Planeje a compactação. Só partições de antes de :ds e só arquivos com menos de 32 MB. Em cada data, em ordem de nome, forme grupos: o grupo de um arquivo é 1 + (soma dos MB dos anteriores ÷ 128, sem a sobra). Grupo de um arquivo só não vale o trabalho. Colunas: data, grupo, arquivos, mb.', 'Plan the compaction. Only partitions before :ds and only files under 32 MB. On each date, in name order, form groups: a file\'s group is 1 + (sum of the MB of the previous ones ÷ 128, dropping the remainder). A group with a single file is not worth the work. Columns: data, grupo, arquivos, mb.'),
      esquema: ESQ_C, arquivos: [{ nome: 'compactar.sql', inicial: '', solucao: `WITH pequenos AS (
  SELECT data, mb,
         SUM(mb) OVER (PARTITION BY data ORDER BY arquivo ROWS UNBOUNDED PRECEDING) - mb AS antes
  FROM arquivos
  WHERE mb < 32 AND data < :ds
)
SELECT data, 1 + antes / 128 AS grupo, COUNT(*) AS arquivos, SUM(mb) AS mb
FROM pequenos
GROUP BY data, 1 + antes / 128
HAVING COUNT(*) > 1;` }],
      provas: [
        { nome: t('Dia 3, olhando para trás', 'Day 3, looking back'), roteiro: [D3], falha: t('No dia 1 há 7 pequenos. Os cinco primeiros começam antes de 128 MB, e o f06 começa com 134: grupo 2, com o f07. O dia 2 tem um pequeno só. O dia 3 ainda está recebendo dados.', 'Day 1 has 7 small files. The first five start before 128 MB, and f06 starts at 134: group 2, with f07. Day 2 has a single small file. Day 3 is still receiving data.') },
        { nome: t('Pequenos espalhados', 'Scattered small files'), roteiro: ["INSERT INTO arquivos VALUES ('2026-03-02','f03',31), ('2026-03-02','f04',32), ('2026-03-02','f05',9)", D3], falha: t('No dia 2 os pequenos são f01, f03 e f05. O f04 tem 32 MB exatos e fica fora; o f02, de 300, não pode entrar na soma.', 'On day 2 the small ones are f01, f03 and f05. f04 has exactly 32 MB and stays out; f02, with 300, must not enter the sum.') },
        { nome: t('Um dia depois', 'One day later'), roteiro: [roda({ ds: '2026-03-04' })], falha: t('Em :ds = dia 4, o dia 3 já fechou e entra no plano, com f01 e f02.', 'With :ds = day 4, day 3 has closed and enters the plan, with f01 and f02.') },
        { nome: t('Exatos 128 MB antes', 'Exactly 128 MB before'), roteiro: ["DELETE FROM arquivos; INSERT INTO arquivos VALUES ('2026-03-01','a',31), ('2026-03-01','b',31), ('2026-03-01','c',31), ('2026-03-01','d',31), ('2026-03-01','e',4), ('2026-03-01','f',7), ('2026-03-01','g',8)", D3], falha: t('Antes do arquivo f há exatamente 128 MB: ele abre o grupo 2.', 'Before file f there are exactly 128 MB: it opens group 2.') },
      ],
      fb: t('Sete arquivos viram dois, e a leitura do dia 1 abre 3 em vez de 8. Iceberg e Delta fazem isso com um comando, mas quem escolhe o tamanho, a hora e o que deixar em paz é você. Depois de compactar, os arquivos velhos ocupam espaço até a limpeza de versões.', 'Seven files become two, and reading day 1 opens 3 instead of 8. Iceberg and Delta do this with one command, but you choose the size, the time and what to leave alone. After compacting, the old files take up space until old versions are cleaned.'),
      dicas: [t('Filtre primeiro, some depois: os arquivos grandes não entram no acumulado.', 'Filter first, sum later: large files do not enter the running total.'), t('antes = SUM(mb) OVER (PARTITION BY data ORDER BY arquivo ROWS UNBOUNDED PRECEDING) − mb. Agrupe por data e 1 + antes / 128, com HAVING COUNT(*) > 1.', 'antes = SUM(mb) OVER (PARTITION BY data ORDER BY arquivo ROWS UNBOUNDED PRECEDING) − mb. Group by data and 1 + antes / 128, with HAVING COUNT(*) > 1.')] },
  ],
};
