import { t, roda, tab, cod } from './_base.js';

const ESQ = `CREATE TABLE bronze_eventos (id_evento TEXT PRIMARY KEY, corpo TEXT);
INSERT INTO bronze_eventos VALUES
 ('E1','{"versao":1,"casa":"C1","litros":120}'),
 ('E2','{"versao":1,"casa":"C2","litros":0}'),
 ('E3','{"versao":2,"id_casa":"C3","consumo_litros":90,"sensor":"novo"}');`;
const TABS = `CREATE TABLE bronze_eventos (id_evento TEXT PRIMARY KEY, corpo TEXT);
CREATE TABLE silver_leituras (id_evento TEXT PRIMARY KEY, id_casa TEXT NOT NULL, litros REAL NOT NULL CHECK (litros >= 0));
CREATE TABLE quarentena (id_evento TEXT PRIMARY KEY, corpo TEXT, motivo TEXT NOT NULL);`;
const ESQ_Q = `${TABS}
INSERT INTO bronze_eventos VALUES
 ('E1','{"casa":"C1","litros":120}'), ('E2','{"casa":"C2","litros":-4}'), ('E3','{"litros":80}'), ('E4','{"casa":"C4","litros":15'), ('E5','{"casa":"C5","litros":0}');`;
const ESQ_V3 = `${TABS}
INSERT INTO bronze_eventos VALUES
 ('E1','{"versao":1,"casa":"C1","litros":120}'),
 ('E2','{"versao":2,"id_casa":"C2","consumo_litros":90}'),
 ('E3','{"versao":3,"id_casa":"C3","consumo":{"valor":1.5,"unidade":"m3"}}'),
 ('E4','{"versao":3,"id_casa":"C4","consumo":{"valor":300,"unidade":"L"}}');
INSERT INTO silver_leituras VALUES ('E1','C1',120), ('E2','C2',90);
INSERT INTO quarentena SELECT id_evento, corpo, 'versao_desconhecida' FROM bronze_eventos WHERE id_evento IN ('E3','E4');`;
const VE = `SELECT 'silver' AS onde, id_evento, id_casa, litros, NULL AS motivo FROM silver_leituras
UNION ALL SELECT 'quarentena', id_evento, NULL, NULL, motivo FROM quarentena`;

