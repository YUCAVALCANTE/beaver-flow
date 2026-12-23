// Beaver.flow: joga o nível avançado no Chromium. Cada missão é feita do começo ao fim com a solução oficial digitada no
// editor (o SQL roda no navegador, dentro do Web Worker), depois de uma tentativa errada, que precisa ser explicada.
// Confere também o que abre e quando, o rascunho guardado, as mensagens de erro de código e que o curso não muda.
// Uso: node testes/avancado.cjs [url] [pasta-de-capturas]
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.argv[2] || 'http://localhost:8765/';
const CAPT = process.argv[3] || '';
const SO = process.env.MISSAO; // para testar uma só
const mundos = JSON.parse(fs.readFileSync(path.join(__dirname, '..', 'conteudo', 'mundos.json')));
const ordem = mundos.mundos.flatMap(m => m.missoes);
let falhas = 0;
const confere = (c, msg) => { console.log(`${c ? 'ok   ' : 'FALHA'} ${msg}`); if (!c) falhas++; };
const feitas = ids => Object.fromEntries(ids.map(id => [id, { passo: 0, etapas: {}, concluida: true }]));

(async () => {
  const { AVANCADAS } = await import('../conteudo/avancado/indice.js');
  const b = await chromium.launch();
  const erros = [];
  async function abrir(missoes, extra = {}) {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 }, locale: 'pt-BR' });
    await ctx.route(u => !u.href.startsWith(BASE), r => r.abort());
    const p = await ctx.newPage();
    p.on('pageerror', e => erros.push(e.message));
    await p.addInitScript(s => { if (location.protocol.startsWith('http') && !localStorage.getItem('beaver-flow:v1')) localStorage.setItem('beaver-flow:v1', s); }, JSON.stringify({ v: 1, liberado: 1, missoes, ...extra }));
    return p;
  }
  const estado = p => p.evaluate(() => JSON.parse(localStorage.getItem('beaver-flow:v1')));

  // ---------- quando abre ----------
  let p = await abrir({});
  await p.goto(BASE); await p.waitForSelector('.convite');
  confere(/fechada/i.test(await p.locator('.convite-conta').innerText()), 'começo do curso: a represa aparece no início e diz o que falta');
  await p.goto(BASE + '#/represa'); await p.waitForSelector('.estacoes');
  confere(await p.locator('.estacoes .pedra').count() === AVANCADAS.length && await p.locator('.estacoes a.pedra').count() === 0, 'as 14 missões à vista, nenhuma aberta ainda');
  await p.goto(BASE + '#/avancada/so-o-que-mudou'); await p.waitForTimeout(400);
  confere(p.url().endsWith('#/represa'), 'missão avançada fechada volta para a represa');
  await p.context().close();

  const ate2 = mundos.mundos.slice(0, 2).flatMap(m => m.missoes);
  p = await abrir(feitas(ate2));
  await p.goto(BASE + '#/represa'); await p.waitForSelector('.estacoes');
  confere(await p.locator('.estacoes a.pedra').count() === AVANCADAS.filter(m => m.mundo <= 2).length, 'meio do curso: só abre o que é dos mundos concluídos');
  await p.goto(BASE + '#/mapa'); await p.waitForSelector('.ilha');
  confere(await p.locator('.pedra.ok').count() === ate2.length && await p.locator('a.pedra').count() === ate2.length + 1, 'meio do curso: o mapa continua igual');
  await p.context().close();

  // ---------- quem já tinha terminado, com o estado antigo (sem o campo do avançado) ----------
  p = await abrir(feitas(ordem), { liberado: 11 });
  await p.goto(BASE + '#/represa'); await p.waitForSelector('.estacoes');
  confere(await p.locator('.estacoes a.pedra').count() === AVANCADAS.length, 'curso completo: tudo aberto, sem travar nada');
  await p.goto(BASE + '#/certificado'); await p.waitForTimeout(400);
  const certAntes = await p.locator('#principal').innerText();
  await p.goto(BASE + '#/mapa'); await p.waitForSelector('.ilha');
  confere(await p.locator('.pedra.travada').count() === 0 && await p.locator('.pedra.ok').count() === ordem.length, 'curso completo: as 21 missões seguem concluídas');

  // ---------- erros de código ----------
  const principal = () => p.locator('.barra-acao .btn:not(.alt)').last();
  const irPara = async (id, passo) => {
    await p.evaluate(([i, k]) => { const s = JSON.parse(localStorage.getItem('beaver-flow:v1')); (s.avancado ||= {})[i] = { ...(s.avancado[i] || { etapas: {} }), passo: k }; localStorage.setItem('beaver-flow:v1', JSON.stringify(s)); }, [id, passo]);
    await p.goto('about:blank'); await p.goto(`${BASE}#/avancada/${id}`); await p.waitForSelector('.passo');
  };
  const conferirCodigo = async () => { await principal().click(); await p.waitForSelector('.retorno.ok, .retorno.erro', { timeout: 60000 }); await p.waitForFunction(() => !document.querySelector('.comporta.espera') || document.querySelector('.retorno.erro')); return p.locator('.retorno').innerText(); };
  if (!SO) {
    const def = (await import('../conteudo/avancado/so-o-que-mudou.js')).default, k = def.passos.findIndex(x => x.tipo === 'sql');
    for (const [codigo, espera, nome] of [
      ['SELEC 1;', /não entendeu o comando perto de "SELEC"/, 'erro de sintaxe'],
      ['WITH RECURSIVE n(i) AS (SELECT 1 UNION ALL SELECT i + 1 FROM n) SELECT COUNT(*) FROM n;', /demorou demais/, 'recursão sem fim é interrompida'],
      ['BEGIN; SELECT 1;', /BEGIN sem COMMIT/, 'transação deixada aberta'],
      ["<img src=x onerror=alert(1)>", /não entendeu/, 'texto absurdo não quebra a tela'],
    ]) {
      await irPara('so-o-que-mudou', k);
      await p.fill('.editor', codigo);
      const r = await conferirCodigo();
      confere(espera.test(r) && await p.locator('.retorno.erro').count() === 1, `${nome}: ${r.replace(/\s+/g, ' ').slice(0, 110)}`);
    }
    await p.goto('about:blank'); await p.goto(`${BASE}#/avancada/so-o-que-mudou`); await p.waitForSelector('.editor');
    confere((await p.inputValue('.editor')).startsWith('<img'), 'o rascunho continua no editor depois de recarregar');
    await p.locator('.prancheta-pe .btn').first().click(); await p.locator('.prancheta-pe .btn').first().click();
    confere(await p.inputValue('.editor') === (def.passos[k].arquivos[0].inicial.pt ?? def.passos[k].arquivos[0].inicial), 'Recomeçar devolve o código inicial');
    for (let d = 0; d < 3; d++) await p.locator('.b-dica').click();
    confere(await p.locator('.dica').count() === 3 && await p.locator('.solucao .codigo').count() >= 1, 'três dicas, a última com a solução');
    await p.evaluate(() => { const s = JSON.parse(localStorage.getItem('beaver-flow:v1')); delete s.avancado; localStorage.setItem('beaver-flow:v1', JSON.stringify(s)); localStorage.removeItem('beaver-flow:rascunhos'); });
  }

  // ---------- todas as missões, do começo ao fim ----------
  for (const m of AVANCADAS.filter(x => !SO || x.id === SO)) {
    const def = (await import(`../conteudo/avancado/${m.id}.js`)).default, t = o => o?.pt ?? o;
    await p.goto('about:blank'); await p.goto(`${BASE}#/avancada/${m.id}`);
    let explicados = 0, codigos = 0;
    for (const [i, s] of def.passos.entries()) {
      await p.waitForFunction(n => JSON.parse(localStorage.getItem('beaver-flow:v1')).avancado?.[n[0]]?.passo === n[1], [m.id, i]);
      await p.waitForSelector('.passo');
      if (CAPT) await p.screenshot({ path: path.join(CAPT, `${m.id}-${i}.png`), fullPage: true });
      if (s.tipo === 'fala' || s.tipo === 'ideia') { await principal().click(); continue; }
      const opcao = o => p.locator('.opcoes > .opcao').filter({ hasText: t(o.texto) }).first();
      if (s.tipo === 'escolha' || s.tipo === 'cenario') {
        await opcao(s.opcoes.find(o => !o.ok)).click(); await principal().click();
        confere(await p.locator('.retorno.erro').count() === 1, `${m.id}: escolha errada é explicada`);
        await opcao(s.opcoes.find(o => o.ok)).click();
      } else if (s.tipo === 'previsao') await p.fill('.campo-num', String(s.resposta));
      else if (s.tipo === 'marcar') for (const k of s.certas) await p.locator('.marca-linha').nth(k).click();
      else if (s.tipo === 'classificar') {
        for (let k = 0; k < s.itens.length; k++) {
          const li = p.locator('.class-item').nth(k), txt = await li.locator('.class-txt').innerText();
          await li.locator('.opcao').nth(s.categorias.findIndex(c => c.id === s.itens.find(x => t(x.texto) === txt).cat)).click();
        }
      } else if (s.tipo === 'ordenar') {
        for (let k = 0; k < s.itens.length; k++) for (let g = 0; g < 10; g++) {
          const pos = (await p.locator('.ordenar-item .ord-txt').allInnerTexts()).indexOf(t(s.itens[k]));
          if (pos === k) break;
          await p.locator('.ordenar-item').nth(pos).locator('button').first().click();
        }
      } else if (s.tipo === 'sql') {
        codigos++;
        if (await principal().isEnabled()) { const r = await conferirCodigo(); if (await p.locator('.retorno.erro').count() && r.length > 40) explicados++; if (CAPT) await p.screenshot({ path: path.join(CAPT, `${m.id}-${i}-erro.png`), fullPage: true }); } else explicados++;
        await p.locator('.prancheta-pe .btn').last().click(); // Experimentar
        await p.waitForFunction(() => !/Rodando/.test(document.querySelector('.oficina-saida').textContent));
        for (const a of s.arquivos) {
          if (s.arquivos.length > 1) await p.locator('.aba').filter({ hasText: a.nome }).first().click();
          await p.locator('.editor:visible').fill(t(a.solucao));
        }
        await principal().click();
        await p.waitForSelector('.retorno.ok, .retorno.erro .nunca', { timeout: 60000 }).catch(() => {});
        if (CAPT) await p.screenshot({ path: path.join(CAPT, `${m.id}-${i}-certo.png`), fullPage: true });
      }
      if (s.tipo !== 'sql') await principal().click();
      const certo = await p.locator('.retorno.ok').count() === 1;
      if (!certo) { confere(false, `${m.id}: passo ${i} (${s.tipo}) não aceitou a resposta certa: ${await p.locator('.retorno').innerText()}`); break; }
      await principal().click();
    }
    await p.waitForSelector('.passo-fim', { timeout: 5000 }).catch(() => {});
    confere((await estado(p)).avancado[m.id]?.concluida === true, `${m.id}: missão concluída jogando`);
    confere(explicados === codigos, `${m.id}: código inicial não passa e o retorno explica (${explicados}/${codigos})`);
  }

  // ---------- o curso não muda ----------
  if (!SO) {
    const s = await estado(p);
    confere(Object.keys(s.missoes).length === ordem.length && AVANCADAS.every(m => !(m.id in s.missoes)), 'as avançadas ficam fora de "missoes"');
    await p.goto(BASE + '#/certificado'); await p.waitForTimeout(400);
    confere(await p.locator('#principal').innerText() === certAntes, 'o certificado é o mesmo antes e depois do nível avançado');
    await p.goto(BASE + '#/represa'); await p.waitForSelector('.estacoes');
    confere(await p.locator('.estacoes .pedra.ok').count() === AVANCADAS.length, 'a represa mostra as 14 concluídas');
  }
  confere(erros.length === 0, `sem erros de JavaScript${erros.length ? ': ' + erros.join(' | ') : ''}`);
  await b.close();
  console.log(falhas ? `\n${falhas} falha(s).` : '\nTudo certo no nível avançado.');
  process.exit(falhas ? 1 : 0);
})();
