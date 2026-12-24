import { t, roda, tab, cod } from './_base.js';

const BASE = `CREATE TABLE bronze (data TEXT, id_casa TEXT, litros INTEGER);
CREATE TABLE silver (data TEXT, id_casa TEXT, litros INTEGER);
CREATE TABLE gold (data TEXT PRIMARY KEY, litros INTEGER);
CREATE TABLE painel (data TEXT PRIMARY KEY, litros INTEGER);
INSERT INTO bronze VALUES ('2026-03-01','C1',100), ('2026-03-01','C2',80), ('2026-03-02','C1',110), ('2026-03-03','C2',70), ('2026-03-04','C1',90);`;
const VE = `SELECT 'silver' AS onde, data, id_casa AS casa, litros FROM silver
UNION ALL SELECT 'gold', data, NULL, litros FROM gold
UNION ALL SELECT 'painel', data, NULL, litros FROM painel`;
const D = (n, o = {}) => roda({ ds: `2026-03-0${n}`, ...o });

const IMPORTS = `from datetime import datetime, timedelta
from airflow.sdk import DAG
from airflow.providers.common.sql.operators.sql import SQLExecuteQueryOperator, SQLCheckOperator
`;
const LER = `with DAG(dag_id="consumo_diario", schedule="0 6 * * *", start_date=datetime(2026, 3, 1)) as dag:
    painel = SQLExecuteQueryOperator(task_id="painel", sql="...")
    silver = SQLExecuteQueryOperator(task_id="silver", sql="...")
    testes = SQLCheckOperator(task_id="testes", sql="...")
    bronze = SQLExecuteQueryOperator(task_id="bronze", sql="...")
    gold = SQLExecuteQueryOperator(task_id="gold", sql="...")

    bronze >> silver
    gold << testes
    silver >> testes
    gold >> painel`;

const DAG1 = (setas) => `${IMPORTS}
with DAG(dag_id="consumo", schedule="0 6 * * *", start_date=datetime(2026, 3, 1)) as dag:
    silver = SQLExecuteQueryOperator(
        task_id="silver",
        sql="""
            DELETE FROM silver WHERE data = '{{ ds }}';
            INSERT INTO silver SELECT * FROM bronze WHERE data = '{{ ds }}'
        """,
    )
    gold = SQLExecuteQueryOperator(
        task_id="gold",
        sql="""
            DELETE FROM gold WHERE data = '{{ ds }}';
            INSERT INTO gold SELECT data, SUM(litros) FROM silver WHERE data = '{{ ds }}' GROUP BY data
        """,
    )
    painel = SQLExecuteQueryOperator(
        task_id="painel",
        sql="""
            DELETE FROM painel WHERE data = '{{ ds }}';
            INSERT INTO painel SELECT data, litros FROM gold WHERE data = '{{ ds }}'
        """,
    )

${setas}
`;
const DAG2_INI = `${IMPORTS}
with DAG(dag_id="consumo", schedule="0 6 * * *", start_date=datetime(2026, 3, 1)) as dag:
    silver = SQLExecuteQueryOperator(
        task_id="silver",
        sql="""
            DELETE FROM silver;
            INSERT INTO silver SELECT * FROM bronze WHERE data = date('now')
        """,
    )
    gold = SQLExecuteQueryOperator(
        task_id="gold",
        sql="INSERT INTO gold SELECT data, SUM(litros) FROM silver GROUP BY data",
    )

    silver >> gold
`;
const DAG2_SOL = `${IMPORTS}
with DAG(
    dag_id="consumo",
    schedule="0 6 * * *",
    start_date=datetime(2026, 3, 1),
    default_args={"retries": 2, "retry_delay": timedelta(minutes=5)},
) as dag:
    silver = SQLExecuteQueryOperator(
        task_id="silver",
        sql="""
            DELETE FROM silver WHERE data = '{{ ds }}';
            INSERT INTO silver SELECT * FROM bronze WHERE data = '{{ ds }}'
        """,
    )
    gold = SQLExecuteQueryOperator(
        task_id="gold",
        sql="""
            DELETE FROM gold WHERE data = '{{ ds }}';
            INSERT INTO gold SELECT data, SUM(litros) FROM silver WHERE data = '{{ ds }}' GROUP BY data
        """,
    )

    silver >> gold
`;
const DAG3_SOL = `${IMPORTS}
with DAG(
    dag_id="consumo_diario",
    schedule="0 6 * * *",
    start_date=datetime(2026, 3, 1),
    catchup=True,
    default_args={"retries": 1, "retry_delay": timedelta(minutes=5)},
) as dag:
    silver = SQLExecuteQueryOperator(
        task_id="silver",
        sql="""
            DELETE FROM silver WHERE data = '{{ ds }}';
            INSERT INTO silver SELECT * FROM bronze WHERE data = '{{ ds }}'
        """,
    )
    confere = SQLCheckOperator(
        task_id="confere",
        sql="""
            SELECT COUNT(*) > 0, COALESCE(MIN(litros), -1) >= 0
            FROM silver WHERE data = '{{ ds }}'
        """,
    )
    gold = SQLExecuteQueryOperator(
        task_id="gold",
        sql="""
            DELETE FROM gold WHERE data = '{{ ds }}';
            INSERT INTO gold SELECT data, SUM(litros) FROM silver WHERE data = '{{ ds }}' GROUP BY data
        """,
    )
    painel = SQLExecuteQueryOperator(
        task_id="painel",
        sql="""
            DELETE FROM painel WHERE data = '{{ ds }}';
            INSERT INTO painel SELECT data, litros FROM gold WHERE data = '{{ ds }}'
        """,
    )

    silver >> confere >> gold >> painel
`;