export default {
  id: 'fonte-mudou', mundo: 5, estacao: 'comportas', quem: 'reed',
  titulo: t('A fonte mudou sem avisar', 'The source changed unannounced'),
  resumo: t('Contrato de dados, versões de JSON, quarentena com motivo e reprocesso do que ficou parado.', 'Data contracts, JSON versions, quarantine with reasons and reprocessing what was held back.'),
  seo: { slug: 'contrato-de-dados-quarentena-json', titulo: t('Contrato de dados, evolução de esquema e quarentena: aula avançada', 'Data contracts, schema evolution and quarantine: advanced lesson') },
  passos: [
    { tipo: 'fala', quem: 'reed', texto: t('Os medidores ganharam um programa novo. O campo litros virou consumo_litros, ninguém avisou, e a nossa carga passou a gravar vazio. Três semanas de vazio, com tudo verde.', 'The meters got new software. The field litros became consumo_litros, nobody told us, and our load started storing empty values. Three weeks of empty values, all green.') },
    { tipo: 'ideia', quem: 'reed', titulo: t('Guarde o que veio, prometa o que entrega', 'Keep what came, promise what you deliver'),
      texto: t('O Bronze guarda o JSON como chegou, sem interpretar. A leitura acontece no caminho para o Silver, e lá vale um contrato: quais campos, de que tipo, em que unidade, com que prazo e quem avisa antes de mudar.', 'Bronze keeps the JSON as it arrived, without interpreting it. Reading happens on the way to Silver, where a contract applies: which fields, of what type, in which unit, by when, and who warns before a change.'),
      mais: [
        cod(`SELECT id_evento,
       json_extract(corpo, '$.casa')          AS id_casa,
       json_extract(corpo, '$.consumo.valor') AS valor   -- campo dentro de campo
FROM bronze_eventos;`, t('Campo que não existe vira NULL, sem erro: foi assim que três semanas passaram', 'A missing field becomes NULL, with no error: that is how three weeks went by')),
        t('Nem toda mudança quebra. Campo novo e opcional não atrapalha quem não o lê. Renomear, tirar um campo ou mudar o tipo quebra. A pior é a mudança de sentido: o campo se chama igual, o tipo é o mesmo, e a unidade passou de litros para metros cúbicos. Nenhum esquema acusa, só um teste de faixa ou uma conversa.', 'Not every change breaks things. A new optional field does not bother those who do not read it. Renaming, removing a field or changing its type breaks. The worst is a change of meaning: same field name, same type, and the unit went from litres to cubic metres. No schema flags it, only a range test or a conversation.'),
        t('Quem produz pode mudar sem quebrar ninguém em três tempos: escreve o campo novo junto com o antigo, espera os leitores passarem para o novo e só então tira o velho. Em inglês, expand and contract.', 'A producer can change without breaking anyone in three beats: write the new field along with the old one, wait for readers to move, and only then drop the old one. The name is expand and contract.'),
      ] },
    { tipo: 'classificar', quem: 'brook', pergunta: t('O time dos medidores mandou a lista do que quer mudar. Para o nosso Silver, que lê casa e litros, o que acontece com cada mudança?', 'The meters team sent a list of planned changes. For our Silver, which reads casa and litros, what does each change do?'),
      categorias: [{ id: 'segue', nome: t('Segue funcionando', 'Keeps working') }, { id: 'para', nome: t('Quebra, e dá para perceber', 'Breaks, and you can notice') }, { id: 'mente', nome: t('Número errado em silêncio', 'Wrong number in silence') }],
      itens: [
        { texto: t('Incluir o campo opcional modelo_sensor', 'Add the optional field modelo_sensor'), cat: 'segue' },
        { texto: t('Trocar litros por texto, como "120 L", com o CHECK de número ligado no Silver', 'Turn litros into text such as "120 L", with a numeric CHECK on in Silver'), cat: 'para' },
        { texto: t('Mandar litros em metros cúbicos, com o mesmo nome', 'Send litros in cubic metres, under the same name'), cat: 'mente' },
        { texto: t('Mandar casa com outro sistema de códigos, que por acaso coincide com casas existentes', 'Send casa in another code system that happens to match existing houses'), cat: 'mente' },
        { texto: t('Tirar o campo casa, que no Silver é NOT NULL', 'Drop the field casa, which is NOT NULL in Silver'), cat: 'para' },
        { texto: t('Trocar a ordem dos campos dentro do JSON', 'Change the order of the fields inside the JSON'), cat: 'segue' }],
      fb: t('As que mentem são as perigosas: a carga roda, o tipo bate e o número está errado. Contra elas, o contrato precisa dizer a unidade e o significado, e um teste precisa vigiar a faixa.', 'The lying ones are the dangerous ones: the load runs, the type matches and the number is wrong. Against them the contract must state the unit and the meaning, and a test must watch the range.'),
      dicas: [t('Pergunte em cada uma: a gravação dá erro, ou passa?', 'Ask for each: does the write fail, or go through?'), t('JSON é lido pelo nome do campo, e a posição não conta. O que nenhum CHECK consegue ver?', 'JSON is read by field name, and position does not count. What can no CHECK see?'), t('Segue: campo opcional e ordem. Quebra: texto e campo tirado. Silêncio: unidade e códigos.', 'Works: optional field and order. Breaks: text and dropped field. Silence: unit and codes.')] },
    { tipo: 'sql', modo: 'consulta', quem: 'reed', pergunta: t('Leia as versões 1 e 2 na mesma consulta. Colunas: id_evento, id_casa, litros. Na versão 1 os campos são casa e litros; na 2, id_casa e consumo_litros.', 'Read versions 1 and 2 in the same query. Columns: id_evento, id_casa, litros. In version 1 the fields are casa and litros; in 2, id_casa and consumo_litros.'),
      esquema: ESQ, arquivos: [{ nome: 'ler_eventos.sql', inicial: `SELECT id_evento,
       json_extract(corpo, '$.casa')   AS id_casa,
       json_extract(corpo, '$.litros') AS litros
FROM bronze_eventos;`, solucao: `SELECT id_evento,
       CASE json_extract(corpo, '$.versao')
         WHEN 1 THEN json_extract(corpo, '$.casa')
         WHEN 2 THEN json_extract(corpo, '$.id_casa') END AS id_casa,
       CASE json_extract(corpo, '$.versao')
         WHEN 1 THEN json_extract(corpo, '$.litros')
         WHEN 2 THEN json_extract(corpo, '$.consumo_litros') END AS litros
FROM bronze_eventos;` }],
      provas: [
        { nome: t('As duas versões', 'Both versions'), roteiro: [roda()], falha: t('São três eventos, um deles na versão 2. A E2 mede 0 litro, e isso é diferente de vazio.', 'There are three events, one of them in version 2. E2 measures 0 litres, which is different from empty.') },
        { nome: t('Campo antigo com outro sentido', 'Old field with another meaning'), roteiro: [`INSERT INTO bronze_eventos VALUES ('E9','{"versao":2,"id_casa":"C9","consumo_litros":70,"litros":9999}')`, roda()], falha: t('Na versão 2, o campo litros voltou como o total acumulado do medidor: 9999. Quem usa COALESCE(litros, consumo_litros) pega o errado. Decida pela versão.', 'In version 2, litros came back as the meter\'s running total: 9999. COALESCE(litros, consumo_litros) picks the wrong one. Decide by the version.') },
        { nome: t('Zero na versão 2', 'Zero in version 2'), roteiro: [`INSERT INTO bronze_eventos VALUES ('E8','{"consumo_litros":0,"id_casa":"C8","versao":2}')`, roda()], falha: t('A E8 mede 0 na versão 2, com os campos em outra ordem.', 'E8 measures 0 in version 2, with the fields in another order.') },
      ],
      fb: t('Uma consulta, duas versões, e a decisão escrita. O número da versão dentro do evento é o que torna isso seguro: sem ele, só resta adivinhar pelo formato.', 'One query, two versions, and the decision written down. The version number inside the event is what makes this safe: without it, all you can do is guess from the shape.'),
      dicas: [t('Que campo do JSON diz como ler os outros?', 'Which JSON field tells you how to read the others?'), t('CASE json_extract(corpo, \'$.versao\') WHEN 1 THEN ... WHEN 2 THEN ... END, uma vez para cada coluna.', 'CASE json_extract(corpo, \'$.versao\') WHEN 1 THEN ... WHEN 2 THEN ... END, once per column.')] },
    { tipo: 'ideia', quem: 'brook', titulo: t('Quarentena com motivo', 'Quarantine with a reason'),
      texto: t('Linha ruim tem três destinos possíveis. Derrubar a carga inteira para por causa de uma linha. Descartar esconde a perda. A quarentena guarda a linha como veio, com o motivo, e deixa a água boa passar.', 'A bad row has three possible fates. Failing the whole load stops everything because of one row. Dropping it hides the loss. Quarantine keeps the row as it came, with the reason, and lets the good water through.'),
      mais: [
        cod(`WITH lido AS (
  SELECT id_evento, corpo,
         CASE WHEN json_valid(corpo) THEN json_extract(corpo, '$.casa') END AS id_casa
  FROM bronze_eventos
)
SELECT *, CASE WHEN NOT json_valid(corpo) THEN 'json_invalido'
               WHEN id_casa IS NULL       THEN 'sem_casa' END AS motivo
FROM lido;`, t('json_extract para com erro em JSON cortado: proteja com json_valid', 'json_extract stops with an error on truncated JSON: guard it with json_valid')),
        t('Duas regras mantêm a quarentena útil. Ela tem dono e alguém olha o tamanho dela todo dia. E dela se sai: quando a regra é corrigida, a linha é reprocessada a partir do Bronze e deixa a quarentena. Se 40% de um lote cai na quarentena, aí sim pare tudo, porque o problema é da fonte e não de algumas linhas.', 'Two rules keep quarantine useful. It has an owner and someone checks its size daily. And rows leave it: when the rule is fixed, the row is reprocessed from Bronze and leaves quarantine. If 40% of a batch falls into quarantine, then do stop everything, because the problem is the source and not a few rows.'),
      ] },
    { tipo: 'sql', quem: 'brook', pergunta: t('Separe bronze_eventos: linha boa vai para silver_leituras, ruim vai para quarentena com um motivo só. Na ordem: \'json_invalido\', \'sem_casa\', \'litros_invalido\' (vazio, texto ou negativo). O script refaz as duas tabelas.', 'Split bronze_eventos: good rows go to silver_leituras, bad ones to quarentena with a single reason. In order: \'json_invalido\', \'sem_casa\', \'litros_invalido\' (empty, text or negative). The script rebuilds both tables.'),
      esquema: ESQ_Q, arquivos: [{ nome: 'separar.sql', inicial: t(`DELETE FROM silver_leituras;
DELETE FROM quarentena;

-- json_type(corpo, '$.litros') devolve 'integer', 'real', 'text'...
`, `DELETE FROM silver_leituras;
DELETE FROM quarentena;

-- json_type(corpo, '$.litros') returns 'integer', 'real', 'text'...
`), solucao: `DELETE FROM silver_leituras;
DELETE FROM quarentena;

INSERT INTO quarentena
SELECT id_evento, corpo,
       CASE WHEN NOT json_valid(corpo) THEN 'json_invalido'
            WHEN json_extract(corpo, '$.casa') IS NULL THEN 'sem_casa'
            ELSE 'litros_invalido' END
FROM bronze_eventos
WHERE CASE WHEN NOT json_valid(corpo) THEN 1
           WHEN json_extract(corpo, '$.casa') IS NULL THEN 1
           WHEN COALESCE(json_type(corpo, '$.litros'), '') NOT IN ('integer', 'real') THEN 1
           WHEN json_extract(corpo, '$.litros') < 0 THEN 1
           ELSE 0 END = 1;

INSERT INTO silver_leituras
SELECT id_evento, json_extract(corpo, '$.casa'), json_extract(corpo, '$.litros')
FROM bronze_eventos
WHERE id_evento NOT IN (SELECT id_evento FROM quarentena);` }],
      provas: [
        { nome: t('Um defeito de cada', 'One defect of each kind'), roteiro: [roda()], consulta: VE, falha: t('Boas: E1 e E5 (0 litro é válido). Quarentena: E2 litros_invalido, E3 sem_casa, E4 json_invalido, cortado no meio.', 'Good: E1 and E5 (0 litres is valid). Quarantine: E2 litros_invalido, E3 sem_casa, E4 json_invalido, cut in half.') },
        { nome: t('Litros em texto e litros ausente', 'Litros as text and litros missing'), roteiro: [`INSERT INTO bronze_eventos VALUES ('E6','{"casa":"C6","litros":"muito"}'), ('E7','{"casa":"C7"}')`, roda()], consulta: VE, falha: t('A E6 traz "muito" em litros e a E7 não traz litros. As duas são litros_invalido. No SQLite, texto comparado com número é sempre maior: "muito" < 0 é falso.', 'E6 brings "muito" in litros and E7 has no litros. Both are litros_invalido. In SQLite text compared with a number is always greater: "muito" < 0 is false.') },
        { nome: t('Dois defeitos na mesma linha', 'Two defects in one row'), roteiro: [`INSERT INTO bronze_eventos VALUES ('E8','{"litros":-1}')`, roda(), roda()], consulta: VE, falha: t('A E8 não tem casa e tem litros negativo: vale o primeiro motivo da ordem, sem_casa, e uma linha só. Rodei duas vezes.', 'E8 has no house and negative litros: the first reason in the order applies, sem_casa, in a single row. I ran it twice.') },
      ],
      fb: t('Silver + quarentena = Bronze, sempre. Essa igualdade é a conciliação da missão dos testes, e ela só fecha porque cada linha tem um destino só.', 'Silver + quarantine = Bronze, always. That equality is the reconciliation from the tests mission, and it only holds because each row has a single fate.'),
      dicas: [t('Decida o motivo uma vez, num CASE na ordem pedida. Quem fica sem motivo é a linha boa.', 'Decide the reason once, in a CASE in the given order. Whoever gets no reason is a good row.'), t('Grave a quarentena primeiro; o Silver é o Bronze menos ela. O CASE garante que json_extract só leia JSON válido.', 'Store the quarantine first; Silver is Bronze minus it. The CASE ensures json_extract only reads valid JSON.')] },
    { tipo: 'sql', transf: true, quem: 'reed', pergunta: t('A versão 3 chegou com unidade: {"consumo": {"valor": 1.5, "unidade": "m3"}}; 1 m3 = 1.000 L. Reescreva a leitura para as três versões e reprocesse o Bronze. Unidade fora de L e m3 vai para \'unidade_desconhecida\'; versão fora de 1, 2 e 3 vai para \'versao_desconhecida\'. O que ficou válido sai da quarentena.', 'Version 3 arrived with a unit: {"consumo": {"valor": 1.5, "unidade": "m3"}}; 1 m3 = 1,000 L. Rewrite the reading for all three versions and reprocess Bronze. Units other than L and m3 go to \'unidade_desconhecida\'; versions other than 1, 2 and 3 go to \'versao_desconhecida\'. Whatever became valid leaves quarantine.'),
      esquema: ESQ_V3, arquivos: [{ nome: 'reprocessar.sql', inicial: t('-- versão 1: casa, litros\n-- versão 2: id_casa, consumo_litros\n-- versão 3: id_casa, consumo.valor, consumo.unidade\n-- aqui todo JSON é válido, tem casa e tem número\n', '-- version 1: casa, litros\n-- version 2: id_casa, consumo_litros\n-- version 3: id_casa, consumo.valor, consumo.unidade\n-- here every JSON is valid, has a house and has a number\n'), solucao: `BEGIN;
DELETE FROM silver_leituras;
DELETE FROM quarentena;

INSERT INTO quarentena
SELECT id_evento, corpo,
       CASE WHEN json_extract(corpo, '$.versao') = 3 THEN 'unidade_desconhecida' ELSE 'versao_desconhecida' END
FROM bronze_eventos
WHERE COALESCE(json_extract(corpo, '$.versao'), 0) NOT IN (1, 2, 3)
   OR (json_extract(corpo, '$.versao') = 3
       AND COALESCE(json_extract(corpo, '$.consumo.unidade'), '') NOT IN ('L', 'm3'));

INSERT INTO silver_leituras
SELECT id_evento,
       CASE json_extract(corpo, '$.versao') WHEN 1 THEN json_extract(corpo, '$.casa')
            ELSE json_extract(corpo, '$.id_casa') END,
       CASE json_extract(corpo, '$.versao')
            WHEN 1 THEN json_extract(corpo, '$.litros')
            WHEN 2 THEN json_extract(corpo, '$.consumo_litros')
            ELSE json_extract(corpo, '$.consumo.valor')
                 * CASE json_extract(corpo, '$.consumo.unidade') WHEN 'm3' THEN 1000 ELSE 1 END
       END
FROM bronze_eventos
WHERE id_evento NOT IN (SELECT id_evento FROM quarentena);
COMMIT;` }],
      provas: [
        { nome: t('Os parados voltam', 'The held rows return'), roteiro: [roda()], consulta: VE, falha: t('E3 vale 1.500 litros (1,5 m3) e E4 vale 300. As duas entram no Silver e saem da quarentena.', 'E3 is worth 1,500 litres (1.5 m3) and E4 300. Both enter Silver and leave quarantine.') },
        { nome: t('Reprocessar duas vezes', 'Reprocess twice'), roteiro: [roda(), roda()], consulta: VE, falha: t('Reprocessei duas vezes: nada pode dobrar nem dar erro de chave.', 'I reprocessed twice: nothing may double or raise a key error.') },
        { nome: t('Unidade que ninguém combinou', 'A unit nobody agreed on'), roteiro: [`INSERT INTO bronze_eventos VALUES ('E6','{"versao":3,"id_casa":"C6","consumo":{"valor":10,"unidade":"gal"}}'), ('E7','{"versao":3,"id_casa":"C7","consumo":{"valor":10}}')`, roda()], consulta: VE, falha: t('A E6 veio em galões e a E7 sem unidade. Tratar como litro é chutar: as duas vão para unidade_desconhecida. NULL NOT IN (...) não é verdadeiro, confira a E7.', 'E6 came in gallons and E7 with no unit. Treating them as litres is guessing: both go to unidade_desconhecida. NULL NOT IN (...) is not true, check E7.') },
        { nome: t('A versão 4 já apareceu', 'Version 4 has already shown up'), roteiro: [`INSERT INTO bronze_eventos VALUES ('E8','{"versao":4,"id_casa":"C8","agua":77}'), ('E9','{"casa":"C9","litros":5}')`, roda()], consulta: VE, falha: t('A E8 é da versão 4 e a E9 veio sem versão. Quando não se sabe ler, separa-se: versao_desconhecida.', 'E8 is version 4 and E9 has no version. When you do not know how to read it, set it aside: versao_desconhecida.') },
        { nome: t('Queda em cada comando', 'Crash at every command'), roteiro: [roda({ cai: true })], tudoOuNada: true, consulta: VE, falha: t('O reprocesso morreu no meio e o Silver ficou vazio ou pela metade, com o painel lendo. Ponha tudo numa transação.', 'The reprocess died halfway and Silver was left empty or half full, with the dashboard reading it. Put everything in one transaction.') },
      ],
      fb: t('Você só conseguiu reprocessar porque o Bronze guardou o texto original. Em volumes grandes, reprocessa-se só a quarentena e as versões afetadas, com o mesmo cuidado de transação.', 'You could only reprocess because Bronze kept the original text. At large volumes you reprocess just the quarantine and the affected versions, with the same care about transactions.'),
      dicas: [t('Primeiro decida quem não dá para ler. O resto do Bronze vai para o Silver, com uma conta por versão.', 'First decide what cannot be read. The rest of Bronze goes to Silver, with one formula per version.'), t('COALESCE(unidade, \'\') NOT IN (\'L\', \'m3\') pega a unidade ausente. Multiplique por 1000 só em m3. BEGIN e COMMIT em volta.', 'COALESCE(unit, \'\') NOT IN (\'L\', \'m3\') catches the missing unit. Multiply by 1000 only for m3. BEGIN and COMMIT around it.')] },
  ],
};
