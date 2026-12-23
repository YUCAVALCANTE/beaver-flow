// Beaver.flow: joga todas as missões no Chromium, do início ao fim, como uma pessoa faria (cliques e teclado),
// e confere progresso, travas, revisão, "Já sei um pouco", certificado e ausência de erros.
// Uso: node testes/jogo.cjs [url] [pasta-de-capturas]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.argv[2] || 'http://localhost:8765/';
const CAPT = process.argv[3] || '';
const raiz = path.join(__dirname, '..', 'conteudo');
const mundos = JSON.parse(fs.readFileSync(path.join(raiz, 'mundos.json')));
const ordem = mundos.mundos.flatMap(m => m.missoes);
const M = id => JSON.parse(fs.readFileSync(path.join(raiz, 'missoes', `${id}.json`)));
let falhas = 0;
const confere = (c, msg) => { console.log(`${c ? 'ok   ' : 'FALHA'} ${msg}`); if (!c) falhas++; };

(async () => {
  const { aJusante, executar } = await import('../js/jogo/dados.js');
  const b = await chromium.launch();
  const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
  await ctx.route(u => !u.href.startsWith(BASE), r => r.abort());
  const p = await ctx.newPage();
  const erros = [];
  p.on('pageerror', e => erros.push(e.message));
  const capt = async nome => { if (CAPT) await p.screenshot({ path: path.join(CAPT, `${nome}.png`) }); };
  const botaoTexto = (sel, texto) => p.locator(sel).filter({ hasText: texto }).first();
  const principal = () => p.locator('.barra-acao .btn:not(.alt)').last();

  await p.goto(BASE); await p.waitForSelector('.placa-jornada');
  confere(await p.locator('.castor-falante .castor-vivo svg .castor').count() === 1, 'início mostra o castor vivo');
  confere(await p.locator('.voltar-cf').count() === 1, 'botão < Code Fauna no topo');
  await p.click('.castor-botao'); await p.waitForTimeout(300);
  confere((await p.locator('.castor-balao').innerText()).length > 10, 'tocar no castor faz ele falar');
  await p.goto(BASE + '#/mapa'); await p.waitForSelector('.ilha');
  confere(await p.locator('.ilha').count() === 11, 'mapa com 10 ilhas e o projeto final');
  confere(await p.locator('.pedra.travada').count() === ordem.length - 1, 'só a primeira missão começa aberta');
  await p.goto(BASE + '#/missao/governanca'); await p.waitForTimeout(400);
  confere(p.url().endsWith('#/mapa'), 'missão travada volta para o mapa');

  for (const id of ordem) {
    const def = M(id);
    await p.goto(BASE + `#/missao/${id}`); await p.waitForSelector('.passo');
    for (let i = 0; i < def.passos.length; i++) {
      const s = def.passos[i];
      await p.waitForSelector('.passo');
      if (s.tipo === 'fala' || s.tipo === 'ideia') { await principal().click(); continue; }
      const t = o => o.pt;
      if (['escolha', 'cenario', 'particao'].includes(s.tipo)) {
        if (i === def.passos.findIndex(x => x.tipo === s.tipo)) { // primeiro erra, para ver o retorno de erro
          const errada = s.opcoes.find(o => !o.ok);
          await botaoTexto('.opcoes > .opcao', t(errada.texto)).click();
          await principal().click();
          confere(await p.locator('.retorno.erro').count() === 1, `${id}: erro explicado (${s.tipo})`);
        }
        await botaoTexto('.opcoes > .opcao', t(s.opcoes.find(o => o.ok).texto)).click();
      } else if (s.tipo === 'ordenar') {
        for (let k = 0; k < s.itens.length; k++) {
          for (let guarda = 0; guarda < 10; guarda++) {
            const textos = await p.locator('.ordenar-item .ord-txt').allInnerTexts();
            const pos = textos.indexOf(t(s.itens[k]));
            if (pos === k) break;
            await p.locator('.ordenar-item').nth(pos).locator('button').first().click();
          }
        }
      } else if (s.tipo === 'classificar') {
        const itens = p.locator('.class-item');
        for (let k = 0; k < await itens.count(); k++) {
          const txt = await itens.nth(k).locator('.class-txt').innerText();
          const it = s.itens.find(x => t(x.texto) === txt);
          const cat = s.categorias.findIndex(c => c.id === it.cat);
          await itens.nth(k).locator('.opcao').nth(cat).click();
        }
      } else if (s.tipo === 'marcar') {
        for (const k of s.certas) await p.locator('.marca-linha').nth(k).click();
      } else if (s.tipo === 'previsao') {
        await p.fill('.campo-num', String(s.resposta));
      } else if (s.tipo === 'fluxo') {
        if (i === def.passos.findIndex(x => x.tipo === 'fluxo')) { // tenta uma peça errada primeiro
          const sobra = s.pecas.findIndex((_, k) => !s.gabarito.includes(k));
          if (sobra >= 0) {
            await p.locator('.bancada .peca').nth(sobra).click();
            if (s.prever) await p.fill('.previsao-fluxo .campo-num', '0');
            await principal().click();
            confere(await p.locator('.retorno.erro').count() === 1, `${id}: canal errado é explicado`);
            await p.locator('.no-canal .peca-tirar').first().click();
          }
        }
        const proibida = s.pecas.findIndex(x => x.proibida);
        if (proibida >= 0) { // a conta fecha, mas a peça fere a regra da missão
          for (const k of [proibida, ...s.gabarito]) await p.locator('.bancada .peca').nth(k).click();
          await principal().click();
          confere((await p.locator('.retorno.erro').innerText().catch(() => '')).includes(s.pecas[proibida].proibida.pt.slice(0, 30)), `${id}: peça proibida é recusada com explicação`);
          while (await p.locator('.no-canal .peca-tirar').count()) await p.locator('.no-canal .peca-tirar').first().click();
        }
        for (const k of s.gabarito) await p.locator('.bancada .peca').nth(k).click();
        if (s.prever) await p.fill('.previsao-fluxo .campo-num', String(s.prever.campo));
        await capt(`lab-${id}-${i}`);
      } else if (s.tipo === 'dag') {
        const feito = [];
        while (feito.length < s.tarefas.length) {
          const tf = s.tarefas.find(x => !feito.includes(x.id) && x.deps.every(d => feito.includes(d)));
          await botaoTexto('.bancada .peca', t(tf.nome)).click();
          feito.push(tf.id);
        }
      } else if (s.tipo === 'jusante') {
        for (const j of aJusante(s.falhou, s.tarefas)) await botaoTexto('.grafo .no-tarefa', t(s.tarefas.find(x => x.id === j).nome)).click();
      } else if (s.tipo === 'linhagem') {
        const nome = j => t(s.nos.find(x => x.id === j).nome);
        await botaoTexto('.grafo .no-tarefa', nome(s.culpado)).click();
        await principal().click();
        await p.waitForTimeout(150);
        for (const j of aJusante(s.culpado, s.nos)) await botaoTexto('.grafo .no-tarefa', nome(j)).click();
      }
      if (i === 2 && id === 'de-onde-vem') await capt('passo-classificar');
      await principal().click();
      const ok = await p.locator('.retorno.ok').count();
      if (!ok) console.log('   retorno:', await p.locator('.retorno').innerText().catch(() => '?'));
      confere(ok === 1, `${id} passo ${i + 1} (${s.tipo}) resolvido`);
      if (['dag', 'jusante', 'linhagem'].includes(s.tipo)) await capt(`lab-${id}-${i}`);
      await principal().click();
    }
    await p.waitForSelector('.passo-fim');
    confere((await p.locator('.passo-fim h1').innerText()).includes('Missão concluída'), `${id}: missão concluída`);
    if (id === 'de-onde-vem') await capt('fim-de-missao');
  }
  const st = await p.evaluate(() => JSON.parse(localStorage.getItem('beaver-flow:v1')));
  confere(ordem.every(id => st.missoes[id]?.concluida), 'as 21 missões ficam concluídas no progresso');
  await p.goto(BASE + '#/mapa'); await p.waitForSelector('.ilha');
  confere(await p.locator('.ilha.feito').count() === 11, 'todas as ilhas concluídas no mapa');
  await p.goto(BASE + '#/certificado'); await p.waitForSelector('.certificado');
  confere(await p.locator('.certificado').count() === 1, 'certificado liberado no fim');
  // revisão: avança o relógio de "concluída" para ontem
  await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('beaver-flow:v1')); for (const r of Object.values(s.missoes)) r.concluidaEm = Date.now() - 2 * 86400000; localStorage.setItem('beaver-flow:v1', JSON.stringify(s)); });
  await p.goto(BASE + '#/'); await p.reload(); await p.goto(BASE + '#/revisao'); await p.waitForSelector('.tela-quiz');
  const ondeRev = await p.locator('.passo-onde').innerText(); confere(ondeRev.toLowerCase().includes('revisão do dia'), `revisão do dia aparece (${ondeRev})`);
  // diagnóstico numa conta nova: acerta os mundos 1 a 3 e erra no 4
  await p.evaluate(() => localStorage.clear());
  await p.goto(BASE + '#/diagnostico'); await p.reload(); await p.waitForSelector('.tela-quiz');
  const diag = JSON.parse(fs.readFileSync(path.join(raiz, 'diagnostico.json'))).mundos;
  for (const d of diag.slice(0, 4)) for (const q of d.perguntas) {
    const s = M(q.missao).passos[q.passo];
    const alvo = d.mundo < 4 ? s.opcoes.find(o => o.ok) : s.opcoes.find(o => !o.ok);
    if (!(await p.locator('.tela-quiz .opcoes').count())) break;
    await botaoTexto('.opcoes > .opcao', alvo.texto.pt).click();
    await principal().click(); await principal().click();
    if (d.mundo === 4) break;
  }
  await p.waitForSelector('.passo-fim');
  await capt('diagnostico-fim');
  const lib = await p.evaluate(() => JSON.parse(localStorage.getItem('beaver-flow:v1')).liberado);
  confere(lib === 3, `"Já sei um pouco" libera até o mundo 3 (liberou ${lib})`);
  await p.goto(BASE + '#/mapa'); await p.waitForSelector('.ilha');
  confere(await p.locator('a.pedra[href="#/missao/tres-camadas"]').count() === 1, 'depois do teste, a primeira missão do mundo 4 abre');
  // idioma
  await p.goto(BASE + '?lang=en#/'); await p.waitForSelector('.placa-jornada');
  confere(await p.locator('html').getAttribute('lang') === 'en', 'inglês com ?lang=en');
  confere(erros.length === 0, `sem erros de JavaScript ${erros.join(' | ')}`);
  await b.close();
  console.log(falhas ? `\n${falhas} falha(s)` : '\ntudo certo');
  process.exit(falhas ? 1 : 0);
})();
