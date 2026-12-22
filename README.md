# Beaver.flow

**Build the flow.** Aprenda engenharia de dados construindo canais, reservatórios e estações com o castor Beaver.
Jogo educacional gratuito e open source da [Code Fauna](https://yucavalcante.com/code-fauna/), em português e inglês.

Jogo: **https://yucavalcante.com/beaver-flow/** · Ementa: [/ementa/](https://yucavalcante.com/beaver-flow/ementa/) · Aulas: [/aulas/](https://yucavalcante.com/beaver-flow/aulas/)

Versão 1.0: os 10 mundos do GDD (20 missões) e o projeto final, com laboratórios onde a pessoa monta o canal peça por peça, prevê o resultado e solta a água. Não precisa saber programar nem saber SQL: cada termo é explicado do zero.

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

## Estrutura

```
index.html                  o jogo (rotas #/, #/mapa, #/missao/<id>, #/revisao, #/diagnostico, #/certificado)
ementa/                     a ementa do curso
aulas/                      uma página por missão, geradas (não edite à mão)
conteudo/mundos.json        ilhas (mundos), atos e ordem das missões; mundo 11 = projeto final
conteudo/missoes/*.json     as 21 missões: falas, ideias e passos (escolha, ordenar, classificar, marcar,
                            previsão, cenário, fluxo, dag, jusante, partição, linhagem), com 3 dicas por passo
conteudo/diagnostico.json   perguntas do "Já sei um pouco"
js/jogo/                    o jogo: dados.js (simulador das peças), lab.js (laboratórios), missao.js, quiz.js,
                            jornada.js (XP, níveis, travas), ilhas.js e mascote.js (arte SVG), conta.js (Supabase)
css/jogo.css                cenário do jogo (madeira, pedras, rio)
supabase/esquema.sql        tabela progresso_flow e linha do certificado (rodar no Supabase)
ferramentas/gerar_paginas.mjs  gera aulas/, o bloco de SEO da raiz, sitemap.xml e robots.txt
testes/                     conteudo.test.mjs (gabaritos rodam no simulador), jogo.cjs (joga tudo),
                            acessibilidade.mjs (axe em todas as telas), e2e.js (ementa)
```

## Rodar localmente

```
python3 -m http.server 8000                       # abra http://localhost:8000/
node testes/conteudo.test.mjs                     # conteúdo das missões
node ferramentas/gerar_paginas.mjs                # depois de mudar uma missão (o CI usa --verificar)
node testes/jogo.cjs http://localhost:8000/       # joga as 21 missões (precisa do Playwright)
node testes/acessibilidade.mjs http://localhost:8000/
```

## Acessibilidade

Navegação por teclado em todos os laboratórios (sem arrastar), foco visível, textos alternativos, contraste para modo claro e escuro, sons desligáveis e animações que respeitam "reduzir movimento". Detalhes em [ACESSIBILIDADE.md](ACESSIBILIDADE.md). Essas são metas a testar com pessoas, não uma declaração de conformidade.

## Licenças

- Código: [AGPL-3.0](LICENSE).
- Conteúdo, textos e arte: [CC BY-NC-SA 4.0](LICENSE-CONTEUDO).
- Nomes e logos: [política de marca da Code Fauna](https://github.com/YUCAVALCANTE/code-fauna/blob/main/MARCA.md).
- Fontes: SIL Open Font License (`fontes/LICENSE-*.txt`).

---

*Different worlds. Different languages. One journey.*
