import { t, roda, tab, cod } from './_base.js';

const ESQ_Q = `CREATE TABLE dim_casas (id_casa TEXT, bairro TEXT, valido_de TEXT, valido_ate TEXT);
CREATE TABLE leituras (id_leitura TEXT PRIMARY KEY, id_casa TEXT, data TEXT, litros INTEGER);
INSERT INTO dim_casas VALUES ('C1','Ribeira','2026-01-01','2026-03-10'), ('C1','Ponte','2026-03-10',NULL), ('C2','Ponte','2026-01-01',NULL);
INSERT INTO leituras VALUES ('L1','C1','2026-03-08',100), ('L2','C1','2026-03-09',110), ('L3','C1','2026-03-10',120), ('L4','C1','2026-03-11',130), ('L5','C2','2026-03-09',80);`;
const ESQ_S = `CREATE TABLE dim_casas (id_casa TEXT NOT NULL, bairro TEXT, valido_de TEXT NOT NULL, valido_ate TEXT);
CREATE TABLE foto_cadastro (id_casa TEXT PRIMARY KEY, bairro TEXT);
INSERT INTO foto_cadastro VALUES ('C1','Ribeira'), ('C2','Ponte');`;
const VE = 'SELECT id_casa, bairro, valido_de, valido_ate FROM dim_casas ORDER BY id_casa, valido_de';
const D1 = roda({ ds: '2026-03-01' }), D2 = roda({ ds: '2026-03-02' }), D5 = roda({ ds: '2026-03-05' });

