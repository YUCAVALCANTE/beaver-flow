/* Ementa do Beaver.flow, fiel ao GDD v1.0 (docs/gdd/beaver-flow.md no hub da Code Fauna).
   Todo texto existe em português (pt) e inglês (en). O teste testes/e2e.js confere os 10 mundos. */
"use strict";

window.EMENTA = {
  atos: [
    {
      n: "01", id: "nascente", mundos: ["01", "02"],
      nome: { pt: "Nascente", en: "Headwaters" },
      texto: { pt: "Conectar fontes e conhecer seus formatos.", en: "Connect sources and get to know their formats." }
    },
    {
      n: "02", id: "tratamento", mundos: ["03", "04", "05"],
      nome: { pt: "Tratamento", en: "Treatment" },
      texto: { pt: "Organizar reservatórios, camadas e controles de qualidade.", en: "Organize reservoirs, layers and quality controls." }
    },
    {
      n: "03", id: "expansao", mundos: ["06", "07", "08"],
      nome: { pt: "Expansão", en: "Expansion" },
      texto: { pt: "Coordenar dependências e lidar com volumes e eventos.", en: "Coordinate dependencies and handle volumes and events." }
    },
    {
      n: "04", id: "resiliencia", mundos: ["09", "10"],
      nome: { pt: "Resiliência", en: "Resilience" },
      texto: { pt: "Rastrear falhas, recuperar fluxos e entregar indicadores confiáveis.", en: "Trace failures, recover flows and deliver reliable indicators." }
    }
  ],

  mundos: [
    {
      n: "01", nome: "Source", icone: "fonte",
      competencia: { pt: "Origens, formatos e ingestão", en: "Sources, formats and ingestion" },
      missao: { pt: "Conectar uma fonte de registros e outra de eventos, preservando identificação e data.", en: "Connect a source of records and another of events, keeping identifiers and dates intact." },
      evidencia: { pt: "Distinguir coleta de transformação e identificar campos obrigatórios.", en: "Tell collection apart from transformation and identify required fields." }
    },
    {
      n: "02", nome: "Flow", icone: "fluxo",
      competencia: { pt: "ETL e ELT", en: "ETL and ELT" },
      missao: { pt: "Organizar extração, carga e transformação em ordens distintas.", en: "Arrange extraction, loading and transformation in different orders." },
      evidencia: { pt: "Explicar em que local e momento cada transformação ocorre.", en: "Explain where and when each transformation happens." }
    },
    {
      n: "03", nome: "Reservoir", icone: "reservatorio",
      competencia: { pt: "Warehouse, lake e lakehouse", en: "Warehouse, lake and lakehouse" },
      missao: { pt: "Selecionar reservatórios para arquivos brutos e consultas analíticas.", en: "Choose reservoirs for raw files and analytical queries." },
      evidencia: { pt: "Justificar a escolha por formato, uso e necessidade de governança.", en: "Justify the choice by format, use and governance needs." }
    },
    {
      n: "04", nome: "Layers", icone: "camadas",
      competencia: { pt: "Bronze, Silver e Gold", en: "Bronze, Silver and Gold" },
      missao: { pt: "Construir camadas de origem preservada, dados tratados e agregações.", en: "Build layers for preserved source data, cleaned data and aggregations." },
      evidencia: { pt: "Rastrear um indicador até a origem e não sobrescrever dados brutos.", en: "Trace an indicator back to its source without overwriting raw data." }
    },
    {
      n: "05", nome: "Quality", icone: "qualidade",
      competencia: { pt: "Contratos, nulos e duplicidades", en: "Contracts, nulls and duplicates" },
      missao: { pt: "Inspecionar um lote com campos ausentes e entregas repetidas.", en: "Inspect a batch with missing fields and repeated deliveries." },
      evidencia: { pt: "Aplicar regras justificadas e reconciliar entradas, rejeições e saídas.", en: "Apply justified rules and reconcile inputs, rejections and outputs." }
    },
    {
      n: "06", nome: "Schedule", icone: "agenda",
      competencia: { pt: "Dependências e orquestração", en: "Dependencies and orchestration" },
      missao: { pt: "Montar um fluxo em que relatórios dependem de duas fontes prontas.", en: "Build a flow where reports depend on two sources being ready." },
      evidencia: { pt: "Executar na ordem correta e impedir saída incompleta após uma falha.", en: "Run in the right order and block incomplete output after a failure." }
    },
    {
      n: "07", nome: "Rapids", icone: "corredeira",
      competencia: { pt: "Batch e streaming", en: "Batch and streaming" },
      missao: { pt: "Comparar um lote diário com eventos que chegam com atraso.", en: "Compare a daily batch with events that arrive late." },
      evidencia: { pt: "Explicar atualização, latência e tratamento de eventos tardios.", en: "Explain freshness, latency and how late events are handled." }
    },
    {
      n: "08", nome: "Scale", icone: "escala",
      competencia: { pt: "Particionamento e processamento distribuído", en: "Partitioning and distributed processing" },
      missao: { pt: "Distribuir registros entre estações com volumes desiguais.", en: "Spread records across stations with uneven volumes." },
      evidencia: { pt: "Reconhecer desequilíbrio e justificar uma chave de partição.", en: "Spot imbalance and justify a partition key." }
    },
    {
      n: "09", nome: "Trace", icone: "rastro",
      competencia: { pt: "Lineage e observabilidade", en: "Lineage and observability" },
      missao: { pt: "Investigar a origem de um indicador que mudou inesperadamente.", en: "Investigate where an indicator that changed unexpectedly came from." },
      evidencia: { pt: "Localizar a etapa afetada por evidências e verificar o reprocessamento.", en: "Find the affected step from evidence and verify the reprocessing." }
    },
    {
      n: "10", nome: "Cloud", icone: "nuvem",
      competencia: { pt: "Capacidade, custo e governança", en: "Capacity, cost and governance" },
      missao: { pt: "Comparar cenários com diferentes frequências e volumes de execução.", en: "Compare scenarios with different run frequencies and volumes." },
      evidencia: { pt: "Justificar trade-offs de capacidade, custo e qualidade sem prometer economia real.", en: "Justify capacity, cost and quality trade-offs without promising real savings." }
    }
  ],

  ciclo: [
    { pt: "Receber uma necessidade de informação", en: "Receive an information need" },
    { pt: "Inspecionar origem e contrato", en: "Inspect the source and its contract" },
    { pt: "Montar o fluxo e suas dependências", en: "Build the flow and its dependencies" },
    { pt: "Simular execução e falhas", en: "Simulate runs and failures" },
    { pt: "Validar a saída e rastrear a origem", en: "Validate the output and trace its origin" }
  ],

  personagens: [
    {
      id: "beaver", nome: "Beaver",
      papel: { pt: "Construtor. Orienta decisões de fluxo e capacidade.", en: "Builder. Guides decisions about flow and capacity." }
    },
    {
      id: "brook", nome: "Brook",
      papel: { pt: "Cuida da qualidade. Compara amostras e contratos.", en: "Looks after quality. Compares samples and contracts." }
    },
    {
      id: "reed", nome: "Reed",
      papel: { pt: "Opera as estações. Traz incidentes, atrasos e dependências.", en: "Runs the stations. Brings incidents, delays and dependencies." }
    }
  ],

  missoes: [
    {
      nome: { pt: "A cheia de registros", en: "The record flood" },
      texto: {
        pt: "Um mesmo lote chega duas vezes à estação e os indicadores Gold sobem sem motivo. Você rastreia o lote, confere se a chave identifica cada evento, define a deduplicação, preserva o Bronze e reprocessa Silver e Gold até os totais voltarem ao esperado.",
        en: "The same batch reaches the station twice and the Gold indicators climb for no reason. You trace the batch, check that the key identifies each event, define deduplication, keep Bronze intact and reprocess Silver and Gold until the totals are right again."
      }
    },
    {
      nome: { pt: "A estação em atraso", en: "The late station" },
      texto: {
        pt: "Uma fonte diária ainda não chegou, mas o indicador já está agendado. Você identifica a dependência, impede a publicação incompleta, avisa a defasagem e reexecuta só as etapas afetadas quando a fonte chega.",
        en: "A daily source has not arrived yet, but the indicator is already scheduled. You find the dependency, block the incomplete release, flag the delay and rerun only the affected steps once the source shows up."
      }
    }
  ],

  projetoFinal: {
    pt: "Projetar um pipeline de ponta a ponta para os indicadores da comunidade: diagrama de dependências, regras de qualidade, trilha de linhagem, evidências de reprocessamento e justificativa de custo e latência. No fim, você simula uma falha e mostra a recuperação.",
    en: "Design an end-to-end pipeline for the community's indicators: dependency diagram, quality rules, lineage trail, reprocessing evidence and a justification of cost and latency. At the end, you simulate a failure and show the recovery."
  },

  /* Nível avançado, igual a conteudo/avancado/indice.js (testes/avancado.test.mjs compara). mundo = o que abre a missão; 11 é o projeto final. */
  avancado: [
    {
      arte: "estacao-comportas", nome: { pt: "Casa das Comportas", en: "Sluice House" },
      tema: { pt: "A água que entra: carga incremental, upsert, diário de mudanças e contrato com a fonte.", en: "The water coming in: incremental loads, upserts, change logs and contracts with the source." },
      missoes: [
        { mundo: 2, titulo: { pt: "Só o que mudou", en: "Only what changed" }, resumo: { pt: "Carga incremental com marca-d'água: ler pouco, não repetir e não perder o que chega atrasado.", en: "Incremental loads with a watermark: read little, never repeat and never lose what arrives late." } },
        { mundo: 4, titulo: { pt: "Atualizar sem duplicar", en: "Update without duplicating" }, resumo: { pt: "Deduplicação com janela, upsert que aguenta repetição e o diário de mudanças (CDC).", en: "Deduplication with window functions, an upsert that survives repeats and the change log (CDC)." } },
        { mundo: 5, titulo: { pt: "A fonte mudou sem avisar", en: "The source changed unannounced" }, resumo: { pt: "Contrato de dados, versões de JSON, quarentena com motivo e reprocesso do que ficou parado.", en: "Data contracts, JSON versions, quarantine with reasons and reprocessing what was held back." } }
      ]
    },
    {
      arte: "estacao-oficina", nome: { pt: "Oficina de Modelos", en: "Model Workshop" },
      tema: { pt: "A forma dos dados: fato e dimensão, histórico, testes e modelos que sabem de quem dependem.", en: "The shape of data: facts and dimensions, history, tests and models that know what they depend on." },
      missoes: [
        { mundo: 3, titulo: { pt: "Uma linha é o quê?", en: "What is one row?" }, resumo: { pt: "Grão, fato e dimensão: modelar para a soma nunca dobrar sozinha.", en: "Grain, facts and dimensions: modelling so a sum never doubles by itself." } },
        { mundo: 4, titulo: { pt: "A casa mudou de bairro", en: "The house moved" }, resumo: { pt: "Histórico de dimensão tipo 2: fechar a versão antiga, abrir a nova e responder pelo que valia na época.", en: "Type 2 dimension history: close the old version, open the new one and answer with what was true at the time." } },
        { mundo: 5, titulo: { pt: "Testes que pegam", en: "Tests that catch" }, resumo: { pt: "Testes de dados que acusam o defeito, calam quando está tudo bem e avisam se o volume estranhar.", en: "Data tests that flag the defect, stay quiet when all is well and warn when the volume looks odd." } },
        { mundo: 9, titulo: { pt: "Modelos que se conhecem", en: "Models that know each other" }, resumo: { pt: "ref, source, camada de staging e modelos incrementais no estilo do dbt, rodando de verdade.", en: "ref, source, a staging layer and incremental models in dbt style, really running." } }
      ]
    },
    {
      arte: "estacao-torre", nome: { pt: "Torre do Sino", en: "Bell Tower" },
      tema: { pt: "A hora de cada coisa: refazer o passado sem estragar o presente e escrever o DAG.", en: "The time for everything: redoing the past without breaking the present, and writing the DAG." },
      missoes: [
        { mundo: 6, titulo: { pt: "Refazer três dias", en: "Redo three days" }, resumo: { pt: "Rodada parametrizada pela data, troca de partição inteira e backfill sem estragar o que já estava certo.", en: "Runs parameterised by date, whole-partition replacement and backfill without breaking what was right." } },
        { mundo: 6, titulo: { pt: "O mapa vira código", en: "The map becomes code" }, resumo: { pt: "Ler, consertar e escrever um DAG do Airflow em Python, com data, tentativas e uma porta de qualidade.", en: "Read, fix and write an Airflow DAG in Python, with dates, retries and a quality gate." } }
      ]
    },
    {
      arte: "estacao-corredeiras", nome: { pt: "Corredeiras", en: "Rapids" },
      tema: { pt: "A água que não para: janelas, atrasados, offsets e quedas no meio da leitura.", en: "The water that never stops: windows, late events, offsets and crashes halfway through." },
      missoes: [
        { mundo: 7, titulo: { pt: "Quando a janela fecha", en: "When the window closes" }, resumo: { pt: "Tempo do evento, janelas fixas, deslizantes e de sessão, e a marca-d'água que decide quem chegou tarde.", en: "Event time, tumbling, hopping and session windows, and the watermark that decides who was late." } },
        { mundo: 7, titulo: { pt: "A queda no meio da leitura", en: "The crash halfway through" }, resumo: { pt: "Partições, offsets e o que é preciso para o efeito acontecer uma vez só, mesmo com queda e reenvio.", en: "Partitions, offsets and what it takes for the effect to happen exactly once, even with crashes and resends." } }
      ]
    },
    {
      arte: "estacao-cais", nome: { pt: "Cais das Barcaças", en: "Barge Dock" },
      tema: { pt: "O peso e o preço: shuffle, chave pesada, formato colunar e a conta do mês.", en: "Weight and price: shuffle, heavy keys, columnar formats and the monthly bill." },
      missoes: [
        { mundo: 8, titulo: { pt: "A chave que pesa demais", en: "The key that weighs too much" }, resumo: { pt: "Shuffle, desequilíbrio entre partições, agregação em duas fases e junção com sal.", en: "Shuffle, partition skew, two-phase aggregation and salted joins." } },
        { mundo: 10, titulo: { pt: "Quanto custa esta pergunta", en: "What does this question cost" }, resumo: { pt: "Formato colunar, poda de partições, arquivos pequenos e a conta no fim do mês.", en: "Columnar formats, partition pruning, small files and the bill at the end of the month." } }
      ]
    },
    {
      arte: "ilha-11", nome: { pt: "A noite da cheia", en: "The night of the flood" },
      tema: { pt: "O projeto: um pipeline inteiro, seu, posto à prova com tudo o que dá errado.", en: "The project: a whole pipeline, yours, put to the test with everything that goes wrong." },
      missoes: [
        { mundo: 11, titulo: { pt: "Projeto: a noite da cheia", en: "Project: the night of the flood" }, resumo: { pt: "Um pipeline inteiro, em quatro arquivos, conferido com lotes repetidos, atrasados, com defeito e com queda.", en: "A whole pipeline, in four files, checked with repeated, late, defective batches and crashes." } }
      ]
    }
  ]
};
