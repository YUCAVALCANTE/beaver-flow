import { t, roda, tab, cod } from './_base.js';

const ESQ = `CREATE TABLE fila (posicao INTEGER PRIMARY KEY, id_casa TEXT, litros INTEGER);
CREATE TABLE consumo (id_casa TEXT PRIMARY KEY, litros INTEGER);
CREATE TABLE progresso (leitor TEXT PRIMARY KEY, posicao INTEGER);
INSERT INTO progresso VALUES ('painel', 0);
INSERT INTO fila VALUES (1,'C1',10), (2,'C2',20), (3,'C1',5);`;
const VE = `SELECT 'consumo' AS o_que, id_casa AS id, litros AS valor FROM consumo
UNION ALL SELECT 'progresso', leitor, posicao FROM progresso`;
const ESQ_P = `CREATE TABLE fila (particao INTEGER, posicao INTEGER, id_evento TEXT, id_casa TEXT, litros INTEGER, PRIMARY KEY (particao, posicao));
CREATE TABLE consumo (id_casa TEXT PRIMARY KEY, litros INTEGER);
CREATE TABLE progresso (particao INTEGER PRIMARY KEY, posicao INTEGER);
CREATE TABLE vistos (id_evento TEXT PRIMARY KEY);
INSERT INTO progresso VALUES (0,0), (1,0);
INSERT INTO fila VALUES (0,1,'E1','C1',10), (0,2,'E2','C1',20), (0,3,'E3','C3',5), (0,4,'E4','C1',7), (1,1,'E5','C2',40), (1,2,'E6','C2',2);`;
const VE_P = `SELECT 'consumo' AS o_que, id_casa AS id, litros AS valor FROM consumo
UNION ALL SELECT 'progresso', particao, posicao FROM progresso`;

