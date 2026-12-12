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
  }
};
