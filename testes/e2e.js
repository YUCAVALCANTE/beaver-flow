// Teste de ponta a ponta da ementa do Beaver.flow (/ementa/) no Chromium (Playwright). O jogo tem o próprio teste, testes/jogo.cjs.
// Uso: node testes/e2e.js [url] [pasta-de-capturas]
const { chromium } = require('playwright');
const path = require('path');

const URL_BASE = process.argv[2] || 'http://localhost:8765/';
const CAPTURAS = process.argv[3] || '';
let falhas = 0;
function confere(cond, msg) { console.log((cond ? 'ok   ' : 'FALHA') + ' ' + msg); if (!cond) falhas++; }

(async () => {
  const navegador = await chromium.launch();

  for (const [nome, viewport] of [['computador', { width: 1280, height: 800 }], ['celular', { width: 390, height: 844 }]]) {
    console.log(`\n# ${nome}`);
    const ctx = await navegador.newContext({ viewport, locale: 'pt-BR' });
    const pagina = await ctx.newPage();
    const erros = [];
    pagina.on('pageerror', e => erros.push(e.message));
    pagina.on('console', m => { if (m.type() === 'error') erros.push(m.text()); });
    const externas = [];
    pagina.on('request', r => { if (!r.url().startsWith(new URL(URL_BASE).origin) && !r.url().startsWith('data:')) externas.push(r.url()); });

    await pagina.goto(URL_BASE, { waitUntil: 'networkidle' });
    confere(await pagina.locator('html').getAttribute('lang') === 'pt-BR', 'abre em português para navegador em pt-BR');
    confere(await pagina.locator('.mundo').count() === 10, 'mostra os 10 mundos');
    confere(await pagina.locator('.ato').count() === 4, 'mostra os 4 atos');
    confere(await pagina.locator('.etapa').count() === 5, 'mostra as 5 etapas da missão');
    confere(await pagina.locator('.personagem').count() === 3, 'mostra Beaver, Brook e Reed');
    confere(await pagina.locator('#cena svg .castor').count() === 1, 'diorama com o castor desenhado');
    await pagina.waitForTimeout(600);
    const t1 = await pagina.locator('#pacotes .pacote').first().getAttribute('transform');
    await pagina.waitForTimeout(500);
    const t2 = await pagina.locator('#pacotes .pacote').first().getAttribute('transform');
    confere(t1 !== t2, 'os pacotes de dados descem o rio');
    confere((await pagina.locator('#rio-linha path').count()) === 4, 'o rio da ementa foi desenhado');

    // abrir um mundo pelo teclado
    const botao = pagina.locator('.mundo-botao[data-n="05"]');
    await botao.focus();
    await pagina.keyboard.press('Enter');
    confere(await botao.getAttribute('aria-expanded') === 'true', 'Enter abre o mundo 05');
    confere(await pagina.locator('#det-05').isVisible(), 'detalhes do mundo 05 visíveis');
    confere((await pagina.locator('#det-05').innerText()).includes('duplicidades') || (await pagina.locator('#det-05').innerText()).includes('entregas repetidas'), 'missão do mundo 05 vem do GDD');
    await pagina.keyboard.press('Space');
    confere(await botao.getAttribute('aria-expanded') === 'false', 'Espaço fecha o mundo 05');

    // abrir todos
    await pagina.click('#b-abrir-todos');
    confere(await pagina.locator('.mundo-botao[aria-expanded="true"]').count() === 10, '"Abrir todos" abre os 10 mundos');
    await pagina.click('#b-abrir-todos');
    confere(await pagina.locator('.mundo-botao[aria-expanded="true"]').count() === 0, '"Fechar todos" fecha os 10');

    // rolar enche o rio
    await pagina.evaluate(() => document.querySelector('.ato-expansao').scrollIntoView());
    await pagina.waitForTimeout(400);
    const offset = await pagina.evaluate(() => parseFloat(document.querySelector('#rio-cheio').style.strokeDashoffset));
    const total = await pagina.evaluate(() => parseFloat(document.querySelector('#rio-cheio').getAttribute('data-l')));
    confere(offset < total * 0.8, 'ao rolar, o rio da ementa enche');
    confere(await pagina.locator('.mundo.alcancado').count() >= 3, 'mundos alcançados ficam marcados');

    // idioma
    await pagina.click('#b-idioma');
    confere(await pagina.locator('html').getAttribute('lang') === 'en', 'muda para inglês');
    confere((await pagina.locator('#t-ementa').innerText()).includes('10 worlds'), 'título da ementa em inglês');
    confere((await pagina.locator('.ato-cab h3').first().innerText()) === 'Headwaters', 'atos em inglês');
    await pagina.reload({ waitUntil: 'networkidle' });
    confere(await pagina.locator('html').getAttribute('lang') === 'en', 'o idioma escolhido fica salvo');
    await pagina.click('#b-idioma');

    // animações
    await pagina.click('#b-movimento');
    confere(await pagina.evaluate(() => document.documentElement.classList.contains('sem-movimento')), 'botão pausa as animações');
    confere(await pagina.locator('#b-movimento').getAttribute('aria-pressed') === 'true', 'botão de animação informa o estado');
    const p1 = await pagina.locator('#pacotes .pacote').first().getAttribute('transform');
    await pagina.waitForTimeout(400);
    confere(p1 === await pagina.locator('#pacotes .pacote').first().getAttribute('transform'), 'pacotes param com as animações pausadas');
    await pagina.click('#b-movimento');

    // sem rolagem horizontal
    const largura = await pagina.evaluate(() => document.documentElement.scrollWidth);
    confere(largura <= viewport.width, `sem rolagem horizontal (${largura}px)`);
    confere(externas.length === 0, 'nenhuma requisição externa' + (externas.length ? ': ' + externas.join(', ') : ''));
    confere(erros.length === 0, 'sem erros no console' + (erros.length ? ': ' + erros.join(' | ') : ''));

    if (CAPTURAS) {
      await pagina.evaluate(() => window.scrollTo(0, 0));
      await pagina.waitForTimeout(300);
      await pagina.screenshot({ path: path.join(CAPTURAS, `beaver-${nome}.png`) });
    }
    await ctx.close();
  }

  // quem pede menos movimento no sistema já começa sem animação
  console.log('\n# reduzir movimento');
  const ctx = await navegador.newContext({ reducedMotion: 'reduce', locale: 'en-US' });
  const pagina = await ctx.newPage();
  await pagina.goto(URL_BASE, { waitUntil: 'networkidle' });
  confere(await pagina.evaluate(() => document.documentElement.classList.contains('sem-movimento')), 'respeita prefers-reduced-motion');
  confere(await pagina.locator('html').getAttribute('lang') === 'en', 'abre em inglês para navegador em en-US');
  await ctx.close();

  await navegador.close();
  console.log(falhas ? `\n${falhas} falha(s)` : '\nTudo certo.');
  process.exit(falhas ? 1 : 0);
})();
