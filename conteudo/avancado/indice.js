// Nível avançado: o índice das 14 missões (o que a Grande Represa mostra sem baixar as missões inteiras).
// Cada missão mora em <id>.js e só é carregada quando alguém a abre. testes/avancado.test.mjs confere se o índice bate.
import { t } from './_base.js';

// "mundo" é o mundo do curso que abre a missão. Quem já concluiu o curso encontra tudo aberto.
export const AVANCADAS = [
  { id: 'so-o-que-mudou', mundo: 2, estacao: 'comportas', passos: 8,
    titulo: t('Só o que mudou', 'Only what changed'),
    resumo: t('Carga incremental com marca-d\'água: ler pouco, não repetir e não perder o que chega atrasado.', 'Incremental loads with a watermark: read little, never repeat and never lose what arrives late.') },
  { id: 'uma-linha-e-o-que', mundo: 3, estacao: 'oficina', passos: 6,
    titulo: t('Uma linha é o quê?', 'What is one row?'),
    resumo: t('Grão, fato e dimensão: modelar para a soma nunca dobrar sozinha.', 'Grain, facts and dimensions: modelling so a sum never doubles by itself.') },
  { id: 'sem-duplicar', mundo: 4, estacao: 'comportas', passos: 7,
    titulo: t('Atualizar sem duplicar', 'Update without duplicating'),
    resumo: t('Deduplicação com janela, upsert que aguenta repetição e o diário de mudanças (CDC).', 'Deduplication with window functions, an upsert that survives repeats and the change log (CDC).') },
  { id: 'a-casa-mudou', mundo: 4, estacao: 'oficina', passos: 8,
    titulo: t('A casa mudou de bairro', 'The house moved'),
    resumo: t('Histórico de dimensão tipo 2: fechar a versão antiga, abrir a nova e responder pelo que valia na época.', 'Type 2 dimension history: close the old version, open the new one and answer with what was true at the time.') },
  { id: 'testes-que-pegam', mundo: 5, estacao: 'oficina', passos: 7,
    titulo: t('Testes que pegam', 'Tests that catch'),
    resumo: t('Testes de dados que acusam o defeito, calam quando está tudo bem e avisam se o volume estranhar.', 'Data tests that flag the defect, stay quiet when all is well and warn when the volume looks odd.') },
  { id: 'fonte-mudou', mundo: 5, estacao: 'comportas', passos: 7,
    titulo: t('A fonte mudou sem avisar', 'The source changed unannounced'),
    resumo: t('Contrato de dados, versões de JSON, quarentena com motivo e reprocesso do que ficou parado.', 'Data contracts, JSON versions, quarantine with reasons and reprocessing what was held back.') },
  { id: 'refazer-tres-dias', mundo: 6, estacao: 'torre', passos: 7,
    titulo: t('Refazer três dias', 'Redo three days'),
    resumo: t('Rodada parametrizada pela data, troca de partição inteira e backfill sem estragar o que já estava certo.', 'Runs parameterised by date, whole-partition replacement and backfill without breaking what was right.') },
  { id: 'dag-em-codigo', mundo: 6, estacao: 'torre', passos: 7,
    titulo: t('O mapa vira código', 'The map becomes code'),
    resumo: t('Ler, consertar e escrever um DAG do Airflow em Python, com data, tentativas e uma porta de qualidade.', 'Read, fix and write an Airflow DAG in Python, with dates, retries and a quality gate.') },
  { id: 'janela-fecha', mundo: 7, estacao: 'corredeiras', passos: 7,
    titulo: t('Quando a janela fecha', 'When the window closes'),
    resumo: t('Tempo do evento, janelas fixas, deslizantes e de sessão, e a marca-d\'água que decide quem chegou tarde.', 'Event time, tumbling, hopping and session windows, and the watermark that decides who was late.') },
  { id: 'offsets-e-queda', mundo: 7, estacao: 'corredeiras', passos: 7,
    titulo: t('A queda no meio da leitura', 'The crash halfway through'),
    resumo: t('Partições, offsets e o que é preciso para o efeito acontecer uma vez só, mesmo com queda e reenvio.', 'Partitions, offsets and what it takes for the effect to happen exactly once, even with crashes and resends.') },
  { id: 'chave-pesada', mundo: 8, estacao: 'cais', passos: 7,
    titulo: t('A chave que pesa demais', 'The key that weighs too much'),
    resumo: t('Shuffle, desequilíbrio entre partições, agregação em duas fases e junção com sal.', 'Shuffle, partition skew, two-phase aggregation and salted joins.') },
  { id: 'modelos-dbt', mundo: 9, estacao: 'oficina', passos: 8,
    titulo: t('Modelos que se conhecem', 'Models that know each other'),
    resumo: t('ref, source, camada de staging e modelos incrementais no estilo do dbt, rodando de verdade.', 'ref, source, a staging layer and incremental models in dbt style, really running.') },
  { id: 'custo-da-consulta', mundo: 10, estacao: 'cais', passos: 8,
    titulo: t('Quanto custa esta pergunta', 'What does this question cost'),
    resumo: t('Formato colunar, poda de partições, arquivos pequenos e a conta no fim do mês.', 'Columnar formats, partition pruning, small files and the bill at the end of the month.') },
  { id: 'noite-da-cheia', mundo: 11, estacao: 'represa', passos: 5, projeto: true,
    titulo: t('Projeto: a noite da cheia', 'Project: the night of the flood'),
    resumo: t('Um pipeline inteiro, em quatro arquivos, conferido com lotes repetidos, atrasados, com defeito e com queda.', 'A whole pipeline, in four files, checked with repeated, late, defective batches and crashes.') },
];
export const IDS_AVANCADAS = AVANCADAS.map(m => m.id);

