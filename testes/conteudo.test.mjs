// Confere o conteúdo das missões com o simulador: todo gabarito roda, toda previsão bate,
// todo DAG tem ordem possível e todo texto existe em português e inglês.
import { readFileSync, readdirSync } from 'node:fs';
import assert from 'node:assert/strict';
import { executar, comparar, ordemValida, aJusante, desequilibrio } from '../js/jogo/dados.js';

const raiz = new URL('../conteudo/', import.meta.url);
const mundos = JSON.parse(readFileSync(new URL('mundos.json', raiz)));
const ids = mundos.mundos.flatMap(m => m.missoes);
const arquivos = readdirSync(new URL('missoes/', raiz)).filter(f => f.endsWith('.json')).map(f => f.replace('.json', ''));
assert.deepEqual([...ids].sort(), [...arquivos].sort(), 'mundos.json e conteudo/missoes/ precisam ter as mesmas missões');

let passos = 0;
const textos = (o, onde) => {
  if (Array.isArray(o)) return o.forEach((x, i) => textos(x, `${onde}[${i}]`));
  if (o && typeof o === 'object') {
    if ('pt' in o || 'en' in o) { assert.ok(o.pt && o.en, `texto sem tradução em ${onde}`); return; }
    for (const [k, v] of Object.entries(o)) textos(v, `${onde}.${k}`);
  }
};
const ordem = t => { // ordem topológica simples
  const feito = [], resta = [...t];
  while (resta.length) { const i = resta.findIndex(x => x.deps.every(d => feito.includes(d))); assert.ok(i >= 0, 'DAG com ciclo'); feito.push(resta.splice(i, 1)[0].id); }
  return feito;
};
for (const id of ids) {
  const m = JSON.parse(readFileSync(new URL(`missoes/${id}.json`, raiz)));
  textos(m, id);
  assert.ok(m.passos.some(p => p.transf), `${id}: falta exercício de transferência`);
  m.passos.forEach((p, i) => {
    passos++;
    const onde = `${id} passo ${i + 1} (${p.tipo})`;
    if (['escolha', 'cenario'].includes(p.tipo)) assert.equal(p.opcoes.filter(o => o.ok).length, 1, `${onde}: precisa de exatamente 1 opção certa`);
    if (p.dicas) assert.equal(p.dicas.length, 3, `${onde}: 3 dicas`);
    if (p.tipo === 'fluxo') {
      const r = executar(p.fontes, p.inicio, p.gabarito.map(k => p.pecas[k]));
      assert.ok(r.linhas.length > 0, `${onde}: gabarito sem saída`);
      if (p.prever) {
        const alvo = /c[oó]pias|copies/i.test(p.prever.pergunta.pt) ? r.copias.length : /rejeitad/i.test(p.prever.pergunta.pt) ? r.rejeitados.length : r.linhas.length;
        assert.equal(p.prever.campo, alvo, `${onde}: previsão ${p.prever.campo} != ${alvo}`);
      }
      // nenhuma peça sozinha (quando o gabarito tem várias) dá o mesmo resultado
      if (p.gabarito.length > 1) p.pecas.forEach((pc, k) => {
        const s = executar(p.fontes, p.inicio, [pc]);
        assert.ok(!comparar(s.linhas, r.linhas).ok, `${onde}: a peça ${k} sozinha já resolve`);
      });
    }
    if (p.tipo === 'fluxo') {
      // o nome lido na peça diz o que ela faz: nunca duas peças com o mesmo texto na bancada
      for (const l of ['pt', 'en']) { const n = p.pecas.map(pc => (pc.rotulo || pc.nome)[l]); assert.ok(n.every(Boolean), `${onde}: peça sem nome em ${l}`); assert.equal(new Set(n).size, n.length, `${onde}: peças com o mesmo nome em ${l}`); }
      assert.ok(!p.gabarito.some(k => p.pecas[k].proibida), `${onde}: o gabarito usa uma peça proibida`);
    }
    if (p.tipo === 'dag') assert.ok(ordemValida(ordem(p.tarefas), p.tarefas).ok, `${onde}: DAG sem ordem`);
    if (p.tipo === 'jusante') assert.ok(aJusante(p.falhou, p.tarefas).length >= 2, `${onde}`);
    if (p.tipo === 'linhagem') assert.ok(p.nos.some(n => n.id === p.culpado), `${onde}: culpado inexistente`);
    if (p.tipo === 'particao') {
      const ok = p.opcoes.findIndex(o => o.ok);
      assert.equal(p.opcoes.filter(o => o.ok).length, 1, onde);
      // a certa é a mais equilibrada entre as que dividem de verdade (mais de 1 por estação)
      p.opcoes.forEach((o, k) => { if (k !== ok && Math.min(...o.cargas) > 1) assert.ok(desequilibrio(o.cargas) > desequilibrio(p.opcoes[ok].cargas), onde); });
    }
    if (p.tipo === 'marcar') assert.ok(p.certas.every(c => c < p.linhas.length), onde);
    if (p.tipo === 'classificar') assert.ok(p.itens.every(it => p.categorias.some(c => c.id === it.cat)), onde);
  });
}
console.log(`conteúdo ok: ${ids.length} missões, ${passos} passos`);
