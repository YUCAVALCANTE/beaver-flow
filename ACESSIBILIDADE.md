# Acessibilidade do Beaver.flow

Este arquivo registra o que já foi conferido, o que foi corrigido e o que ainda falta. Ele **não é uma declaração de conformidade** com a WCAG: é o registro de uma auditoria automática e de conferências à mão, no mesmo padrão do Silk.web.

## Auditoria automática de 13/12/2026

**Como foi feita:** axe-core 4.14 no Chromium (Playwright), com as regras WCAG 2.0, 2.1 e 2.2 A/AA e as boas práticas do axe. Rodou em três tamanhos: computador (1280 × 900), celular emulado (iPhone 13) e tela estreita de 320 px. Além do axe, o teste confere a rolagem horizontal (reflow, WCAG 1.4.10) e os alvos de toque menores que 24 px (WCAG 2.5.8; links no meio do texto são exceção). O script está em `testes/acessibilidade.mjs` e roda no GitHub a cada envio e a cada pull request (job "acessibilidade"). O teste roda sem rede externa (sem Supabase e sem CDN), como quem joga sem conta.

**Telas auditadas:** a página do curso (ementa) em português e em inglês, nos temas claro e escuro, e a página 404. O jogo ainda não é jogável; quando for, as telas dele entram no teste.

### O que foi encontrado e corrigido

Antes das correções: 8 apontamentos somando as telas e os três tamanhos.

| Problema | Critério | Correção |
|---|---|---|
| Os sobretítulos "Ementa", "Como funciona" e "Equipe" (azul-água sobre o creme) tinham contraste de 3,9:1 | 1.4.3 | O azul-água forte do tema claro ficou mais escuro (#316A7D): 5,2:1 sobre o fundo e pelo menos 4,6:1 sobre os painéis. |
| O botão de idioma mostra "EN" mas se chamava "Mudar o idioma para inglês"; quem usa comando de voz e diz "EN" não o encontrava | 2.5.3 | O nome passa a começar pelo texto visível: "EN: mudar o idioma para inglês" (e "PT: switch language to Portuguese"). |
| Em 320 px, os botões do topo passavam 70 px da borda e a página rolava para o lado | 1.4.10 | Em telas estreitas, o topo quebra em duas linhas. |

**Resultado depois das correções:** 0 problemas em todas as telas, nos três tamanhos.

### Conferido à mão

- Teclado: há link "Pular para o conteúdo" e o foco aparece em todos os links e botões.
- Movimento: o botão "Pausar animações" para a cena, que também respeita "reduzir movimento" do sistema.

## O que ainda falta

1. Quando o jogo existir: auditar todas as telas dele (modelo de experiência do Coral.py e do Silk.web) e acrescentar ao teste.
2. Leitor de tela de verdade (NVDA, VoiceOver, TalkBack).
3. Celular real: o teste usa emulação.

## Como rodar

```
python -m http.server 8000
npm i --no-save playwright axe-core
node testes/acessibilidade.mjs http://localhost:8000/
```
