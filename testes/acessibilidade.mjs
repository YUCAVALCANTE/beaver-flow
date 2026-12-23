// Auditoria automática de acessibilidade do Beaver.flow com axe-core (regras WCAG 2.0, 2.1 e 2.2 A/AA e boas práticas).
// Audita todas as telas do jogo (início, mapa do rio, revisão, "Já sei um pouco", certificado e um passo de cada tipo
// de missão, laboratórios incluídos, e o nível avançado: a represa, ideias com código, a oficina de SQL, dbt e DAG), a ementa, as aulas e a página 404 no Chromium: computador, celular emulado e
// tela de 320 px, temas claro e escuro, português e inglês. Confere também rolagem horizontal (reflow) e alvos de
// toque menores que 24 px (links no meio do texto são exceção da WCAG 2.5.8). Não substitui teste com leitor de tela
// nem com pessoas. Detalhes em ACESSIBILIDADE.md.
//
// Uso, com o site servido localmente (python -m http.server 8000):
//   npm i --no-save playwright axe-core
//   node testes/acessibilidade.mjs [http://localhost:8000/]
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
const require = createRequire(import.meta.url);
const { chromium, devices } = require('playwright');
const AXE = readFileSync(require.resolve('axe-core/axe.min.js'), 'utf8');
const BASE = process.argv[2] || 'http://localhost:8000/';
const TAGS = ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa', 'best-practice'];

let problemas = 0;
async function auditar(p, nome) {
  await p.waitForTimeout(300);
  await p.addScriptTag({ content: AXE });
  const v = await p.evaluate(async tags => (await axe.run(document, { runOnly: { type: 'tag', values: tags } })).violations.map(x => `${x.impact} ${x.id}: ${x.nodes.slice(0, 3).map(n => n.target.join(' ')).join(', ')}`), TAGS);
  const sobra = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  const pequenos = await p.evaluate(() => [...document.querySelectorAll('button,a,summary,input,select,textarea,[role=button],[role=tab]')].filter(e => { const r = e.getBoundingClientRect(); const s = getComputedStyle(e); return r.width > 0 && s.visibility !== 'hidden' && (r.width < 24 || r.height < 24) && !e.closest('p, li, td, dd, figcaption') && !(e.tagName === 'INPUT' && e.closest('label')); }).map(e => (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30)));
  // Foco não encoberto (WCAG 2.4.11): nada em foco fica escondido atrás de barra fixa
  const cobertos = await p.evaluate(() => {
    if (document.querySelector('[aria-modal=true]')) return []; // com a janela aberta, o foco fica preso nela
    const presas = [...document.querySelectorAll('body *')].filter(e => ['sticky', 'fixed'].includes(getComputedStyle(e).position) && getComputedStyle(e).pointerEvents !== 'none' && e.getBoundingClientRect().height > 0);
    const antes = document.activeElement, y = scrollY, out = [];
    document.documentElement.style.scrollBehavior = 'auto';
    antes?.blur?.(); // quem já está em foco não rolaria de novo
    for (const e of document.querySelectorAll('main a[href], main button, main input, main select, main textarea, main summary, main [tabindex="0"]')) {
      if (e.disabled || !e.getClientRects().length) continue;
      e.focus();
      if (document.activeElement !== e) continue;
      const q = e.getBoundingClientRect(), m = q.top + q.height / 2, x = q.left + q.width / 2;
      if (presas.some(b => { const k = b.getBoundingClientRect(); return !b.contains(e) && !e.contains(b) && m > k.top && m < k.bottom && x > k.left && x < k.right && Math.max(k.top - q.top, q.bottom - k.bottom) < 24; })) out.push((e.getAttribute('aria-label') || e.textContent || e.tagName).trim().slice(0, 30));
    }
    if (antes && antes !== document.body) antes.focus({ preventScroll: true }); else document.activeElement?.blur();
    scrollTo(0, y); document.documentElement.style.scrollBehavior = '';
    return out;
  });
  const erros = [...v, ...cobertos.map(x => `foco coberto por barra fixa: ${x}`), ...(sobra > 0 ? [`rolagem horizontal de ${sobra}px`] : []), ...pequenos.map(x => `alvo menor que 24px: ${x}`)];
  problemas += erros.length;
  console.log(`${erros.length ? '✗' : '✓'} ${nome}`); erros.forEach(e => console.log('    ' + e));
}
// O jogo sem rede de terceiros: CDNs (Supabase, fontes) ficam de fora, como quem joga sem conta.
async function novaPagina(b, opts) {
  const ctx = await b.newContext({ ...opts, bypassCSP: true });
  await ctx.route(u => !u.href.startsWith(BASE), r => r.abort());
  const p = await ctx.newPage();
  p.on('pageerror', e => { problemas++; console.log('    erro de JavaScript: ' + e.message); });
  return p;
}
const MODOS = [['computador', { viewport: { width: 1280, height: 900 } }], ['celular', devices['iPhone 13']], ['320 px', { viewport: { width: 320, height: 640 }, isMobile: true, hasTouch: true }]];
const IDIOMA_EN = '#b-idioma';