// As seis estações, da esquerda para a direita na barragem. "x" é a posição da placa no panorama (em % da largura).
export const ESTACOES = [
  { id: 'comportas', arte: 'estacao-comportas', x: 12, nome: t('Casa das Comportas', 'Sluice House'), tema: t('A água que entra: carga incremental, upsert, diário de mudanças e contrato com a fonte.', 'The water coming in: incremental loads, upserts, change logs and contracts with the source.') },
  { id: 'oficina', arte: 'estacao-oficina', x: 32, nome: t('Oficina de Modelos', 'Model Workshop'), tema: t('A forma dos dados: fato e dimensão, histórico, testes e modelos que sabem de quem dependem.', 'The shape of data: facts and dimensions, history, tests and models that know what they depend on.') },
  { id: 'torre', arte: 'estacao-torre', x: 48, nome: t('Torre do Sino', 'Bell Tower'), tema: t('A hora de cada coisa: refazer o passado sem estragar o presente e escrever o DAG.', 'The time for everything: redoing the past without breaking the present, and writing the DAG.') },
  { id: 'corredeiras', arte: 'estacao-corredeiras', x: 67, nome: t('Corredeiras', 'Rapids'), tema: t('A água que não para: janelas, atrasados, offsets e quedas no meio da leitura.', 'The water that never stops: windows, late events, offsets and crashes halfway through.') },
  { id: 'cais', arte: 'estacao-cais', x: 85, nome: t('Cais das Barcaças', 'Barge Dock'), tema: t('O peso e o preço: shuffle, chave pesada, formato colunar e a conta do mês.', 'Weight and price: shuffle, heavy keys, columnar formats and the monthly bill.') },
  { id: 'represa', arte: 'ilha-11', x: 93, nome: t('A noite da cheia', 'The night of the flood'), tema: t('O projeto: um pipeline inteiro, seu, posto à prova com tudo o que dá errado.', 'The project: a whole pipeline, yours, put to the test with everything that goes wrong.') },
];