export default {
  id: 'offsets-e-queda', mundo: 7, estacao: 'corredeiras', quem: 'reed',
  titulo: t('A queda no meio da leitura', 'The crash halfway through'),
  resumo: t('Partições, offsets e o que é preciso para o efeito acontecer uma vez só, mesmo com queda e reenvio.', 'Partitions, offsets and what it takes for the effect to happen exactly once, even with crashes and resends.'),
  seo: { slug: 'kafka-offsets-exactly-once', titulo: t('Offsets, partições e exactly-once na prática: aula avançada', 'Offsets, partitions and exactly-once in practice: advanced lesson') },
  passos: [
    { tipo: 'fala', quem: 'reed', texto: t('Meu leitor somava o consumo ao vivo. Às 3h faltou luz. Quando voltou, a casa C2 tinha gasto o dobro. Às 4h faltou de novo, e a C5 não tinha gasto nada.', 'My reader was adding up usage live. At 3 am the power went out. When it came back, house C2 had used double. At 4 am it went out again, and C5 had used nothing.') },
    { tipo: 'ideia', quem: 'reed', titulo: t('A fila não esquece; quem esquece é o leitor', 'The queue does not forget; the reader does'),
      texto: t('Numa fila como o Kafka, a mensagem fica guardada e cada leitor anota até onde leu. Essa anotação é o offset. Quando o leitor cai e volta, ele recomeça da última anotação. Tudo depende de quando a anotação é feita.', 'In a queue such as Kafka the message stays stored and each reader notes how far it has read. That note is the offset. When the reader crashes and returns, it restarts from the last note. Everything depends on when the note is made.'),
      mais: [
        tab([t('Ordem', 'Order'), t('Queda entre os dois passos', 'Crash between the two steps'), t('Nome', 'Name')], [[t('anota, depois grava', 'note, then write'), t('a mensagem se perde', 'the message is lost'), t('no máximo uma vez', 'at most once')], [t('grava, depois anota', 'write, then note'), t('a mensagem é gravada de novo', 'the message is written again'), t('pelo menos uma vez', 'at least once')], [t('grava e anota juntos', 'write and note together'), t('nenhum dos dois aconteceu', 'neither happened'), t('efeito de uma vez só', 'effect of exactly once')]]),
        t('Para juntar os dois, há dois caminhos. Se o resultado mora num banco, guarde o offset no mesmo banco e na mesma transação. Se não dá, aceite a repetição e torne a gravação idempotente, com uma chave por evento.', 'There are two ways to put them together. If the result lives in a database, store the offset in the same database and the same transaction. If you cannot, accept repeats and make the write idempotent, with a key per event.'),
        t('A fila se divide em partições. A ordem só é garantida dentro de uma partição, e a chave da mensagem decide para qual ela vai. Num grupo de leitores, cada partição é lida por um leitor de cada vez.', 'The queue is split into partitions. Order is only guaranteed inside a partition, and the message key decides which one it goes to. In a consumer group, each partition is read by one reader at a time.'),
      ] },
    { tipo: 'previsao', quem: 'reed', pergunta: t('O leitor grava cada mensagem na hora e anota o offset a cada 100. Ele processou a de número 476 e caiu. Quantas mensagens ele vai processar de novo ao voltar?', 'The reader writes each message right away and notes the offset every 100. It processed number 476 and crashed. How many messages will it process again when it returns?'),
      resposta: 76, fb: t('A última anotação foi 400. Da 401 à 476 são 76 mensagens lidas pela segunda vez. Se a gravação for consumo = consumo + litros, são 76 somas em dobro.', 'The last note was 400. From 401 to 476 that is 76 messages read a second time. If the write is usage = usage + litres, that is 76 double sums.'),
      dicas: [t('Qual foi o último offset anotado?', 'Which was the last offset noted?'), t('De 401 até 476, contando as duas pontas.', 'From 401 to 476, counting both ends.'), t('76.', '76.')] },
    { tipo: 'escolha', quem: 'brook', pergunta: t('O fluxo traz abrir e fechar de comportas, e a ordem dentro de cada comporta importa. São 40 comportas e 8 partições. Qual chave usar nas mensagens?', 'The stream carries sluice gates opening and closing, and order within each gate matters. There are 40 gates and 8 partitions. Which key should the messages use?'),
      opcoes: [
        { texto: t('O identificador da comporta, para cada comporta ficar inteira numa partição', 'The gate identifier, so each gate stays whole in one partition'), ok: true, fb: t('Isso. Mesma chave, mesma partição, ordem mantida. E as 40 comportas se espalham pelas 8 partições. Se uma comporta sozinha mandar quase tudo, a partição dela vira gargalo, assunto da missão da chave pesada.', 'Right. Same key, same partition, order kept. And the 40 gates spread across the 8 partitions. If one gate alone sends almost everything, its partition becomes a bottleneck, the subject of the heavy key mission.') },
        { texto: t('Um número aleatório, para as partições receberem sempre a mesma quantidade', 'A random number, so partitions always get the same amount'), ok: false, fb: t('A carga fica igual, mas "abrir" e "fechar" da mesma comporta caem em partições diferentes e podem ser lidos trocados.', 'The load is even, but "open" and "close" of the same gate land in different partitions and may be read swapped.') },
        { texto: t('A data do evento, para as mensagens do mesmo dia serem lidas na sequência', 'The date of the event, so messages from the same day are read in sequence'), ok: false, fb: t('A ordem se mantém, mas todas as mensagens do dia vão para uma partição só: 7 leitores olhando e 1 trabalhando.', 'Order is kept, but every message of the day goes to a single partition: 7 readers watching and 1 working.') },
        { texto: t('O tipo do evento (abrir ou fechar), para separar os dois assuntos', 'The type of event (open or close), to separate the two subjects'), ok: false, fb: t('Com dois valores, no máximo 2 das 8 partições trabalham, e a ordem entre abrir e fechar da mesma comporta se perde.', 'With two values, at most 2 of the 8 partitions work, and the order between open and close of the same gate is lost.') }],
      dicas: [t('O que precisa ficar junto para a ordem valer?', 'What must stay together for order to hold?'), t('E quantos valores diferentes a chave tem, para espalhar?', 'And how many different values does the key have, to spread out?'), t('A comporta.', 'The gate.')] },
    { tipo: 'sql', quem: 'reed', pergunta: t('Escreva o passo do leitor: some em `consumo` as mensagens da `fila` depois da posição anotada e anote a nova posição. Vou derrubá-lo depois de cada comando e ligar de novo.', 'Write the reader step: add into `consumo` the messages in `fila` after the noted position and note the new position. I will crash it after each command and switch it back on.'),
      esquema: ESQ, arquivos: [{ nome: 'leitor.sql', inicial: `INSERT INTO consumo
SELECT id_casa, SUM(litros)
FROM fila
WHERE posicao > (SELECT posicao FROM progresso WHERE leitor = 'painel')
GROUP BY id_casa
ON CONFLICT (id_casa) DO UPDATE SET litros = excluded.litros;

UPDATE progresso SET posicao = (SELECT MAX(posicao) FROM fila)
WHERE leitor = 'painel';`, solucao: `BEGIN;
INSERT INTO consumo
SELECT id_casa, SUM(litros)
FROM fila
WHERE posicao > (SELECT posicao FROM progresso WHERE leitor = 'painel')
GROUP BY id_casa
ON CONFLICT (id_casa) DO UPDATE SET litros = consumo.litros + excluded.litros;

UPDATE progresso SET posicao = COALESCE((SELECT MAX(posicao) FROM fila), posicao)
WHERE leitor = 'painel';
COMMIT;` }],
      provas: [
        { nome: t('Duas levas', 'Two batches'), roteiro: [roda(), "INSERT INTO fila VALUES (4,'C1',100), (5,'C3',1)", roda(), roda()], consulta: VE, falha: t('Na segunda leva vieram 100 litros da C1, que já tinha 15: ela fica com 115. A terceira rodada não trouxe nada novo.', 'The second batch brought 100 litres for C1, which already had 15: it ends with 115. The third run brought nothing new.') },
        { nome: t('Queda e religada', 'Crash and restart'), roteiro: [roda(), "INSERT INTO fila VALUES (4,'C1',100), (5,'C3',1)", roda({ cai: true }), roda()], consulta: VE, falha: t('Derrubei o leitor depois de cada comando e liguei de novo. Em algum ponto a soma entrou e a posição não foi anotada, e a leva contou em dobro. Os dois precisam da mesma transação.', 'I crashed the reader after each command and restarted it. At some point the sum went in and the position was not noted, so the batch counted twice. Both need the same transaction.') },
        { nome: t('Fila limpa pela retenção', 'Queue purged by retention'), roteiro: [roda(), 'DELETE FROM fila', roda(), "INSERT INTO fila VALUES (4,'C2',9)", roda()], consulta: VE, falha: t('A fila apaga mensagens antigas. Com ela vazia, MAX(posicao) é NULL e a anotação se perde. E quem refaz a soma do zero perde o consumo que já saiu da fila.', 'The queue deletes old messages. When it is empty, MAX(posicao) is NULL and the note is lost. And whoever redoes the sum from scratch loses the usage that already left the queue.') },
      ],
      fb: t('Queda em qualquer ponto, resultado certo. Foi preciso o saldo e o offset morarem no mesmo banco: com o offset na fila e o saldo em outro lugar, essa transação não existe. Se chegam mensagens enquanto você lê, guarde a leva primeiro: a soma e a posição precisam sair das mesmas linhas.', 'A crash at any point, the right result. It took the balance and the offset living in the same database: with the offset in the queue and the balance elsewhere, that transaction does not exist. If messages arrive while you read, store the batch first: the sum and the position must come from the same rows.'),
      dicas: [t('Há dois defeitos: como o consumo se acumula, e o que acontece se a luz cair entre os dois comandos.', 'There are two faults: how usage accumulates, and what happens if the power fails between the two commands.'), t('litros = consumo.litros + excluded.litros, com BEGIN e COMMIT em volta e COALESCE na posição.', 'litros = consumo.litros + excluded.litros, with BEGIN and COMMIT around and COALESCE on the position.')] },
    { tipo: 'escolha', quem: 'brook', pergunta: t('A fila tem 6 partições e o grupo tem 6 leitores no limite. O atraso cresce. Você sobe mais 2 leitores no mesmo grupo. O que acontece?', 'The queue has 6 partitions and the group has 6 readers at their limit. The lag grows. You add 2 more readers to the same group. What happens?'),
      opcoes: [
        { texto: t('Os 8 leitores dividem as 6 partições, e cada um passa a ler um pouco menos', 'The 8 readers share the 6 partitions, and each reads a little less'), ok: false, fb: t('Uma partição não se divide entre dois leitores do mesmo grupo: a ordem dentro dela se perderia.', 'A partition is not shared by two readers of the same group: the order inside it would be lost.') },
        { texto: t('As mensagens passam a chegar em dobro, porque dois leitores leem a mesma partição', 'Messages start arriving twice, because two readers read the same partition'), ok: false, fb: t('Isso aconteceria com outro grupo, que lê tudo por conta própria. No mesmo grupo cada partição tem um dono.', 'That would happen with another group, which reads everything on its own. In the same group each partition has one owner.') },
        { texto: t('Dois leitores ficam parados, e o atraso segue crescendo até haver mais partições', 'Two readers sit idle, and the lag keeps growing until there are more partitions'), ok: true, fb: t('Isso. O número de partições é o teto do paralelismo no grupo. Aumentar partições resolve, com um cuidado: a mesma chave pode passar a cair em outra partição, e a ordem antiga não vale na mudança.', 'Right. The number of partitions is the ceiling of parallelism in the group. Adding partitions fixes it, with one caution: the same key may now land in another partition, and the old order does not hold across the change.') }],
      dicas: [t('Quantos leitores do mesmo grupo podem ler uma partição ao mesmo tempo?', 'How many readers of the same group can read one partition at the same time?'), t('São 6 partições. Quantos leitores conseguem trabalho?', 'There are 6 partitions. How many readers get work?'), t('Dois ficam parados.', 'Two sit idle.')] },
    { tipo: 'sql', transf: true, quem: 'reed', pergunta: t('Agora a fila tem partições e quem envia repete: o mesmo id_evento pode vir em outra posição, ou em outra partição. Escreva a rodada: no máximo 3 mensagens por partição, cada evento soma uma vez só na vida, e uma queda não estraga nada. A tabela `vistos` guarda os ids já somados.', 'Now the queue has partitions and the sender repeats: the same id_evento may come at another position, or in another partition. Write the run: at most 3 messages per partition, each event is added once in its life, and a crash breaks nothing. The table `vistos` keeps the ids already added.'),
      esquema: ESQ_P, arquivos: [{ nome: 'leitor.sql', inicial: t('-- nesta fila, as posições de uma partição não têm buraco\n-- CREATE TEMP TABLE lote AS SELECT ... guarda a leva lida\n', '-- in this queue, positions inside a partition have no gaps\n-- CREATE TEMP TABLE lote AS SELECT ... keeps the batch read\n'), solucao: `BEGIN;

DROP TABLE IF EXISTS temp.lote;
CREATE TEMP TABLE lote AS
SELECT f.*
FROM fila f
JOIN progresso p ON p.particao = f.particao
WHERE f.posicao > p.posicao AND f.posicao <= p.posicao + 3;

INSERT INTO consumo
SELECT id_casa, SUM(litros)
FROM (SELECT DISTINCT id_evento, id_casa, litros FROM lote)
WHERE id_evento NOT IN (SELECT id_evento FROM vistos)
GROUP BY id_casa
ON CONFLICT (id_casa) DO UPDATE SET litros = consumo.litros + excluded.litros;

INSERT INTO vistos SELECT DISTINCT id_evento FROM lote WHERE true
ON CONFLICT DO NOTHING;

UPDATE progresso
SET posicao = COALESCE((SELECT MAX(posicao) FROM lote l WHERE l.particao = progresso.particao), posicao);

COMMIT;` }],
      provas: [
        { nome: t('Primeira rodada: 3 por partição', 'First run: 3 per partition'), roteiro: [roda()], consulta: VE_P, falha: t('Na primeira rodada a partição 0 para na posição 3 (a E4 espera) e a 1 vai até a 2.', 'On the first run partition 0 stops at position 3 (E4 waits) and partition 1 goes to 2.') },
        { nome: t('Até esvaziar', 'Until it is empty'), roteiro: [roda(), roda(), roda()], consulta: VE_P, falha: t('Três rodadas: a segunda pega a E4, a terceira não acha nada. Cada partição tem a sua posição.', 'Three runs: the second picks up E4, the third finds nothing. Each partition has its own position.') },
        { nome: t('Reenvio na mesma leva', 'Resend in the same batch'), roteiro: ["INSERT INTO fila VALUES (1,3,'E5','C2',40)", roda(), roda()], consulta: VE_P, falha: t('A E5 veio duas vezes na mesma leva, nas posições 1 e 3 da partição 1. Ela soma 40 uma vez, e a posição anda até 3.', 'E5 came twice in the same batch, at positions 1 and 3 of partition 1. It adds 40 once, and the position moves to 3.') },
        { nome: t('Reenvio dias depois, em outra partição', 'Resend days later, in another partition'), roteiro: [roda(), roda(), "INSERT INTO fila VALUES (1,3,'E1','C1',10), (1,4,'E9','C1',3)", roda()], consulta: VE_P, falha: t('A E1 já tinha sido somada numa rodada antiga e voltou em outra partição. É para isso que vistos existe. A E9 é nova.', 'E1 had been added in an earlier run and came back in another partition. That is what vistos is for. E9 is new.') },
        { nome: t('Queda em cada comando', 'Crash at every command'), roteiro: [roda(), roda({ cai: true }), roda(), roda()], consulta: VE_P, falha: t('Com a queda depois de cada comando e a religada, algum evento sumiu ou contou em dobro. Saldo, vistos e posição andam juntos, numa transação só.', 'With a crash after each command and a restart, some event vanished or counted twice. Balance, vistos and position move together, in a single transaction.') },
        { nome: t('Partição nova, vazia', 'New, empty partition'), roteiro: ['INSERT INTO progresso VALUES (2,0)', roda(), "INSERT INTO fila VALUES (2,1,'E8','C8',6)", roda()], consulta: VE_P, falha: t('A partição 2 nasceu vazia: a posição dela fica em 0, sem virar NULL, e depois recebe a E8.', 'Partition 2 was born empty: its position stays 0, without becoming NULL, and later receives E8.') },
      ],
      fb: t('Queda, reenvio e levas pequenas, e cada gota contou uma vez. Na vida real, vistos cresce sem parar: guarda-se uma janela, como 7 dias de ids, e aceita-se que um reenvio mais velho que isso passe. Diga esse limite em voz alta para quem usa o número.', 'Crashes, resends and small batches, and every drop counted once. In real life vistos grows forever: teams keep a window, such as 7 days of ids, and accept that an older resend gets through. Say that limit out loud to whoever uses the number.'),
      dicas: [t('Leia a leva uma vez, guarde numa tabela temporária e use a mesma leva nos três destinos.', 'Read the batch once, keep it in a temporary table and use the same batch for the three destinations.'), t('Ordem: BEGIN, lote (DROP IF EXISTS antes), soma sem repetidos e sem vistos, grava vistos, avança a posição de cada partição, COMMIT.', 'Order: BEGIN, lote (DROP IF EXISTS first), sum without repeats or vistos, store vistos, move each partition\'s position, COMMIT.')] },
  ],
};