export default {
  id: 'dag-em-codigo', mundo: 6, estacao: 'torre', quem: 'reed',
  titulo: t('O mapa vira código', 'The map becomes code'),
  resumo: t('Ler, consertar e escrever um DAG do Airflow em Python, com data, tentativas e uma porta de qualidade.', 'Read, fix and write an Airflow DAG in Python, with dates, retries and a quality gate.'),
  seo: { slug: 'airflow-dag-python-na-pratica', titulo: t('Airflow na prática: ler, consertar e escrever um DAG (avançado)', 'Airflow in practice: read, fix and write a DAG (advanced)') },
  passos: [
    { tipo: 'fala', quem: 'reed', texto: t('O sino desta torre toca às seis e o DAG acorda. Quem escreveu saiu da empresa. Deixou um arquivo Python, três setas e um bilhete: "às vezes o painel vem zerado, é só rodar de novo".', 'The bell in this tower rings at six and the DAG wakes up. Whoever wrote it has left. They left a Python file, three arrows and a note: "sometimes the dashboard comes out empty, just run it again".') },
    { tipo: 'ideia', quem: 'reed', titulo: t('Um arquivo que descreve, e não executa', 'A file that describes, and does not run'),
      texto: t('O arquivo do DAG é lido pelo Airflow muitas vezes por hora, só para saber quais tarefas existem e quem depende de quem. O SQL só roda quando chega a vez da tarefa. A seta a >> b quer dizer "b espera a terminar bem".', 'The DAG file is read by Airflow many times an hour, only to learn which tasks exist and who depends on whom. The SQL runs only when the task\'s turn comes. The arrow a >> b means "b waits for a to finish well".'),
      mais: [
        cod(`with DAG(
    dag_id="visitas",
    schedule="0 6 * * *",             # todo dia, às 6h
    start_date=datetime(2026, 3, 1),  # fixa: nunca datetime.now()
    catchup=False,                    # não cria as rodadas passadas ao ligar
    default_args={"retries": 2, "retry_delay": timedelta(minutes=5)},
) as dag:
    contar = SQLExecuteQueryOperator(
        task_id="contar",
        sql="""
            DELETE FROM visitas_dia WHERE data = '{{ ds }}';
            INSERT INTO visitas_dia
            SELECT data, COUNT(*) FROM visitas WHERE data = '{{ ds }}' GROUP BY data
        """,
    )`),
        t('{{ ds }} é trocado pela data da rodada na hora de executar. Por isso, ao refazer o dia 1º no dia 20, a tarefa recebe 2026-03-01. No Airflow 3, por padrão, um agendamento cron como esse usa a data em que a rodada dispara; no Airflow 2, o mesmo cron diário recebia a data do dia anterior. Ao trabalhar num DAG antigo, confira a versão antes de mexer na data. Nesta oficina só há um banco; no trabalho, cada tarefa também leva conn_id, o nome da conexão guardada no Airflow, para a senha nunca aparecer no código.', '{{ ds }} is replaced with the run date at execution time. So when you redo the 1st on the 20th, the task receives 2026-03-01. In Airflow 3, by default, a cron schedule like this uses the date on which the run fires; in Airflow 2 the same daily cron received the previous day\'s date. When working on an old DAG, check the version before touching dates. This workshop has a single database; at work each task also carries conn_id, the name of the connection stored in Airflow, so the password never shows up in the code.'),
        t('Duas tarefas sem seta entre elas podem rodar em qualquer ordem, ou juntas. Às vezes a ordem dá certo por sorte. É daí que vem o "às vezes o painel vem zerado".', 'Two tasks with no arrow between them may run in any order, or together. Sometimes the order works out by luck. That is where "sometimes the dashboard comes out empty" comes from.'),
      ] },
    { tipo: 'ordenar', quem: 'reed', pergunta: t('Leia o DAG e ponha as tarefas na ordem em que elas rodam.', 'Read the DAG and put the tasks in the order they run.'), codigo: LER,
      itens: ['bronze', 'silver', 'testes', 'gold', 'painel'].map(x => t(x, x)),
      fb: t('A ordem das linhas no arquivo não conta: quem manda são as setas. E gold << testes é o mesmo que testes >> gold.', 'The order of the lines in the file does not count: the arrows rule. And gold << testes is the same as testes >> gold.'),
      dicas: [t('Ignore a ordem em que as tarefas foram criadas. Quem não tem ninguém apontando para ela?', 'Ignore the order in which tasks were created. Which one has nobody pointing to it?'), t('Uma das setas está escrita ao contrário. Leia "a ponta aponta para quem espera".', 'One of the arrows is written backwards. Read it as "the tip points to whoever waits".'), t('bronze, silver, testes, gold, painel.', 'bronze, silver, testes, gold, painel.')] },
    { tipo: 'sql', modo: 'dag', quem: 'reed', pergunta: t('O bilhete falava deste DAG. Às vezes o painel sai vazio, às vezes sai com o número da rodada anterior. O SQL está certo. Conserte as dependências.', 'The note was about this DAG. Sometimes the dashboard comes out empty, sometimes with the number from the previous run. The SQL is right. Fix the dependencies.'),
      esquema: BASE, arquivos: [{ nome: 'consumo.py', inicial: DAG1('    silver >> gold\n    silver >> painel'), solucao: DAG1('    silver >> gold >> painel') }],
      provas: [
        { nome: t('Uma rodada', 'One run'), roteiro: [D(1)], consulta: VE, falha: t('Rodei com a fila em duas ordens diferentes. Numa delas o painel leu o Gold antes de ele existir. Quem o painel precisa esperar?', 'I ran it with the queue in two different orders. In one of them the dashboard read Gold before it existed. Who must the dashboard wait for?') },
        { nome: t('Correção e nova rodada', 'Correction and a new run'), roteiro: [D(1), "UPDATE bronze SET litros = 500 WHERE data = '2026-03-01' AND id_casa = 'C1'", D(1)], consulta: VE, falha: t('Depois da correção o painel ficou com o número antigo, porque leu o Gold da rodada anterior.', 'After the correction the dashboard kept the old number, because it read the previous run\'s Gold.') },
      ],
      fb: t('Uma seta resolvia o que "rodar de novo" escondia. Sempre que uma tarefa lê uma tabela, procure a seta que vem de quem a escreve.', 'One arrow fixed what "run it again" was hiding. Whenever a task reads a table, look for the arrow coming from whoever writes it.'),
      dicas: [t('Qual tabela cada tarefa lê? Qual tarefa escreve essa tabela?', 'Which table does each task read? Which task writes that table?'), t('painel lê gold. Falta uma seta entre os dois.', 'painel reads gold. An arrow between the two is missing.')] },
    { tipo: 'sql', modo: 'dag', quem: 'brook', pergunta: t('Este DAG tem três doenças: só sabe fazer hoje, soma em dobro (ou quebra) se repetir e desiste no primeiro soluço da rede. Cure as três. A equipe quer aguentar duas falhas seguidas.', 'This DAG has three illnesses: it only knows today, it doubles (or breaks) when repeated and it gives up at the first network hiccup. Cure all three. The team wants it to survive two failures in a row.'),
      esquema: BASE, arquivos: [{ nome: 'consumo.py', inicial: DAG2_INI, solucao: DAG2_SOL }],
      provas: [
        { nome: t('O dia 1º, rodado hoje', 'The 1st, run today'), roteiro: [D(1)], consulta: VE, falha: t('A rodada é a do dia 1º de março, e o SQL perguntou a data ao relógio. Troque date(\'now\') pela data da rodada.', 'The run is for 1 March, and the SQL asked the clock for the date. Replace date(\'now\') with the run date.') },
        { nome: t('Dois dias, um repetido', 'Two days, one repeated'), roteiro: [D(1), D(2), D(1)], consulta: VE, falha: t('Rodei o dia 1, o 2 e o 1 de novo. Os dois dias precisam estar no Silver e no Gold, sem repetição. O DELETE sem WHERE apaga o vizinho.', 'I ran day 1, 2 and 1 again. Both days must be in Silver and Gold, with no repeats. A DELETE with no WHERE wipes the neighbour.') },
        { nome: t('A rede falhou duas vezes', 'The network failed twice'), roteiro: [D(3, { falha: { silver: 2, gold: 1 } })], consulta: VE, falha: t('silver falhou duas vezes por causa da rede e o DAG desistiu. Dê retries às tarefas; em default_args vale para todas.', 'silver failed twice because of the network and the DAG gave up. Give the tasks retries; in default_args it applies to all.') },
      ],
      fb: t('Data da rodada, partição trocada inteira e tentativas novas. As tentativas só são seguras porque a tarefa ficou idempotente: uma coisa pede a outra.', 'Run date, whole-partition replacement and retries. Retries are only safe because the task became idempotent: one calls for the other.'),
      dicas: [t('Procure no SQL quem pergunta a data ao relógio e quem grava sem limpar o próprio dia.', 'Look in the SQL for who asks the clock for the date and who writes without clearing its own day.'), t('\'{{ ds }}\' no DELETE e no SELECT das duas tarefas; default_args={"retries": 2} no DAG.', '\'{{ ds }}\' in the DELETE and SELECT of both tasks; default_args={"retries": 2} in the DAG.')] },
    { tipo: 'escolha', quem: 'brook', pergunta: t('A última tarefa do DAG é "limpar", com trigger_rule="all_done", para apagar os rascunhos mesmo se algo falhar. Ontem o gold falhou e ninguém foi avisado. Por quê?', 'The last task in the DAG is "limpar" (clean up), with trigger_rule="all_done", so drafts are deleted even if something fails. Yesterday gold failed and nobody was told. Why?'),
      codigo: `silver >> gold >> limpar   # limpar usa trigger_rule="all_done"`,
      opcoes: [
        { texto: t('A limpeza rodou antes do gold terminar, apagou os rascunhos e escondeu a mensagem de erro', 'The clean-up ran before gold finished, deleted the drafts and hid the error message'), ok: false, fb: t('all_done espera o gold terminar, bem ou mal. A ordem foi respeitada; o problema está em como a rodada é julgada.', 'all_done waits for gold to finish, well or badly. The order was respected; the problem is how the run is judged.') },
        { texto: t('Com all_done, o Airflow marca como sucesso as tarefas anteriores que tenham falhado, e não sobra nada a avisar', 'With all_done, Airflow marks as successful even the earlier tasks that failed on the way, so nothing is left to report'), ok: false, fb: t('O gold continua marcado como falho. O que fica verde é a rodada inteira.', 'gold stays marked as failed. What turns green is the run as a whole.') },
        { texto: t('O estado da rodada vem das tarefas da ponta: a limpeza terminou bem, e a rodada inteira ficou verde', 'The state of the run comes from the tasks at the tip: the clean-up ended well, and the whole run turned green'), ok: true, fb: t('Isso. O Airflow olha as folhas do grafo. A saída comum é ligar também o gold a uma tarefa final que exige all_success, ou pôr o aviso de falha em cada tarefa.', 'Right. Airflow looks at the leaves of the graph. The usual fix is to connect gold to another final task that requires all_success too, or to set the failure alert on each task.') }],
      dicas: [t('Quem decide se a rodada foi bem?', 'Who decides whether the run went well?'), t('Olhe a ponta do grafo: que tarefa está lá e como ela terminou?', 'Look at the tip of the graph: which task is there and how did it end?'), t('O estado vem das folhas, e a limpeza terminou bem.', 'The state comes from the leaves, and the clean-up ended well.')] },
    { tipo: 'sql', modo: 'dag', transf: true, quem: 'reed', pergunta: t('Escreva o DAG inteiro, que roda todo dia às 6h: silver, uma conferência, gold e painel. Se o dia não tiver linha ou tiver litros negativo, o Gold e o painel não mudam. Uma falha de rede por tarefa é tolerada. Ele será ligado no dia 4 e precisa fazer desde 1º de março.', 'Write the whole DAG, running every day at 6 am: silver, a check, gold and painel. If the day has no rows or has negative litros, Gold and the dashboard do not change. One network failure per task is tolerated. It will be switched on on day 4 and must cover everything since 1 March.'),
      esquema: BASE, arquivos: [{ nome: 'consumo_diario.py', inicial: t(`${IMPORTS}
# bronze(data, id_casa, litros) já existe. Grave silver, gold(data, litros) e painel(data, litros).
# SQLCheckOperator falha se a primeira linha do SELECT tiver algum 0 ou NULL.
`, `${IMPORTS}
# bronze(data, id_casa, litros) already exists. Write silver, gold(data, litros) and painel(data, litros).
# SQLCheckOperator fails if the first row of the SELECT has any 0 or NULL.
`), solucao: DAG3_SOL }],
      provas: [
        { nome: t('Ligado no dia 4', 'Switched on on day 4'), roteiro: [roda({ liga: '2026-03-04' })], consulta: VE, falha: t('Liguei o DAG no dia 4 e esperava os dias 1 a 4 em silver, gold e painel. Se faltam dias: no Airflow 3 o catchup vem desligado: sem catchup=True, só a rodada de hoje é criada. Confira também o start_date.', 'I switched the DAG on on day 4 and expected days 1 to 4 in silver, gold and painel. If days are missing: in Airflow 3 catchup is off by default: without catchup=True only today\'s run is created. Check start_date too.') },
        { nome: t('Dia sem leitura', 'Day with no readings'), roteiro: [D(4), "DELETE FROM bronze WHERE data = '2026-03-04'", D(4)], consulta: 'SELECT * FROM gold UNION ALL SELECT * FROM painel', falha: t('O Bronze do dia 4 sumiu e a rodada repetiu. A conferência tinha que barrar, e o Gold e o painel ficar com o último número bom.', 'Day 4\'s Bronze vanished and the run repeated. The check should have stopped it, leaving Gold and the dashboard with the last good number.') },
        { nome: t('Litros negativo', 'Negative litros'), roteiro: [D(1), "INSERT INTO bronze VALUES ('2026-03-01','C3',-50)", D(1), D(2)], consulta: 'SELECT * FROM gold UNION ALL SELECT * FROM painel', falha: t('Entrou -50 litros no dia 1. O Gold do dia 1 não pode mudar, e o dia 2 segue normal.', '-50 litres came in on day 1. Day 1\'s Gold must not change, and day 2 goes on as usual.') },
        { nome: t('Um soluço em cada tarefa', 'One hiccup in each task'), roteiro: [D(1, { falha: { '*': 1 } }), D(2, { falha: { '*': 1 } }), D(1)], consulta: VE, falha: t('Nos dias 1 e 2 cada tarefa falhou uma vez por causa da rede, e depois repeti o dia 1. Com retries=1 ou mais, todas terminam, e a repetição não pode somar em dobro.', 'On days 1 and 2 each task failed once because of the network, and then I repeated day 1. With retries=1 or more they all finish, and the repeat must not double anything.') },
      ],
      fb: t('Você escreveu um DAG com data, repetição segura, tentativas, porta de qualidade e história completa. Num projeto real, o SQL costuma morar em arquivos .sql ao lado, e o DAG só aponta para eles.', 'You wrote a DAG with dates, safe repeats, retries, a quality gate and full history. In a real project the SQL usually lives in .sql files next to it, and the DAG just points at them.'),
      dicas: [t('Aproveite a forma do exercício anterior e acrescente uma SQLCheckOperator entre silver e gold.', 'Reuse the shape of the previous exercise and add a SQLCheckOperator between silver and gold.'), t('A conferência pode ser SELECT COUNT(*) > 0, COALESCE(MIN(litros), -1) >= 0 FROM silver WHERE data = \'{{ ds }}\'. No DAG: catchup=True e retries.', 'The check can be SELECT COUNT(*) > 0, COALESCE(MIN(litros), -1) >= 0 FROM silver WHERE data = \'{{ ds }}\'. On the DAG: catchup=True and retries.')] },
  ],
};
