// Refaz img/og-beaver-flow.png (1200x630) com a arte do jogo. Os ícones saem de ferramentas/arte/gerar_maquete.py bichos.
// Uso: python3 -m http.server 8765 & node ferramentas/gerar_imagens.js http://localhost:8765/
const { chromium } = require('playwright');
const path = require('path');
const URL_BASE = process.argv[2] || 'http://localhost:8765/';
const IMG = path.join(__dirname, '..', 'img');

(async () => {
  const b = await chromium.launch();
  const og = await b.newPage({ viewport: { width: 1200, height: 630 }, deviceScaleFactor: 1, colorScheme: 'light' });
  await og.goto(URL_BASE + 'ferramentas/og.html', { waitUntil: 'networkidle' });
  await og.evaluate(() => document.fonts.ready);
  await og.screenshot({ path: path.join(IMG, 'og-beaver-flow.png') });
  await b.close();
  console.log('Imagens geradas em img/.');
})();
