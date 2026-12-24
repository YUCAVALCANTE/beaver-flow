// Atalhos para escrever as missões do nível avançado. Cada missão é um módulo desta pasta; a lista está em indice.js.
export const t = (pt, en) => ({ pt, en });
// { roda: true } no roteiro de uma prova executa o que a pessoa escreveu (opções em js/jogo/oficina.js)
export const roda = (opcoes = {}) => ({ roda: true, ...opcoes });
export const tab = (colunas, linhas, legenda) => ({ tabela: { colunas, linhas }, legenda });
export const cod = (codigo, legenda) => ({ codigo, legenda });
