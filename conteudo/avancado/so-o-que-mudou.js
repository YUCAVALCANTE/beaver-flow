import { t, roda, tab, cod } from './_base.js';

const ESQ = `CREATE TABLE origem_leituras (id_leitura TEXT PRIMARY KEY, id_casa TEXT, litros INTEGER, atualizado_em TEXT);
CREATE TABLE bronze_leituras (id_leitura TEXT, id_casa TEXT, litros INTEGER, atualizado_em TEXT);
CREATE TABLE controle (tabela TEXT PRIMARY KEY, marca TEXT NOT NULL);
INSERT INTO controle VALUES ('leituras', '1900-01-01 00:00:00');
INSERT INTO origem_leituras VALUES
 ('L1','C1',120,'2026-03-01 08:00:00'), ('L2','C2',90,'2026-03-01 09:30:00'), ('L3','C3',150,'2026-03-01 11:00:00');`;
const VE = `SELECT 'leitura' AS o_que, id_leitura AS id, litros, atualizado_em FROM bronze_leituras
UNION ALL SELECT 'marca', tabela, NULL, marca FROM controle`;

const ESQ2 = ESQ.replace('CREATE TABLE bronze_leituras (id_leitura TEXT, id_casa TEXT, litros INTEGER, atualizado_em TEXT);',
  'CREATE TABLE bronze_leituras (id_leitura TEXT, id_casa TEXT, litros INTEGER, atualizado_em TEXT, PRIMARY KEY (id_leitura, atualizado_em));');

