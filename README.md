# Beaver.flow

**Build the flow.** Aprenda engenharia de dados construindo canais, reservatórios e estações com o castor Beaver.
Jogo educacional gratuito e open source da [Code Fauna](https://yucavalcante.com/code-fauna/), em português e inglês.

Página: **https://yucavalcante.com/beaver-flow/** (por enquanto, a ementa do curso; o jogo está em construção)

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
index.html            página da ementa (CSP sem scripts nem estilos inline)
css/beaver.css        identidade visual (floresta, musgo, água, madeira, creme) e animações
js/ementa.js          a ementa: atos, mundos, ciclo da missão, equipe e missões de referência (PT e EN)
js/textos.js          textos da interface em PT e EN
js/cena.js            o diorama do rio, o castor Beaver e os ícones, em SVG gerado por código
js/pagina.js          idioma, montagem da ementa, rio que enche ao rolar e controle de animações
fontes/               Fredoka e Atkinson Hyperlegible (SIL OFL), servidas pelo próprio site
img/                  ícone, ícone para celular e imagem de compartilhamento
ferramentas/          verificar.py confere a ementa e os textos; gerar_imagens.js refaz as imagens
testes/e2e.js         abre a página no Chromium e confere ementa, idiomas, teclado e animações
```

## Rodar localmente

```
python3 -m http.server 8000                 # abra http://localhost:8000/
python3 ferramentas/verificar.py            # ementa com 10 mundos e textos completos em PT e EN
node testes/e2e.js http://localhost:8000/   # precisa do Playwright
```

## Acessibilidade

Navegação por teclado, foco visível, textos alternativos, contraste pensado para modo claro e escuro, e um botão para pausar todas as animações (também respeita "reduzir movimento" do sistema). Essas são metas a testar com pessoas, não uma declaração de conformidade.

## Licenças

- Código: [AGPL-3.0](LICENSE).
- Conteúdo, textos e arte: [CC BY-NC-SA 4.0](LICENSE-CONTEUDO).
- Nomes e logos: [política de marca da Code Fauna](https://github.com/YUCAVALCANTE/code-fauna/blob/main/MARCA.md).
- Fontes: SIL Open Font License (`fontes/LICENSE-*.txt`).

---

*Different worlds. Different languages. One journey.*
