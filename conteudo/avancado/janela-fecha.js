import { t, roda, tab, cod } from './_base.js';

const EV = (l) => `INSERT INTO eventos VALUES ${l.map(([id, casa, lit, ev, ch]) => `('${id}','${casa}',${lit},'2026-03-01 ${ev}','2026-03-01 ${ch}')`).join(', ')};`;
const TAB_EV = 'CREATE TABLE eventos (id_evento TEXT, id_casa TEXT, litros INTEGER, medido_em TEXT, chegou_em TEXT);\n';
const ESQ = TAB_EV + EV([['E1', 'C1', 10, '10:02:00', '10:02:05'], ['E2', 'C2', 20, '10:14:59', '10:15:01'], ['E3', 'C1', 30, '10:15:00', '10:15:02'], ['E4', 'C2', 5, '10:07:00', '10:21:00'], ['E5', 'C1', 40, '10:31:00', '10:31:03']]);
const ESQ_S = TAB_EV + EV([['E1', 'C1', 10, '10:00:00', '10:00:01'], ['E2', 'C1', 12, '10:20:00', '10:20:01'], ['E3', 'C1', 8, '10:45:00', '10:45:01'], ['E4', 'C1', 9, '11:30:00', '11:30:01'], ['E5', 'C2', 7, '10:05:00', '10:05:01']]);
const ESQ_W = TAB_EV + EV([['E1', 'C1', 10, '10:03:00', '10:03:01'], ['E2', 'C1', 20, '10:09:00', '10:09:01'], ['E3', 'C2', 30, '10:16:00', '10:16:01'], ['E4', 'C2', 5, '10:08:00', '10:17:00'], ['E5', 'C1', 40, '10:21:00', '10:21:01'], ['E6', 'C2', 7, '10:09:30', '10:22:00']]);