// Progresso semeado: todas as ilhas liberadas e cada missão parada no passo que queremos ver.
const PASSOS = {
  'de-onde-vem': [0, 'fala'], 'tres-reservatorios': [1, 'ideia'], 'duas-fontes': [2, 'classificar'], 'etl-ou-elt': [2, 'ordenar'],
  'ordem-das-pecas': [3, 'fluxo'], 'escolher-reservatorio': [2, 'cenario'], 'rastrear-indicador': [2, 'marcar'],
  'cheia-de-registros': [2, 'previsao'], 'contrato-do-lote': [4, 'escolha'], 'ordem-das-tarefas': [3, 'dag'],
  'estacao-em-atraso': [3, 'jusante'], 'estacao-sobrecarregada': [3, 'particao'], 'indicador-mudou': [2, 'linhagem'],
};
// Nível avançado: aberto para quem concluiu o curso. [passo, nome do que aparece]
const AVANCADO = {
  'so-o-que-mudou': [1, 'ideia com código'], 'sem-duplicar': [5, 'oficina de SQL', true], 'modelos-dbt': [3, 'oficina com abas (dbt)', true],
  'dag-em-codigo': [3, 'DAG em Python', true], 'custo-da-consulta': [1, 'ideia com tabela'], 'noite-da-cheia': [4, 'projeto avançado'],
};
const SEMENTE = { v: 1, liberado: 11, avancado: Object.fromEntries(Object.entries(AVANCADO).map(([id, [passo]]) => [id, { passo, etapas: {} }])), missoes: Object.fromEntries(Object.entries(PASSOS).map(([id, [passo]]) => [id, { passo, etapas: {} }])) };
const TELAS = [
  ['#/', 'jogo: início'], ['#/mapa', 'jogo: mapa do rio'], ['#/revisao', 'jogo: revisão'], ['#/diagnostico', 'jogo: Já sei um pouco'],
  ['#/certificado', 'jogo: certificado'],
  ...Object.entries(PASSOS).map(([id, [, tipo]]) => [`#/missao/${id}`, `missão: passo ${tipo}`]),
  ['#/represa', 'avançado: a Grande Represa'],
  ...Object.entries(AVANCADO).map(([id, [, nome, rodar]]) => [`#/avancada/${id}`, `avançado: ${nome}`, rodar]),
  ['ementa/', 'ementa'], ['aulas/', 'lista de aulas'], ['aulas/arquitetura-medalhao-bronze-silver-gold/', 'aula'], ['aulas/dimensao-historico-scd-tipo-2/', 'aula avançada'], ['404.html', 'página 404'],
];
const b = await chromium.launch();
for (const [modo, opts] of MODOS.filter(([m]) => !process.env.MODO || m === process.env.MODO)) for (const tema of ['light', 'dark']) {
  console.log(`\n== ${modo}, tema ${tema === 'light' ? 'claro' : 'escuro'}`);
  const p = await novaPagina(b, { ...opts, colorScheme: tema, locale: 'pt-BR' });
  await p.addInitScript(s => { try { if (location.protocol.startsWith('http') && !sessionStorage.getItem('semeado')) { localStorage.setItem('beaver-flow:v1', s); sessionStorage.setItem('semeado', '1'); } } catch { /* about:blank */ } }, JSON.stringify(SEMENTE));
  for (const [rota, nome, rodar] of TELAS) {
    await p.goto('about:blank'); await p.goto(BASE + rota); await p.waitForTimeout(rota.startsWith('#') ? 900 : 400);
    await auditar(p, nome);
    if (rodar) { // com as tabelas abertas e o resultado das provas na tela
      await p.locator('.oficina details summary').first().click(); await p.waitForSelector('.ver-tabelas .tabela', { timeout: 30000 });
      await p.locator('.barra-acao .btn:not(.alt)').last().click(); await p.waitForSelector('.retorno.erro', { timeout: 60000 }); await p.waitForTimeout(800);
      await auditar(p, `${nome}, com o resultado das provas`);
    }
  }
  // Inglês: a troca de idioma no jogo e na ementa.
  for (const rota of ['#/', '#/represa', 'ementa/']) {
    await p.goto('about:blank'); await p.goto(BASE + rota); await p.waitForTimeout(700);
    const idioma = p.locator(IDIOMA_EN + ':visible').first();
    if (await idioma.count()) { await idioma.click(); await p.waitForTimeout(500); await auditar(p, `${{ '#/': 'jogo', '#/represa': 'represa' }[rota] || 'ementa'} (inglês)`); await idioma.click(); await p.waitForTimeout(300); }
  }
  await p.context().close();
}
await b.close();
console.log(problemas ? `\n${problemas} problema(s) de acessibilidade.` : '\nNenhum problema encontrado.');
process.exit(problemas ? 1 : 0);
