# Beaver.flow

**Build the flow.** Aprenda engenharia de dados construindo canais, reservatórios e estações com o castor Beaver.
Jogo educacional gratuito e open source da [Code Fauna](https://yucavalcante.com/code-fauna/), em português e inglês.

Jogo: **https://yucavalcante.com/beaver-flow/** · Ementa: [/ementa/](https://yucavalcante.com/beaver-flow/ementa/) · Aulas: [/aulas/](https://yucavalcante.com/beaver-flow/aulas/)

Versão 1.1: **21 missões + 14 avançadas**. O curso são os 10 mundos do GDD (20 missões) e o projeto final, com laboratórios onde a pessoa monta o canal peça por peça, prevê o resultado e solta a água. O curso não pede programação nem SQL: cada termo é explicado do zero. Rio abaixo fica o nível avançado, a Grande Represa, onde a pessoa escreve código.

## A ideia

Uma comunidade ribeirinha precisa de canais, reservatórios e estações de tratamento para receber informações confiáveis. Beaver guia o jogador na construção de fluxos que continuam funcionando quando chegam novos lotes ou uma estação falha. A lição central: um pipeline que termina sem erro não é necessariamente um pipeline correto.

| Metáfora | Conceito |
| --- | --- |
| Água | dados |
| Canais | pipelines |
| Reservatórios | armazenamento |
| Estações | transformação e controle |

## Ementa: 10 mundos em 4 atos

| Ato | Mundos |
| --- | --- |
| I · Nascente | 01 Source (origens, formatos e ingestão), 02 Flow (ETL e ELT) |
| II · Tratamento | 03 Reservoir (warehouse, lake e lakehouse), 04 Layers (Bronze, Silver e Gold), 05 Quality (contratos, nulos e duplicidades) |
| III · Expansão | 06 Schedule (dependências e orquestração), 07 Rapids (batch e streaming), 08 Scale (particionamento e processamento distribuído) |
| IV · Resiliência | 09 Trace (lineage e observabilidade), 10 Cloud (capacidade, custo e governança) |

Cada missão segue o ciclo: receber uma necessidade de informação, inspecionar origem e contrato, montar o fluxo, simular execução e falhas, validar a saída e rastrear a origem. A referência oficial é o [GDD do Beaver.flow](https://github.com/YUCAVALCANTE/code-fauna/blob/main/docs/gdd/beaver-flow.md) no hub da Code Fauna.

## Nível avançado: a Grande Represa

14 missões e 69 exercícios, 40 deles de código, em seis estações. O SQL roda no navegador (SQLite, com sql.js em um Web Worker) e é conferido pelo que deixa nas tabelas quando a carga se repete, o dado atrasa, a linha vem com defeito ou a rodada cai no meio. O texto escrito nunca é comparado com um gabarito.

| Estação | Missões | Abre com |
| --- | --- | --- |
| Casa das Comportas | Só o que mudou (carga incremental), Atualizar sem duplicar (upsert e CDC), A fonte mudou sem avisar (contrato e quarentena) | mundos 02, 04 e 05 |
| Oficina de Modelos | Uma linha é o quê? (grão e fatos), A casa mudou de bairro (SCD tipo 2), Testes que pegam (qualidade), Modelos que se conhecem (dbt) | mundos 03, 04, 05 e 09 |
| Torre do Sino | Refazer três dias (backfill), O mapa vira código (Airflow) | mundo 06 |
| Corredeiras | Quando a janela fecha (janelas, sessões e watermark), A queda no meio da leitura (offsets e exactly-once) | mundo 07 |
| Cais das Barcaças | A chave que pesa demais (shuffle, broadcast e salting), Quanto custa esta pergunta (Parquet, poda e compactação) | mundos 08 e 10 |
| A noite da cheia | Projeto: um pipeline em quatro arquivos, conferido por 12 provas | projeto final |

O avançado tem progresso próprio (`avancado`) e não muda a ordem, as travas nem o certificado do curso. A ordem é livre, e quem já concluiu o curso encontra tudo aberto. SQL básico se aprende no [Mole.sql](https://yucavalcante.com/mole-sql/).

O que é simulado: o dbt e o Airflow daqui são versões pequenas, escritas para o jogo, que entendem o subconjunto ensinado (`ref`, `source`, `config`, `is_incremental`, `this`; `DAG`, operadores de SQL, `>>`, `{{ ds }}`, `catchup`, `retries`). O streaming, os offsets e a poda de arquivos são reproduzidos em SQL sobre tabelas.

## Estrutura

```
index.html                  o jogo (rotas #/, #/mapa, #/missao/<id>, #/revisao, #/diagnostico, #/certificado,
                            #/represa, #/avancada/<id>)
ementa/                     a ementa do curso
aulas/                      uma página por missão, geradas (não edite à mão)
conteudo/mundos.json        ilhas (mundos), atos e ordem das missões; mundo 11 = projeto final
conteudo/missoes/*.json     as 21 missões: falas, ideias e passos (escolha, ordenar, classificar, marcar,
                            previsão, cenário, fluxo, dag, jusante, partição, linhagem), com 3 dicas por passo
conteudo/avancado/*.js       as 14 missões avançadas (enunciado, tabelas, provas e solução) e o índice
conteudo/diagnostico.json   perguntas do "Já sei um pouco"
js/jogo/                    o jogo: dados.js (simulador das peças), lab.js (laboratórios), missao.js, quiz.js,
                            jornada.js (XP, níveis, travas), ilhas.js e mascote.js (arte), conta.js (Supabase);
                            avançado: represa.js (telas), editor.js, oficina.js (provas), banco.js (SQLite no Web Worker),
                            modelos.js (dbt em miniatura), orquestra.js (DAG), glossario.js (nomes em inglês)
js/vendor/sqljs/            sql.js (MIT), o SQLite compilado para WebAssembly
css/jogo.css                cenário do jogo (madeira, pedras, rio)
supabase/esquema.sql        tabela progresso_flow e linha do certificado (rodar no Supabase)
ferramentas/gerar_paginas.mjs  gera aulas/, o bloco de SEO da raiz, sitemap.xml e robots.txt
testes/                     conteudo.test.mjs (gabaritos rodam no simulador), avancado.test.mjs (soluções passam e erros
                            típicos são barrados), jogo.cjs (joga o curso), avancado.cjs (joga o avançado),
                            acessibilidade.mjs (axe em todas as telas), e2e.js (ementa)
```

## Rodar localmente

```
python3 -m http.server 8000                       # abra http://localhost:8000/
node testes/conteudo.test.mjs                     # conteúdo das missões
node testes/avancado.test.mjs                     # nível avançado: roda cada solução e cada erro típico
node ferramentas/gerar_paginas.mjs                # depois de mudar uma missão (o CI usa --verificar)
node testes/jogo.cjs http://localhost:8000/       # joga as 21 missões (precisa do Playwright)
node testes/avancado.cjs http://localhost:8000/   # joga as 14 avançadas
node testes/acessibilidade.mjs http://localhost:8000/
```

## Acessibilidade

Navegação por teclado em todos os laboratórios (sem arrastar), foco visível, textos alternativos, contraste para modo claro e escuro, sons desligáveis e animações que respeitam "reduzir movimento". Detalhes em [ACESSIBILIDADE.md](ACESSIBILIDADE.md). Essas são metas a testar com pessoas, não uma declaração de conformidade.

## Licenças

- Código: [AGPL-3.0](LICENSE).
- Conteúdo, textos e arte: [CC BY-NC-SA 4.0](LICENSE-CONTEUDO).
- Nomes e logos: [política de marca da Code Fauna](https://github.com/YUCAVALCANTE/code-fauna/blob/main/MARCA.md).
- SQL no navegador: [sql.js](https://github.com/sql-js/sql.js), licença MIT (`js/vendor/sqljs/LICENSE-sql.js.txt`).
- Fontes: SIL Open Font License (`fontes/LICENSE-*.txt`).

---

*Different worlds. Different languages. One journey.*