export default {
  id: 'a-casa-mudou', mundo: 4, estacao: 'oficina', quem: 'beaver',
  titulo: t('A casa mudou de bairro', 'The house moved'),
  resumo: t('Histórico de dimensão tipo 2: fechar a versão antiga, abrir a nova e responder pelo que valia na época.', 'Type 2 dimension history: close the old version, open the new one and answer with what was true at the time.'),
  seo: { slug: 'dimensao-historico-scd-tipo-2', titulo: t('SCD tipo 2 em SQL: histórico de dimensão na prática (avançado)', 'SCD type 2 in SQL: dimension history in practice (advanced)') },
  passos: [
    { tipo: 'fala', quem: 'beaver', texto: t('A casa C1 saiu da Ribeira e foi parar na Ponte, com jangada e tudo. Atualizei o cadastro, e o consumo de janeiro da Ribeira caiu sozinho no relatório. Eu mudei o passado sem querer.', 'House C1 left Ribeira and ended up in Ponte, raft and all. I updated the house list, and January\'s usage for Ribeira dropped by itself in the report. I changed the past by accident.') },
    { tipo: 'ideia', quem: 'beaver', titulo: t('Cada versão com o seu prazo', 'Each version with its own term'),
      texto: t('Sobrescrever o bairro (tipo 1) serve para corrigir erro de digitação. Quando a mudança é real e o passado importa, usa-se o tipo 2: a dimensão ganha uma linha por versão, com o período em que ela valeu.', 'Overwriting the neighbourhood (type 1) is fine for fixing a typo. When the change is real and the past matters, use type 2: the dimension gets one row per version, with the period in which it was true.'),
      mais: [
        tab(['id_casa', 'bairro', 'valido_de', 'valido_ate'], [['C1', 'Ribeira', '2026-01-01', '2026-03-10'], ['C1', 'Ponte', '2026-03-10', null]], t('A versão atual tem valido_ate vazio', 'The current version has an empty valido_ate')),
        t('O período é semiaberto: inclui o dia de início e não inclui o de fim. A Ribeira vale até o dia 9; no dia 10 já vale a Ponte. Com esse acordo, o fim de uma versão é o começo da outra, sem buraco e sem dia contado duas vezes.', 'The period is half-open: it includes the start day and excludes the end day. Ribeira holds until day 9; on day 10 Ponte already holds. With this agreement, the end of one version is the start of the next, with no gap and no day counted twice.'),
        cod(`-- a versão que valia no dia da leitura
JOIN dim_casas d
  ON d.id_casa = l.id_casa
 AND l.data >= d.valido_de
 AND (l.data < d.valido_ate OR d.valido_ate IS NULL)`),
        t('Preço do tipo 2: toda junção com a dimensão precisa da data. Quem esquece multiplica as linhas da fato pelo número de versões da casa. Por isso muitas equipes gravam na fato a chave da versão, já resolvida na carga.', 'The price of type 2: every join with the dimension needs the date. Whoever forgets multiplies the fact rows by the number of versions of the house. That is why many teams store the version key in the fact, resolved at load time.'),
      ] },
    { tipo: 'marcar', quem: 'brook', pergunta: t('Marque as versões que valiam no dia 2026-03-10.', 'Mark the versions that were valid on 2026-03-10.'),
      colunas: ['id_casa', 'bairro', 'valido_de', 'valido_ate'], linhas: [['C1', 'Ribeira', '2026-01-01', '2026-03-10'], ['C1', 'Ponte', '2026-03-10', '2026-04-02'], ['C1', 'Ilha', '2026-04-02', ''], ['C2', 'Ponte', '2026-01-01', ''], ['C3', 'Ilha', '2026-02-01', '2026-03-11'], ['C3', 'Ribeira', '2026-03-11', '']],
      certas: [1, 3, 4], fb: t('Uma versão por casa: C1 já na Ponte, C2 na Ponte e C3 ainda na Ilha, que só muda no dia 11. Se alguma casa tivesse duas marcadas, os períodos estariam sobrepostos e o consumo sairia dobrado.', 'One version per house: C1 already in Ponte, C2 in Ponte and C3 still on the Island, which only changes on day 11. If any house had two marked, the periods would overlap and usage would come out doubled.'),
      dicas: [t('O dia 10 está dentro de valido_de e fora de valido_ate.', 'Day 10 is inside valido_de and outside valido_ate.'), t('Tem que sobrar exatamente uma versão por casa.', 'Exactly one version per house must remain.'), t('C1 Ponte, C2 Ponte e C3 Ilha.', 'C1 Ponte, C2 Ponte and C3 Island.')] },
    { tipo: 'sql', modo: 'consulta', quem: 'brook', pergunta: t('Calcule o consumo por bairro usando o bairro em que a casa estava no dia da leitura. Colunas: bairro, litros.', 'Compute usage per neighbourhood using the neighbourhood where the house was on the day of the reading. Columns: bairro, litros.'),
      esquema: ESQ_Q, arquivos: [{ nome: 'bairro_da_epoca.sql', inicial: `SELECT d.bairro, SUM(l.litros) AS litros
FROM leituras l
JOIN dim_casas d ON d.id_casa = l.id_casa
GROUP BY d.bairro;`, solucao: `SELECT d.bairro, SUM(l.litros) AS litros
FROM leituras l
JOIN dim_casas d
  ON d.id_casa = l.id_casa
 AND l.data >= d.valido_de
 AND (l.data < d.valido_ate OR d.valido_ate IS NULL)
GROUP BY d.bairro;` }],
      provas: [
        { nome: t('Antes e depois da mudança', 'Before and after the move'), roteiro: [roda()], falha: t('Ribeira 210 (dias 8 e 9) e Ponte 330 (dias 10 e 11 da C1, mais a C2). A leitura do dia 10 já é da Ponte.', 'Ribeira 210 (days 8 and 9) and Ponte 330 (days 10 and 11 of C1, plus C2). The reading of day 10 already belongs to Ponte.') },
        { nome: t('Casa que mudou duas vezes', 'House that moved twice'), roteiro: ["UPDATE dim_casas SET valido_ate = '2026-03-11' WHERE id_casa = 'C1' AND bairro = 'Ponte'; INSERT INTO dim_casas VALUES ('C1','Ilha','2026-03-11',NULL)", roda()], falha: t('A C1 passou só um dia na Ponte e foi para a Ilha no dia 11. Cada leitura casa com uma única versão.', 'C1 spent a single day in Ponte and went to the Island on day 11. Each reading matches a single version.') },
        { nome: t('Leituras de janeiro', 'January readings'), roteiro: ["DELETE FROM leituras; INSERT INTO leituras VALUES ('L8','C1','2026-01-01',70), ('L9','C2','2026-01-01',60)", roda()], falha: t('Em 1º de janeiro a C1 morava na Ribeira. Usar só a versão atual (valido_ate vazio) reescreve o passado.', 'On 1 January C1 lived in Ribeira. Using only the current version (empty valido_ate) rewrites the past.') },
      ],
      fb: t('O relatório de janeiro volta a dar o que deu em janeiro. Essa junção por período tem nome em inglês: as-of join, ou point-in-time join, e também é a base das tabelas de treino em aprendizado de máquina.', 'January\'s report gives again what it gave in January. This join by period has a name: as-of join, or point-in-time join, and it is also the basis of training tables in machine learning.'),
      dicas: [t('Falta a data na condição da junção: são duas comparações.', 'The date is missing from the join condition: two comparisons.'), t('data >= valido_de e (data < valido_ate ou valido_ate vazio). Cuidado com os parênteses do OR.', 'data >= valido_de and (data < valido_ate or valido_ate empty). Mind the brackets around OR.')] },
    { tipo: 'ideia', quem: 'beaver', titulo: t('Fechar primeiro, abrir depois', 'Close first, open afterwards'),
      texto: t('Todo dia chega uma foto do cadastro, com todas as casas. A carga compara a foto com as versões abertas e faz dois movimentos: fecha as versões que mudaram, com valido_ate igual à data da rodada, e abre uma versão nova para toda casa que ficou sem versão aberta.', 'Every day a snapshot of the house list arrives, with every house. The load compares the snapshot with the open versions and makes two moves: it closes the versions that changed, with valido_ate equal to the run date, and opens a new version for every house left without an open one.'),
      mais: [
        cod(`-- "mudou" precisa enxergar o vazio
WHERE f.bairro <> d.bairro       -- NULL <> 'Ponte' não é verdadeiro: a mudança passa batida
WHERE f.bairro IS NOT d.bairro   -- SQLite: compara contando o NULL
WHERE f.bairro IS DISTINCT FROM d.bairro  -- padrão SQL, em PostgreSQL, BigQuery, Snowflake...`),
        t('Na oficina, :ds é a data da rodada. Escreva :ds sem aspas, como um valor. Ela vem do orquestrador, e não do relógio, para que refazer o dia 5 no dia 20 grave o dia 5.', 'In the workshop, :ds is the run date. Write :ds without quotes, as a value. It comes from the orchestrator, not from the clock, so that redoing day 5 on day 20 writes day 5.'),
      ] },
    { tipo: 'escolha', quem: 'reed', pergunta: t('Um colega inverteu os dois comandos: primeiro abre versões para quem não tem versão aberta, depois fecha as que mudaram. O que acontece com uma casa que mudou de bairro hoje?', 'A colleague swapped the two commands: first it opens versions for houses with no open one, then it closes the ones that changed. What happens to a house that moved today?'),
      opcoes: [
        { texto: t('Ela fica com duas versões abertas, a antiga e a nova, e o consumo dela conta em dobro', 'It ends up with two open versions, the old and the new, and its usage counts twice'), ok: false, fb: t('Para isso o primeiro comando teria que abrir a nova. Mas na hora dele a versão antiga ainda está aberta, e ele pula a casa.', 'For that the first command would have to open the new one. But at that moment the old version is still open, so it skips the house.') },
        { texto: t('Ela fica sem nenhuma versão aberta até a rodada seguinte, e o consumo de hoje some do painel', 'It ends up with no open version until the next run, and today\'s usage vanishes from the dashboard'), ok: true, fb: t('Isso. Na hora de abrir, a antiga ainda valia; depois ela foi fechada, e ninguém abriu a nova. A rodada de amanhã abre, com um dia de buraco.', 'Right. When opening, the old one was still valid; then it was closed and nobody opened the new one. Tomorrow\'s run opens it, with a one-day gap.') },
        { texto: t('O banco recusa o segundo comando, porque ele tenta fechar uma linha criada na mesma rodada', 'The database refuses the second command, because it tries to close a row created in the same run'), ok: false, fb: t('O banco não impede isso: um UPDATE pode alterar linha recém-inserida. O erro aqui é silencioso.', 'The database does not prevent it: an UPDATE can change a row just inserted. The error here is silent.') }],
      dicas: [t('No primeiro comando, a casa ainda tem versão aberta?', 'At the first command, does the house still have an open version?'), t('Se tem, ela é pulada. E depois?', 'If so, it is skipped. And then?'), t('Fica sem versão aberta até a próxima rodada.', 'It has no open version until the next run.')] },
    { tipo: 'sql', quem: 'beaver', pergunta: t('Escreva a carga do dia :ds: compare foto_cadastro com as versões abertas, feche o que mudou e abra o que falta. Rodar o mesmo dia de novo não pode mudar nada.', 'Write the load for day :ds: compare foto_cadastro with the open versions, close what changed and open what is missing. Running the same day again must change nothing.'),
      esquema: ESQ_S, arquivos: [{ nome: 'historico.sql', inicial: t('-- 1. feche as versões abertas cujo bairro mudou\nUPDATE dim_casas\nSET valido_ate = :ds\nWHERE valido_ate IS NULL\n  AND ...;\n\n-- 2. abra uma versão para cada casa sem versão aberta\n', '-- 1. close the open versions whose bairro changed\nUPDATE dim_casas\nSET valido_ate = :ds\nWHERE valido_ate IS NULL\n  AND ...;\n\n-- 2. open a version for each house with no open one\n'),
        solucao: `UPDATE dim_casas
SET valido_ate = :ds
WHERE valido_ate IS NULL
  AND EXISTS (
    SELECT 1 FROM foto_cadastro f
    WHERE f.id_casa = dim_casas.id_casa
      AND f.bairro IS NOT dim_casas.bairro
  );

INSERT INTO dim_casas (id_casa, bairro, valido_de, valido_ate)
SELECT f.id_casa, f.bairro, :ds, NULL
FROM foto_cadastro f
WHERE NOT EXISTS (
  SELECT 1 FROM dim_casas d
  WHERE d.id_casa = f.id_casa AND d.valido_ate IS NULL
);` }],
      provas: [
        { nome: t('Primeiro dia', 'First day'), roteiro: [D1], consulta: VE, falha: t('No primeiro dia as duas casas abrem versão com valido_de 2026-03-01 e valido_ate vazio.', 'On the first day both houses open a version with valido_de 2026-03-01 and empty valido_ate.') },
        { nome: t('Nada mudou, e o dia repetiu', 'Nothing changed, and the day repeated'), roteiro: [D1, D1, D2], consulta: VE, falha: t('A foto veio igual. Nenhuma versão nova devia nascer.', 'The snapshot came unchanged. No new version should be born.') },
        { nome: t('O dia da mudança', 'The day of the move'), roteiro: [D1, "UPDATE foto_cadastro SET bairro = 'Ponte' WHERE id_casa = 'C1'", D5], consulta: VE, falha: t('A C1 mudou e, no fim da rodada do dia 5, precisa ter a Ribeira fechada e a Ponte aberta. Se ela ficou sem versão aberta, o seu código abriu antes de fechar.', 'C1 moved and, at the end of the day 5 run, it must have Ribeira closed and Ponte open. If it was left with no open version, your code opened before closing.') },
        { nome: t('Mudança, casa nova e repetição', 'A move, a new house and a repeat'), roteiro: [D1, "UPDATE foto_cadastro SET bairro = 'Ponte' WHERE id_casa = 'C1'; INSERT INTO foto_cadastro VALUES ('C3','Ilha')", D5, D5], consulta: VE, falha: t('A C1 mudou no dia 5: Ribeira vai de 01 a 05, e Ponte começa no 05. A C3 é nova. A C2 não muda.', 'C1 moved on day 5: Ribeira goes from 01 to 05, and Ponte starts on 05. C3 is new. C2 does not change.') },
        { nome: t('Bairro que estava vazio', 'Neighbourhood that was empty'), roteiro: ["INSERT INTO foto_cadastro VALUES ('C4',NULL)", D1, D2, "UPDATE foto_cadastro SET bairro = 'Ilha' WHERE id_casa = 'C4'", D5], consulta: VE, falha: t('A C4 começou sem bairro e ganhou um no dia 5. Com <> a comparação com NULL nunca é verdadeira, e a mudança passa batida.', 'C4 started with no neighbourhood and got one on day 5. With <> the comparison with NULL is never true, and the change goes unnoticed.') },
      ],
      fb: t('Esse é o coração de um snapshot do dbt ou de um MERGE de tipo 2: fechar e abrir na mesma rodada, com a data vinda de fora.', 'This is the heart of a dbt snapshot or a type 2 MERGE: closing and opening in the same run, with the date coming from outside.'),
      dicas: [t('No UPDATE, use EXISTS com foto_cadastro para achar a mesma casa com outro bairro.', 'In the UPDATE, use EXISTS with foto_cadastro to find the same house with another neighbourhood.'), t('No INSERT, NOT EXISTS (versão aberta da mesma casa). Ele serve para a casa nova e para a que acabou de ser fechada.', 'In the INSERT, NOT EXISTS (open version of the same house). It covers both the new house and the one just closed.')] },
    { tipo: 'sql', transf: true, quem: 'reed', pergunta: t('A versão de produção tem duas regras a mais. Casa que some da foto tem a versão fechada. E a foto do dia pode ser reenviada corrigida: refazer o dia :ds (o mais recente) precisa dar o mesmo que se a foto certa tivesse vindo de primeira.', 'The production version has two more rules. A house missing from the snapshot has its version closed. And the day\'s snapshot can be resent corrected: redoing day :ds (the latest one) must give the same as if the right snapshot had come first.'),
      esquema: ESQ_S, arquivos: [{ nome: 'historico.sql', inicial: '', solucao: `BEGIN;

-- desfaz o que este mesmo dia já gravou
DELETE FROM dim_casas WHERE valido_de = :ds;
UPDATE dim_casas SET valido_ate = NULL WHERE valido_ate = :ds;

-- fecha quem mudou e quem sumiu
UPDATE dim_casas
SET valido_ate = :ds
WHERE valido_ate IS NULL
  AND NOT EXISTS (
    SELECT 1 FROM foto_cadastro f
    WHERE f.id_casa = dim_casas.id_casa AND f.bairro IS dim_casas.bairro
  );

INSERT INTO dim_casas (id_casa, bairro, valido_de, valido_ate)
SELECT f.id_casa, f.bairro, :ds, NULL
FROM foto_cadastro f
WHERE NOT EXISTS (
  SELECT 1 FROM dim_casas d WHERE d.id_casa = f.id_casa AND d.valido_ate IS NULL
);

COMMIT;` }],
      provas: [
        { nome: t('Mudança, casa nova e repetição', 'A move, a new house and a repeat'), roteiro: [D1, "UPDATE foto_cadastro SET bairro = 'Ponte' WHERE id_casa = 'C1'; INSERT INTO foto_cadastro VALUES ('C3','Ilha')", D5, D5], consulta: VE, falha: t('O básico do exercício anterior precisa continuar valendo, com o dia 5 rodado duas vezes.', 'The basics of the previous exercise must still hold, with day 5 run twice.') },
        { nome: t('Casa que saiu e voltou', 'House that left and came back'), roteiro: [D1, "DELETE FROM foto_cadastro WHERE id_casa = 'C2'", D2, "INSERT INTO foto_cadastro VALUES ('C2','Ponte')", D5], consulta: VE, falha: t('A C2 sumiu da foto do dia 2 (fecha no 02) e voltou no dia 5, no mesmo bairro (abre outra no 05). O buraco entre 02 e 05 é verdadeiro.', 'C2 was missing from day 2\'s snapshot (closes on 02) and came back on day 5, in the same neighbourhood (opens another on 05). The gap between 02 and 05 is real.') },
        { nome: t('Foto do dia corrigida', 'Corrected snapshot of the day'), roteiro: [D1, "UPDATE foto_cadastro SET bairro = 'Ilha' WHERE id_casa = 'C1'", D5, "UPDATE foto_cadastro SET bairro = 'Ponte' WHERE id_casa = 'C1'", D5], consulta: VE, falha: t('A primeira foto do dia 5 dizia Ilha e a corrigida diz Ponte. Não pode sobrar uma versão Ilha que valeu zero dias, de 05 a 05.', 'The first snapshot of day 5 said Island and the corrected one says Ponte. There must be no leftover Island version that lasted zero days, from 05 to 05.') },
        { nome: t('A mudança era engano', 'The move was a mistake'), roteiro: [D1, "UPDATE foto_cadastro SET bairro = 'Ilha' WHERE id_casa = 'C1'; DELETE FROM foto_cadastro WHERE id_casa = 'C2'", D5, "UPDATE foto_cadastro SET bairro = 'Ribeira' WHERE id_casa = 'C1'; INSERT INTO foto_cadastro VALUES ('C2','Ponte')", D5], consulta: VE, falha: t('A foto corrigida mostra que nada mudou no dia 5. A versão da Ribeira e a da C2 precisam reabrir, como se o dia 5 tivesse sido calmo.', 'The corrected snapshot shows nothing changed on day 5. The Ribeira version and C2\'s must reopen, as if day 5 had been quiet.') },
        { nome: t('Queda em cada comando', 'Crash at every command'), roteiro: [D1, "UPDATE foto_cadastro SET bairro = 'Ponte' WHERE id_casa = 'C1'", roda({ ds: '2026-03-05', cai: true })], tudoOuNada: true, consulta: VE, falha: t('Derrubei a rodada depois de cada comando. Em algum ponto a dimensão ficou no meio do caminho, com casa sem versão aberta. Use uma transação.', 'I killed the run after each command. At some point the dimension was left halfway, with a house with no open version. Use a transaction.') },
      ],
      fb: t('Desfazer o dia e refazer: esse desenho é simples de explicar e aguenta qualquer reenvio do dia mais recente. Para corrigir um dia do meio da história, refaz-se dele em diante, em ordem.', 'Undo the day and redo it: this design is easy to explain and survives any resend of the latest day. To correct a day in the middle of history, you redo from it onwards, in order.'),
      dicas: [t('Antes de aplicar a foto, volte a dimensão para o estado de antes deste dia. O que o dia :ds gravou é fácil de reconhecer.', 'Before applying the snapshot, take the dimension back to its state before this day. What day :ds wrote is easy to recognise.'), t('Apague as versões com valido_de = :ds e reabra as com valido_ate = :ds. Depois feche tudo o que não aparece igual na foto (NOT EXISTS).', 'Delete the versions with valido_de = :ds and reopen those with valido_ate = :ds. Then close everything that does not appear identical in the snapshot (NOT EXISTS).')] },
  ],
};
