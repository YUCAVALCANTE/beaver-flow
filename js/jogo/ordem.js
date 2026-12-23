// Ordem em que as alternativas aparecem na tela.
// O conteúdo guarda as alternativas numa ordem fixa, e o progresso salvo usa essa posição; por isso
// só a exibição muda. A ordem é sorteada a cada visita e não muda enquanto a página está aberta
// (nem ao trocar de idioma), para a pergunta não "pular" quando a tela é redesenhada.
const SEMENTE = Math.floor(Math.random() * 2 ** 32);

function sorteador(semente) { // mulberry32
  let a = semente >>> 0;
  return () => {
    a = (a + 0x6D2B79F5) | 0;
    let x = Math.imul(a ^ (a >>> 15), 1 | a);
    x = (x + Math.imul(x ^ (x >>> 7), 61 | x)) ^ x;
    return ((x ^ (x >>> 14)) >>> 0) / 2 ** 32;
  };
}

// Devolve os índices originais na ordem de exibição: [2, 0, 1] mostra primeiro a alternativa 2.
export function ordemNaTela(opcoes, semente = SEMENTE) {
  let chave = semente >>> 0;
  for (const c of JSON.stringify(opcoes)) chave = Math.imul(chave ^ c.codePointAt(0), 16777619) >>> 0;
  const r = sorteador(chave);
  const ordem = opcoes.map((_, i) => i);
  for (let i = ordem.length - 1; i > 0; i--) {
    const j = Math.floor(r() * (i + 1));
    [ordem[i], ordem[j]] = [ordem[j], ordem[i]];
  }
  return ordem;
}