export default {
  id: 'so-o-que-mudou', mundo: 2, estacao: 'comportas', quem: 'reed',
  titulo: t('Só o que mudou', 'Only what changed'),
  resumo: t('Carga incremental com marca-d\'água: ler pouco, não repetir e não perder o que chega atrasado.', 'Incremental loads with a watermark: read little, never repeat and never lose what arrives late.'),
  seo: { slug: 'carga-incremental-marca-dagua', titulo: t('Carga incremental com marca-d\'água em SQL: aula avançada grátis', 'Incremental loads with a watermark in SQL: free advanced lesson') },
  passos: [
    { tipo: 'fala', quem: 'reed', texto: t('Toda noite eu copio a tabela inteira de leituras: 40 milhões de linhas, três horas de bomba ligada. Ontem mudaram 12 mil. Estou movendo um lago para trocar um balde.', 'Every night I copy the whole readings table: 40 million rows, three hours of pumping. Yesterday 12 thousand changed. I am moving a lake to replace a bucket.') },
    { tipo: 'ideia', quem: 'reed', titulo: t('A marca na parede do reservatório', 'The mark on the reservoir wall'),
      texto: t('Na carga completa, você copia tudo de novo. Na incremental, você guarda até onde já leu e pede só o que veio depois. Esse "até onde" é a marca-d\'água da carga: o maior valor de atualizado_em que já entrou no Bronze.', 'In a full load you copy everything again. In an incremental load you store how far you have read and ask only for what came after. That "how far" is the load watermark: the largest atualizado_em that has already entered Bronze.'),
      mais: [
        cod(`-- 1. só o que passou da marca
SELECT * FROM origem_leituras
WHERE atualizado_em > (SELECT marca FROM controle WHERE tabela = 'leituras');

-- 2. a marca anda até onde a carga chegou
UPDATE controle SET marca = '2026-03-01 11:00:00'
WHERE tabela = 'leituras';`, t('Os dois tempos de uma carga incremental', 'The two beats of an incremental load')),
        t('Dois cuidados que separam o exemplo da vida real. Primeiro: a marca sai dos dados que você gravou, nunca do relógio. Se a rodada usa a hora de agora, tudo o que a origem gravar com um relógio um pouco atrasado some para sempre. Segundo: o que acontece quando não chega nada? MAX() de uma tabela vazia é NULL, e nenhuma data é maior que NULL: a carga fica cega, sem dar erro.', 'Two precautions separate the example from real life. First: the mark comes from the data you stored, never from the clock. If the run uses the current time, anything the source writes with a slightly slow clock is lost forever. Second: what happens when nothing arrives? MAX() of an empty table is NULL, and no date is greater than NULL: the load goes blind, with no error.'),
      ] },
    { tipo: 'previsao', quem: 'reed', pergunta: t('A marca está em 2026-03-02 06:00:00. A carga pede atualizado_em > marca. Quantas linhas entram?', 'The mark is at 2026-03-02 06:00:00. The load asks for atualizado_em > mark. How many rows come in?'),
      tabela: { colunas: ['id_leitura', 'atualizado_em'], linhas: [['L10', '2026-03-01 23:10:00'], ['L11', '2026-03-02 05:59:59'], ['L12', '2026-03-02 06:00:00'], ['L13', '2026-03-02 06:00:01'], ['L14', '2026-03-02 09:40:00'], ['L10', '2026-03-02 10:05:00']] },
      resposta: 3, fb: t('L13, L14 e a nova versão da L10. A L12, igual à marca, fica de fora: ela é justamente a linha que definiu a marca. Se duas linhas dividem o mesmo segundo e só uma foi lida, a outra se perde; guarde essa dúvida, ela volta daqui a pouco.', 'L13, L14 and the new version of L10. L12, equal to the mark, stays out: it is the very row that set the mark. If two rows share the same second and only one was read, the other is lost; keep that doubt, it comes back shortly.'),
      dicas: [t('Compare cada horário com a marca, segundo por segundo.', 'Compare each time with the mark, second by second.'), t('"Maior que" não inclui o igual. E uma leitura corrigida conta como linha nova.', '"Greater than" does not include equal. And a corrected reading counts as a new row.'), t('3: L13, L14 e a L10 corrigida.', '3: L13, L14 and the corrected L10.')] },
    { tipo: 'sql', quem: 'reed', pergunta: t('Escreva a carga incremental: copie para bronze_leituras só o que passou da marca e depois avance a marca. Ela vai rodar muitas vezes.', 'Write the incremental load: copy into bronze_leituras only what is past the mark, then move the mark forward. It will run many times.'),
      esquema: ESQ, arquivos: [{ nome: 'carga.sql',
        inicial: t(`-- 1. copie as linhas novas de origem_leituras
INSERT INTO bronze_leituras
SELECT id_leitura, id_casa, litros, atualizado_em
FROM origem_leituras;

-- 2. avance a marca em controle
`, `-- 1. copy the new rows from origem_leituras
INSERT INTO bronze_leituras
SELECT id_leitura, id_casa, litros, atualizado_em
FROM origem_leituras;

-- 2. move the mark in controle forward
`),
        solucao: `INSERT INTO bronze_leituras
SELECT id_leitura, id_casa, litros, atualizado_em
FROM origem_leituras
WHERE atualizado_em > (SELECT marca FROM controle WHERE tabela = 'leituras');

UPDATE controle
SET marca = COALESCE((SELECT MAX(atualizado_em) FROM bronze_leituras), marca)
WHERE tabela = 'leituras';` }],
      provas: [
        { nome: t('Primeira carga', 'First load'), roteiro: [roda()], consulta: VE, falha: t('Na primeira rodada, as três leituras precisam entrar e a marca precisa ir para a hora da mais nova.', 'On the first run, the three readings must come in and the mark must move to the time of the newest one.') },
        { nome: t('Rodar sem novidade', 'Run with nothing new'), roteiro: [roda(), roda()], consulta: VE, falha: t('Rodei duas vezes sem nada novo na origem e o Bronze mudou. A segunda rodada precisa filtrar pela marca.', 'I ran it twice with nothing new at the source and Bronze changed. The second run must filter by the mark.') },
        { nome: t('Leitura nova e leitura corrigida', 'New reading and corrected reading'), roteiro: [roda(), "INSERT INTO origem_leituras VALUES ('L4','C4',60,'2026-03-02 07:00:00'); UPDATE origem_leituras SET litros = 95, atualizado_em = '2026-03-02 07:30:00' WHERE id_leitura = 'L2'", roda()], consulta: VE, falha: t('Chegou a L4 e a L2 foi corrigida. No Bronze entram as duas como linhas novas, e a versão antiga da L2 continua lá.', 'L4 arrived and L2 was corrected. Both enter Bronze as new rows, and the old version of L2 stays there.') },
        { nome: t('A origem apagou o que era velho', 'The source purged old rows'), roteiro: [roda(), "DELETE FROM origem_leituras WHERE atualizado_em < '2026-03-01 10:00:00'; INSERT INTO origem_leituras VALUES ('L5','C5',200,'2026-03-03 08:00:00')", roda()], consulta: VE, falha: t('A origem só guarda alguns dias e limpou o resto. O Bronze é a única cópia do passado: não apague para recarregar.', 'The source keeps only a few days and purged the rest. Bronze is the only copy of the past: do not delete it to reload.') },
        { nome: t('Origem vazia no primeiro dia', 'Empty source on day one'), roteiro: ['DELETE FROM origem_leituras', roda(), "INSERT INTO origem_leituras VALUES ('L9','C1',70,'2026-03-04 08:00:00')", roda()], consulta: VE, falha: t('Na primeira rodada não havia nada, e a marca virou NULL ou travou a gravação. O MAX() de nada é NULL: mantenha a marca antiga nesse caso.', 'On the first run there was nothing, and the mark became NULL or blocked the write. MAX() of nothing is NULL: keep the old mark in that case.') },
      ],
      fb: t('Cinco situações, e o Bronze ficou certo em todas. Repare que a marca sai do que foi gravado, e que o COALESCE segura a marca quando não há nada para ler.', 'Five situations, and Bronze was right in all of them. Notice that the mark comes from what was stored, and COALESCE holds the mark when there is nothing to read.'),
      dicas: [t('Falta um WHERE no SELECT que compare atualizado_em com a marca guardada em controle, e falta o UPDATE.', 'The SELECT lacks a WHERE comparing atualizado_em with the mark stored in controle, and the UPDATE is missing.'), t('A marca nova é o MAX(atualizado_em) do Bronze. Para o caso em que não há linha nenhuma, COALESCE(novo_valor, marca).', 'The new mark is MAX(atualizado_em) from Bronze. For the case with no rows at all, COALESCE(new_value, marca).')] },
    { tipo: 'marcar', quem: 'brook', pergunta: t('A rodada das 10:00 deixou a marca em 09:58. A próxima, às 11:00, pede atualizado_em > 09:58. Marque as leituras que NUNCA vão entrar no Bronze.', 'The 10:00 run left the mark at 09:58. The next one, at 11:00, asks for atualizado_em > 09:58. Mark the readings that will NEVER enter Bronze.'),
      colunas: ['id_leitura', 'atualizado_em', t('chegou à origem às', 'reached the source at')],
      linhas: [['L20', '09:41', '09:42'], ['L21', '09:58', '09:58'], ['L22', '09:47', '10:20'], ['L23', '10:03', '10:03'], ['L24', '09:55', '10:21'], ['L25', '10:31', '10:32'], ['L26', '09:12', '09:59']],
      certas: [2, 4], fb: t('L22 e L24 foram medidas antes da marca, mas só chegaram à origem depois da rodada: o medidor da Ilha ficou sem sinal. Para a carga, elas parecem velhas e já lidas. Nenhum erro aparece, só falta água na conta.', 'L22 and L24 were measured before the mark but only reached the source after the run: the Island meter had no signal. To the load they look old and already read. No error shows up, the total is just short of water.'),
      dicas: [t('Para se perder, a leitura precisa de duas coisas ao mesmo tempo. Quais?', 'To get lost, a reading needs two things at once. Which?'), t('Horário até 09:58 e chegada depois das 10:00.', 'Time up to 09:58 and arrival after 10:00.'), t('L22 e L24.', 'L22 and L24.')] },
    { tipo: 'ideia', quem: 'reed', titulo: t('Reler um pouco, gravar uma vez só', 'Reread a little, write only once'),
      texto: t('O remédio comum é a sobreposição: em vez de começar na marca, comece um pouco antes dela, umas duas horas, por exemplo. Assim os atrasados dessa faixa entram. O preço é reler linhas que já estão no Bronze, então a gravação precisa ignorar as repetidas.', 'The usual remedy is an overlap: instead of starting at the mark, start a little before it, say two hours. Late rows in that stretch get in. The price is rereading rows already in Bronze, so the write must ignore repeats.'),
      mais: [
        cod(`-- com a chave (id_leitura, atualizado_em), a repetida é ignorada
INSERT INTO bronze_leituras
SELECT ... FROM origem_leituras
WHERE atualizado_em > datetime('2026-03-01 11:00:00', '-2 hours')
ON CONFLICT (id_leitura, atualizado_em) DO NOTHING;`, t('datetime() do SQLite soma e subtrai tempo', 'SQLite\'s datetime() adds and subtracts time')),
        t('Limites da técnica: o que atrasar mais do que a faixa ainda se perde, e linha apagada na origem nunca aparece, porque não há o que ler. Por isso times sérios combinam a carga incremental com uma conferência completa de tempos em tempos, ou leem o diário de mudanças do banco (CDC, change data capture), que registra cada inclusão, alteração e exclusão na ordem em que foi confirmada. Em API, a mesma ideia aparece como cursor de paginação: guarde o último cursor, e não o número da página.', 'Limits of the technique: whatever is later than the overlap is still lost, and a row deleted at the source never shows up, because there is nothing to read. That is why serious teams combine incremental loads with a full check from time to time, or read the database change log (CDC, change data capture), which records every insert, update and delete in the order it was committed. In APIs the same idea appears as a pagination cursor: store the last cursor, not the page number.'),
      ] },
    { tipo: 'previsao', quem: 'beaver', pergunta: t('A origem recebe 12.000 linhas por hora, por igual. A carga roda de hora em hora e relê 3 horas antes da marca. Quantas linhas ela lê por rodada?', 'The source receives 12,000 rows per hour, evenly. The load runs hourly and rereads 3 hours before the mark. How many rows does it read per run?'),
      resposta: 48000, fb: t('Uma hora nova mais três relidas: 4 × 12.000 = 48.000. Só 12.000 são novidade. É quatro vezes mais leitura, e ainda assim 0,12% de uma carga completa de 40 milhões. A faixa certa vem de medir o atraso real, não de um chute redondo.', 'One new hour plus three reread: 4 × 12,000 = 48,000. Only 12,000 are new. It is four times more reading, and still 0.12% of a full load of 40 million. The right overlap comes from measuring real lateness, not from a round guess.'),
      dicas: [t('Quantas horas de dados cada rodada percorre no total?', 'How many hours of data does each run cover in total?'), t('A hora nova mais as três de sobreposição.', 'The new hour plus the three overlapping ones.'), t('48.000.', '48,000.')] },
    { tipo: 'sql', transf: true, quem: 'reed', pergunta: t('Construa a carga que vai para produção: relê 2 horas antes da marca, não repete linha, a marca nunca volta e uma queda no meio não deixa nada pela metade.', 'Build the load that goes to production: it rereads 2 hours before the mark, never repeats a row, the mark never goes back and a crash halfway leaves nothing half done.'),
      esquema: ESQ2, arquivos: [{ nome: 'carga.sql', inicial: t('-- bronze_leituras agora tem chave: (id_leitura, atualizado_em)\n', '-- bronze_leituras now has a key: (id_leitura, atualizado_em)\n'),
        solucao: `BEGIN;

INSERT INTO bronze_leituras
SELECT id_leitura, id_casa, litros, atualizado_em
FROM origem_leituras
WHERE atualizado_em > (SELECT datetime(marca, '-2 hours') FROM controle WHERE tabela = 'leituras')
ON CONFLICT (id_leitura, atualizado_em) DO NOTHING;

UPDATE controle
SET marca = COALESCE((SELECT MAX(atualizado_em) FROM bronze_leituras), marca)
WHERE tabela = 'leituras';

COMMIT;` }],
      provas: [
        { nome: t('Primeira carga e repetição', 'First load and repeat'), roteiro: [roda(), roda()], consulta: VE, falha: t('Rodei duas vezes seguidas. O resultado precisa ser o mesmo da primeira.', 'I ran it twice in a row. The result must be the same as the first time.') },
        { nome: t('Atrasada dentro das 2 horas', 'Late within the 2 hours'), roteiro: [roda(), "INSERT INTO origem_leituras VALUES ('L7','C9',45,'2026-03-01 09:40:00')", roda()], consulta: VE, falha: t('A L7 foi medida às 09:40 e chegou depois da carga, com a marca em 11:00. Ela cabe nas 2 horas de sobreposição e tinha que entrar, sem a marca andar para trás.', 'L7 was measured at 09:40 and arrived after the load, with the mark at 11:00. It fits in the 2-hour overlap and should have come in, without the mark moving back.') },
        { nome: t('Sem varrer a origem inteira', 'Without scanning the whole source'), roteiro: [roda(), "INSERT INTO origem_leituras VALUES ('L8','C9',45,'2026-03-01 05:00:00'), ('L6','C2',88,'2026-03-01 11:30:00')", roda()], consulta: VE, falha: t('Uma linha de seis horas atrás entrou, ou a L6 ficou de fora. A carga combinada lê só a partir de 2 horas antes da marca; ler tudo acha a linha velha, mas paga a carga completa toda vez.', 'A row from six hours ago came in, or L6 was left out. The agreed load reads only from 2 hours before the mark; reading everything finds the old row but pays for a full load every time.') },
        { nome: t('Queda em cada comando', 'Crash at every command'), roteiro: [roda(), "INSERT INTO origem_leituras VALUES ('L4','C4',60,'2026-03-02 07:00:00')", roda({ cai: true })], consulta: VE, falha: t('Derrubei a rodada depois de cada comando e olhei o banco sem rodar de novo: as linhas entraram e a marca não andou, ou o contrário. Ponha os dois passos na mesma transação.', 'I killed the run after each command and looked at the database without running again: the rows came in and the mark did not move, or the reverse. Put both steps in the same transaction.'), tudoOuNada: true },
        { nome: t('Origem vazia', 'Empty source'), roteiro: ['DELETE FROM origem_leituras', roda(), "INSERT INTO origem_leituras VALUES ('L9','C1',70,'2026-03-04 08:00:00')", roda()], consulta: VE, falha: t('Com a origem vazia na primeira rodada, a marca virou NULL ou a gravação falhou. Preserve a marca antiga.', 'With an empty source on the first run, the mark became NULL or the write failed. Keep the old mark.') },
      ],
      fb: t('Essa carga pode ir para a produção: lê pouco, aguenta repetição, atraso e queda. Num banco com muitas gravações ao mesmo tempo, ainda vale a conferência completa semanal para o que passar da faixa.', 'This load can go to production: it reads little and survives repeats, lateness and crashes. In a database with many concurrent writes, a weekly full check is still worth it for whatever falls outside the overlap.'),
      dicas: [t('Três peças: BEGIN e COMMIT em volta, um filtro com datetime(marca, \'-2 hours\') e uma regra para a chave repetida.', 'Three pieces: BEGIN and COMMIT around it, a filter with datetime(marca, \'-2 hours\') and a rule for the repeated key.'), t('A marca vem do MAX do Bronze inteiro, e não só do lote: assim uma rodada que só trouxe atrasados não puxa a marca para trás.', 'The mark comes from the MAX of the whole Bronze, not just the batch: that way a run that brought only late rows does not pull the mark back.')] },
  ],
};