export default {
  id: 'janela-fecha', mundo: 7, estacao: 'corredeiras', quem: 'brook',
  titulo: t('Quando a janela fecha', 'When the window closes'),
  resumo: t('Tempo do evento, janelas fixas, deslizantes e de sessão, e a marca-d\'água que decide quem chegou tarde.', 'Event time, tumbling, hopping and session windows, and the watermark that decides who was late.'),
  seo: { slug: 'streaming-janelas-watermark-dados-atrasados', titulo: t('Streaming: janelas, watermark e dados atrasados na prática (avançado)', 'Streaming: windows, watermarks and late data in practice (advanced)') },
  passos: [
    { tipo: 'fala', quem: 'brook', texto: t('O alarme de cheia soma os litros de cada 15 minutos. O medidor da Ilha perde o sinal, volta e despeja tudo de uma vez. O alarme tocou às 10h20 por uma água que passou às 10h02.', 'The flood alarm sums the litres of each 15 minutes. The Island meter loses signal, comes back and dumps everything at once. The alarm rang at 10:20 for water that passed at 10:02.') },
    { tipo: 'ideia', quem: 'brook', titulo: t('Dois relógios na mesma água', 'Two clocks on the same water'),
      texto: t('Todo evento tem a hora em que aconteceu e a hora em que chegou. Janela sobre a hora de chegada é fácil e responde a pergunta errada. Janela sobre a hora do evento responde a certa, e traz uma dúvida: até quando esperar?', 'Every event has the time it happened and the time it arrived. A window over arrival time is easy and answers the wrong question. A window over event time answers the right one, and brings a doubt: how long to wait?'),
      mais: [
        cod(`-- o começo da janela de 15 minutos (900 segundos) de um horário
SELECT datetime((unixepoch('2026-03-01 10:22:40') / 900) * 900, 'unixepoch');
-- 2026-03-01 10:15:00`, t('A divisão de inteiros joga fora a sobra: qualquer hora entre 10:15:00 e 10:29:59 cai em 10:15', 'Integer division throws away the remainder: any time from 10:15:00 to 10:29:59 falls in 10:15')),
        tab([t('Janela', 'Window'), t('Como divide o tempo', 'How it splits time'), t('Uso comum', 'Common use')], [[t('Fixa (tumbling)', 'Tumbling'), t('blocos lado a lado, cada evento em um', 'side-by-side blocks, each event in one'), t('litros a cada 15 min', 'litres per 15 min')], [t('Deslizante (hopping)', 'Hopping'), t('blocos que se sobrepõem, cada evento em vários', 'overlapping blocks, each event in several'), t('última hora, atualizada a cada 15 min', 'last hour, refreshed every 15 min')], [t('De sessão', 'Session'), t('fecha depois de um silêncio', 'closes after a silence'), t('um banho, uma visita ao site', 'a shower, a website visit')]]),
        t('Para decidir quando fechar, o motor de streaming usa a marca-d\'água (watermark): o maior horário de evento já visto, menos uma tolerância. Com tolerância de 10 minutos e um evento das 10:31, a marca está em 10:21, e toda janela que termina até 10:21 fecha. Quem chegar depois disso para uma janela fechada está atrasado. Atenção ao nome: a marca-d\'água da carga incremental guarda até onde você leu; esta aqui estima até onde o tempo já andou.', 'To decide when to close, the streaming engine uses a watermark: the highest event time seen so far, minus a tolerance. With a 10-minute tolerance and an event from 10:31, the watermark is at 10:21, and every window ending by 10:21 closes. Whatever arrives after that for a closed window is late. Mind the name: the incremental load watermark stores how far you have read; this one estimates how far time has moved.'),
      ] },
    { tipo: 'sql', modo: 'consulta', quem: 'brook', pergunta: t('Some os litros por janela fixa de 15 minutos, pela hora em que a água passou. O medidor reenvia: o mesmo id_evento pode vir mais de uma vez. Colunas: janela (o começo), litros.', 'Sum litres per 15-minute tumbling window, by the time the water passed. The meter resends: the same id_evento may come more than once. Columns: janela (its start), litros.'),
      esquema: ESQ, arquivos: [{ nome: 'janelas.sql', inicial: `SELECT datetime((unixepoch(chegou_em) / 900) * 900, 'unixepoch') AS janela,
       SUM(litros) AS litros
FROM eventos
GROUP BY janela;`, solucao: `WITH unicos AS (
  SELECT DISTINCT id_evento, litros, medido_em FROM eventos
)
SELECT datetime((unixepoch(medido_em) / 900) * 900, 'unixepoch') AS janela,
       SUM(litros) AS litros
FROM unicos
GROUP BY janela;` }],
      provas: [
        { nome: t('Manhã normal', 'Ordinary morning'), roteiro: [roda()], falha: t('A E4 passou às 10:07 e chegou às 10:21: ela conta na janela das 10:00, que soma 10 + 20 + 5 = 35. A E3, das 10:15:00 em ponto, já é da janela seguinte.', 'E4 passed at 10:07 and arrived at 10:21: it counts in the 10:00 window, which sums 10 + 20 + 5 = 35. E3, at exactly 10:15:00, already belongs to the next window.') },
        { nome: t('Medidor reenviou', 'The meter resent'), roteiro: [EV([['E1', 'C1', 10, '10:02:00', '10:40:00'], ['E3', 'C1', 30, '10:15:00', '10:41:00']]), roda()], falha: t('E1 e E3 chegaram de novo, em outra hora de chegada. É a mesma água, conte uma vez.', 'E1 and E3 arrived again, with another arrival time. It is the same water, count it once.') },
        { nome: t('Dois eventos iguais e diferentes', 'Two events alike yet different'), roteiro: [EV([['E8', 'C1', 10, '10:02:00', '10:02:06']]), roda()], falha: t('A E8 tem os mesmos litros e a mesma hora da E1, mas é outro evento (outro id). Os dois contam.', 'E8 has the same litres and time as E1, but it is another event (another id). Both count.') },
      ],
      fb: t('Mesmo número, chegue a água na ordem que chegar. Essa é a graça do tempo do evento: rodar de novo amanhã dá igual.', 'Same number, whatever order the water arrives in. That is the point of event time: running it again tomorrow gives the same.'),
      dicas: [t('Que coluna diz quando a água passou?', 'Which column says when the water passed?'), t('Troque a coluna do tempo e tire os reenvios antes de somar, numa CTE com um registro por id_evento.', 'Change the time column and remove resends before summing, in a CTE with one record per id_evento.')] },
    { tipo: 'previsao', quem: 'reed', pergunta: t('O painel mostra "a última hora", com uma janela de 60 minutos que começa a cada 15. Um único evento de 10 litros entra na conta de quantas janelas?', 'The dashboard shows "the last hour", with a 60-minute window starting every 15. A single 10-litre event is counted in how many windows?'),
      resposta: 4, fb: t('60 ÷ 15 = 4. Um evento das 10:20 está nas janelas que começam às 9:30, 9:45, 10:00 e 10:15. Somar essas janelas entre si contaria a água quatro vezes, e o motor também guarda quatro parciais por casa na memória.', '60 ÷ 15 = 4. An event at 10:20 is in the windows starting at 9:30, 9:45, 10:00 and 10:15. Adding those windows together would count the water four times, and the engine also keeps four partials per house in memory.'),
      dicas: [t('Pegue um evento das 10:20 e liste as janelas que o contêm.', 'Take an event at 10:20 and list the windows containing it.'), t('Começos possíveis: 9:30, 9:45...', 'Possible starts: 9:30, 9:45...'), t('4.', '4.')] },
    { tipo: 'marcar', quem: 'brook', pergunta: t('Janelas fixas de 15 minutos, tolerância de 10. Os eventos estão na ordem de chegada. A marca é o maior horário já visto ANTES do evento, menos 10 min. Marque os que chegaram com a janela deles já fechada.', '15-minute tumbling windows, 10-minute tolerance. Events are in arrival order. The watermark is the highest time seen BEFORE the event, minus 10 min. Mark those that arrived with their window already closed.'),
      colunas: [t('evento', 'event'), t('passou às', 'passed at'), t('maior visto antes', 'highest seen before')],
      linhas: [['E1', '10:04', ''], ['E2', '10:16', '10:04'], ['E3', '10:12', '10:16'], ['E4', '10:26', '10:16'], ['E5', '10:13', '10:26'], ['E6', '10:20', '10:26'], ['E7', '10:41', '10:26'], ['E8', '10:28', '10:41'], ['E9', '10:33', '10:41']],
      certas: [4, 7], fb: t('A E5 é da janela 10:00–10:15 e chegou com a marca em 10:16: fechada. A E8 é da janela 10:15–10:30 e a marca estava em 10:31: fechada. A E3 também veio fora de ordem, mas a marca era 10:06 e a janela dela seguia aberta. Fora de ordem e atrasado são coisas diferentes.', 'E5 belongs to window 10:00–10:15 and arrived with the watermark at 10:16: closed. E8 belongs to 10:15–10:30 and the watermark was at 10:31: closed. E3 also came out of order, but the watermark was 10:06 and its window was still open. Out of order and late are different things.'),
      dicas: [t('Para cada evento: onde termina a janela dele, e onde está a marca?', 'For each event: where does its window end, and where is the watermark?'), t('Marca = maior visto antes − 10 min. A janela fecha quando a marca chega ao fim dela.', 'Watermark = highest seen before − 10 min. The window closes when the watermark reaches its end.'), t('E5 e E8.', 'E5 and E8.')] },
    { tipo: 'sql', modo: 'consulta', quem: 'reed', pergunta: t('Monte janelas de sessão: na mesma casa, uma sessão acaba quando passam mais de 30 minutos sem evento. Colunas: id_casa, inicio, fim (primeiro e último medido_em), litros.', 'Build session windows: in the same house, a session ends when more than 30 minutes pass with no event. Columns: id_casa, inicio, fim (first and last medido_em), litros.'),
      esquema: ESQ_S, arquivos: [{ nome: 'sessoes.sql', inicial: t(`-- LAG(medido_em) OVER (...) traz o evento anterior da casa
-- unixepoch(a) - unixepoch(b) dá a distância em segundos
`, `-- LAG(medido_em) OVER (...) brings the house's previous event
-- unixepoch(a) - unixepoch(b) gives the distance in seconds
`), solucao: `WITH marcado AS (
  SELECT *,
         CASE WHEN unixepoch(medido_em) - unixepoch(LAG(medido_em) OVER (PARTITION BY id_casa ORDER BY medido_em)) <= 1800
              THEN 0 ELSE 1 END AS comeca
  FROM eventos
), numerado AS (
  SELECT *, SUM(comeca) OVER (PARTITION BY id_casa ORDER BY medido_em) AS sessao
  FROM marcado
)
SELECT id_casa, MIN(medido_em) AS inicio, MAX(medido_em) AS fim, SUM(litros) AS litros
FROM numerado
GROUP BY id_casa, sessao;` }],
      provas: [
        { nome: t('Duas casas', 'Two houses'), roteiro: [roda()], falha: t('A C1 tem duas sessões: 10:00 a 10:45 (30 litros) e uma de um evento só, às 11:30. A distância que conta é até o evento anterior, e não até o começo.', 'C1 has two sessions: 10:00 to 10:45 (30 litres) and one with a single event, at 11:30. The distance that counts is to the previous event, not to the start.') },
        { nome: t('Silêncio de 30 minutos cravados', 'A silence of exactly 30 minutes'), roteiro: [EV([['E6', 'C2', 3, '10:35:00', '10:35:01'], ['E7', 'C2', 4, '11:05:01', '11:05:02']]), roda()], falha: t('Na C2, 10:05 e 10:35 distam 30 minutos exatos: mesma sessão. De 10:35:00 a 11:05:01 há 30 minutos e 1 segundo: sessão nova.', 'In C2, 10:05 and 10:35 are exactly 30 minutes apart: same session. From 10:35:00 to 11:05:01 there are 30 minutes and 1 second: a new session.') },
        { nome: t('Atrasado que costura duas sessões', 'A late event that stitches two sessions'), roteiro: [EV([['E8', 'C1', 1, '11:10:00', '12:00:00']]), roda()], falha: t('A E8, das 11:10, chegou por último e liga as duas sessões da C1 numa só, de 10:00 a 11:30. Ordene pela hora do evento.', 'E8, from 11:10, arrived last and joins C1\'s two sessions into one, from 10:00 to 11:30. Order by event time.') },
      ],
      fb: t('Marcar onde começa e somar as marcas: esse truque se chama gaps and islands e serve para qualquer sequência com interrupção. Repare que um atrasado juntou duas sessões já contadas; por isso sessão é a janela mais difícil de um motor de streaming.', 'Mark where it starts and add up the marks: this trick is called gaps and islands and works for any interrupted sequence. Notice how one late event joined two sessions already counted; that is why sessions are the hardest window for a streaming engine.'),
      dicas: [t('Duas camadas: primeiro descubra quais eventos abrem sessão, depois dê um número a cada sessão.', 'Two layers: first find which events open a session, then give each session a number.'), t('comeca = 1 quando a distância ao anterior passa de 1800 s ou não há anterior. SUM(comeca) OVER (... ORDER BY medido_em) numera.', 'comeca = 1 when the distance to the previous exceeds 1800 s or there is no previous. SUM(comeca) OVER (... ORDER BY medido_em) numbers them.')] },
    { tipo: 'sql', modo: 'consulta', transf: true, quem: 'brook', pergunta: t('Simule o motor: janelas fixas de 10 minutos, tolerância de 5. Para cada janela, separe litros no_prazo e atrasados. A marca é o maior medido_em entre os que chegaram antes, menos 5 min. Atrasado: a marca já alcançou o fim da janela dele. Colunas: janela, no_prazo, atrasados.', 'Simulate the engine: 10-minute tumbling windows, 5-minute tolerance. For each window split litres into no_prazo (on time) and atrasados (late). The watermark is the highest medido_em among those that arrived before, minus 5 min. Late: the watermark has reached the end of its window. Columns: janela, no_prazo, atrasados.'),
      esquema: ESQ_W, arquivos: [{ nome: 'motor.sql', inicial: t('-- um quadro de janela que para na linha anterior:\n-- ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING\n', '-- a window frame that stops at the previous row:\n-- ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING\n'), solucao: `WITH visto AS (
  SELECT litros,
         (unixepoch(medido_em) / 600) * 600 AS ini,
         MAX(unixepoch(medido_em)) OVER (
           ORDER BY chegou_em ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING
         ) - 300 AS marca
  FROM eventos
), julgado AS (
  SELECT *, CASE WHEN marca >= ini + 600 THEN 1 ELSE 0 END AS tarde FROM visto
)
SELECT datetime(ini, 'unixepoch') AS janela,
       SUM(CASE WHEN tarde = 0 THEN litros ELSE 0 END) AS no_prazo,
       SUM(CASE WHEN tarde = 1 THEN litros ELSE 0 END) AS atrasados
FROM julgado
GROUP BY ini;` }],
      provas: [
        { nome: t('Um fora de ordem, um atrasado', 'One out of order, one late'), roteiro: [roda()], falha: t('A E4 (10:08) chegou com a marca em 10:11, e a janela dela fechou às 10:10: atrasada. A E6 também. A janela das 10:00 fica com 30 no prazo e 12 atrasados.', 'E4 (10:08) arrived with the watermark at 10:11, and its window closed at 10:10: late. So is E6. The 10:00 window has 30 on time and 12 late.') },
        { nome: t('Fora de ordem dentro da tolerância', 'Out of order within the tolerance'), roteiro: [`DELETE FROM eventos; ${EV([['E1', 'C1', 10, '10:14:00', '10:14:01'], ['E2', 'C1', 20, '10:09:00', '10:14:30'], ['E3', 'C1', 30, '10:15:00', '10:15:01'], ['E4', 'C1', 40, '10:09:59', '10:15:30']])}`, roda()], falha: t('Com o maior horário em 10:14 a marca é 10:09, e a E2 ainda entra. Com 10:15 a marca é exatamente 10:10, o fim da janela: a E4 chega tarde.', 'With the highest time at 10:14 the watermark is 10:09, and E2 still gets in. At 10:15 the watermark is exactly 10:10, the end of the window: E4 is late.') },
        { nome: t('A marca não anda para trás', 'The watermark never moves back'), roteiro: [`DELETE FROM eventos; ${EV([['E1', 'C1', 10, '10:01:00', '10:01:01'], ['E2', 'C1', 20, '10:58:00', '10:58:01'], ['E3', 'C2', 5, '10:02:00', '10:58:02'], ['E4', 'C2', 7, '10:03:00', '10:58:03']])}`, roda()], falha: t('A E2 levou a marca para 10:53. A E3, das 10:02, chegou depois e não puxa a marca de volta: a E4 também chega tarde. Use o maior horário até ali, e não o do evento anterior.', 'E2 took the watermark to 10:53. E3, from 10:02, arrived later and does not pull it back: E4 is late too. Use the highest time so far, not the time of the previous event.') },
        { nome: t('Janela só de atrasados', 'A window with only late events'), roteiro: [EV([['E9', 'C2', 11, '09:55:00', '10:40:00']]), roda()], falha: t('A E9 é da janela 09:50, que não teve ninguém no prazo: no_prazo 0 e atrasados 11.', 'E9 belongs to window 09:50, which had nobody on time: no_prazo 0 and atrasados 11.') },
      ],
      fb: t('Você escreveu em SQL a regra que Flink, Beam e Spark aplicam por dentro. O detalhe varia: o Spark, por exemplo, só avança a marca entre um microlote e outro. O que fazer com os atrasados é decisão de negócio: descartar, corrigir o resultado já publicado ou mandar para uma saída separada. Tolerância maior perde menos e avisa mais tarde: para um alarme de cheia, isso pesa.', 'You wrote in SQL the rule that Flink, Beam and Spark apply inside. Details vary: Spark, for example, only moves the watermark between one micro-batch and the next. What to do with late events is a business decision: drop them, correct the published result or send them to a side output. A larger tolerance loses less and warns later: for a flood alarm, that matters.'),
      dicas: [t('Para cada evento você precisa de dois números: o fim da janela dele e a marca naquele instante.', 'For each event you need two numbers: the end of its window and the watermark at that instant.'), t('Ordene por chegou_em, use MAX com o quadro que para na linha anterior, subtraia 300 e compare com ini + 600. No primeiro evento a marca é NULL: no prazo.', 'Order by chegou_em, use MAX with the frame that stops at the previous row, subtract 300 and compare with ini + 600. For the first event the watermark is NULL: on time.')] },
  ],
};
