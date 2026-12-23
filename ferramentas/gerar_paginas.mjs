// Beaver.flow: gera as páginas estáticas de SEO a partir do conteúdo (padrão docs/seo-dos-jogos.md do hub).
//  - aulas/<slug>/index.html: uma aula por missão (as ideias, o que se pratica e o botão de jogar);
//  - aulas/index.html: todas as aulas, ilha por ilha;
//  - na raiz (o jogo), entre os marcadores seo:, os dados estruturados Course e um resumo legível sem JavaScript;
//  - sitemap.xml e robots.txt.
// Uso: node ferramentas/gerar_paginas.mjs            (gera)
//      node ferramentas/gerar_paginas.mjs --verificar (o CI falha se algo estiver desatualizado)
// Rode de novo sempre que mudar o conteúdo de uma missão.
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ilhaSVG } from '../js/jogo/ilhas.js';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://yucavalcante.com/beaver-flow/';
const HOJE = process.env.DATA_SITEMAP || '2026-12-22';
const verificar = process.argv.includes('--verificar');
const ler = p => JSON.parse(fs.readFileSync(path.join(RAIZ, p), 'utf8'));
const mapa = ler('conteudo/mundos.json');
const ordem = mapa.mundos.flatMap(m => m.missoes);
const missoes = Object.fromEntries(ordem.map(id => [id, ler(`conteudo/missoes/${id}.json`)]));
const mundoDe = id => mapa.mundos.find(m => m.missoes.includes(id));
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const bi = (o, tag = 'span', attrs = '') => `<${tag}${attrs} data-pt="${esc(o.pt)}" data-en="${esc(o.en)}">${esc(o.pt)}</${tag}>`;
const dois = n => String(n).padStart(2, '0');
const nomeMundo = m => m.projeto ? { pt: 'Projeto final', en: 'Final project' } : { pt: `Mundo ${dois(m.n)} · ${m.nome}`, en: `World ${dois(m.n)} · ${m.nome}` };

const pendencias = [];
function gravar(rel, conteudo) {
  const alvo = path.join(RAIZ, rel);
  const atual = fs.existsSync(alvo) ? fs.readFileSync(alvo, 'utf8') : null;
  if (atual === conteudo) return;
  if (verificar) { pendencias.push(rel); return; }
  fs.mkdirSync(path.dirname(alvo), { recursive: true });
  fs.writeFileSync(alvo, conteudo);
  console.log('gerado:', rel);
}
function trocarEntre(texto, marca, novo) {
  const ini = `<!-- seo:${marca} -->`, fim = `<!-- /seo:${marca} -->`;
  const a = texto.indexOf(ini), b = texto.indexOf(fim);
  if (a < 0 || b < 0) throw new Error(`marcadores seo:${marca} não encontrados`);
  return texto.slice(0, a + ini.length) + '\n' + novo + '\n' + texto.slice(b);
}

const cabeca = ({ titulo, descricao, url, nivel, tipo = 'article', ld }) => `<!DOCTYPE html>
<html lang="pt-BR">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
<meta http-equiv="Content-Security-Policy" content="default-src 'self'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data: https://*.goatcounter.com; connect-src 'self' https://*.goatcounter.com; object-src 'none'; base-uri 'none'; form-action 'none'">
<!-- Gerado por ferramentas/gerar_paginas.mjs a partir de conteudo/. Não edite à mão. -->
<title>${esc(titulo)}</title>
<meta name="description" content="${esc(descricao)}">
<meta name="theme-color" content="#29463F">
<link rel="canonical" href="${url}">
<link rel="icon" href="${nivel}img/icone.svg" type="image/svg+xml">
<link rel="apple-touch-icon" href="${nivel}img/icone-180.png">
<meta property="og:type" content="${tipo}">
<meta property="og:site_name" content="Code Fauna">
<meta property="og:title" content="${esc(titulo)}">
<meta property="og:description" content="${esc(descricao)}">
<meta property="og:url" content="${url}">
<meta property="og:image" content="${SITE}img/og-beaver-flow.png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<link rel="stylesheet" href="${nivel}css/beaver.css">
<link rel="stylesheet" href="${nivel}css/jogo.css">
<script src="/code-fauna/js/medicao.js" defer></script>
<script type="application/ld+json">
${JSON.stringify(ld, null, 2)}
</script>
</head>
<body class="pagina-aula">
<a class="pular" href="#principal">Pular para o conteúdo</a>
<header class="topo"><div class="topo-int">
  <a class="voltar-cf" href="/code-fauna/" aria-label="Voltar para a Code Fauna" data-aria-pt="Voltar para a Code Fauna" data-aria-en="Back to Code Fauna"><span aria-hidden="true">&lt;</span><span class="vt" aria-hidden="true"> Code Fauna</span></a>
  <a class="marca" href="${nivel}"><img src="${nivel}img/icone.svg" alt="" width="34" height="34"><span><strong>Beaver<span class="ponto-flow">.flow</span></strong></span></a>
  <nav class="menu" aria-label="Seções"><a href="${nivel}" data-pt="Jogar" data-en="Play">Jogar</a><a href="${nivel}aulas/" data-pt="Aulas" data-en="Lessons">Aulas</a><a href="${nivel}ementa/" data-pt="Ementa" data-en="Syllabus">Ementa</a></nav>
  <div class="controles"><button type="button" class="b-icone b-idioma" id="b-idioma" aria-label="EN: switch to English">EN</button></div>
</div></header>
`;
const rodape = nivel => `<footer class="rodape"><div class="wrap rodape-int">
  <p><strong>Beaver.flow</strong> ${bi({ pt: 'faz parte da', en: 'is part of' })} <a href="/code-fauna/">Code Fauna</a>. Different worlds. Different languages. One journey.</p>
  <p class="pequeno"><a href="${nivel}ementa/">${bi({ pt: 'Ementa do curso', en: 'Course syllabus' })}</a> · <a href="/code-fauna/privacidade/">${bi({ pt: 'Privacidade', en: 'Privacy' })}</a> · <a href="/code-fauna/termos/">${bi({ pt: 'Termos de uso', en: 'Terms of use' })}</a> · <a href="https://github.com/YUCAVALCANTE/beaver-flow">${bi({ pt: 'Código no GitHub', en: 'Code on GitHub' })}</a></p>
</div></footer>
<script src="${nivel}js/aula.js"></script>
</body>
</html>
`;
const curso = { '@type': 'Course', name: 'Curso de engenharia de dados grátis e jogando · Beaver.flow', url: SITE, provider: { '@type': 'Organization', name: 'Code Fauna', url: 'https://yucavalcante.com/code-fauna/' } };

// ---------- uma página por missão ----------
function paginaAula(id) {
  const m = missoes[id], mu = mundoDe(id), s = m.seo, url = `${SITE}aulas/${s.slug}/`;
  const i = ordem.indexOf(id), ant = missoes[ordem[i - 1]], prox = missoes[ordem[i + 1]];
  const ideias = m.passos.filter(p => p.tipo === 'ideia').map(p => `      <section class="aula-ideia">
        ${bi(p.titulo, 'h2')}
        ${bi(p.texto, 'p')}
${p.figura ? `        <ol class="figura-canal">${p.figura.map(f => `<li class="fig-estacao"><span class="fig-txt">${bi(f.t)}</span></li>`).join('')}</ol>\n` : ''}      </section>`).join('\n');
  const pratica = m.passos.filter(p => !['fala', 'ideia'].includes(p.tipo)).map(p => `        <li>${p.transf ? `<b>${bi({ pt: 'Caso novo:', en: 'New case:' })}</b> ` : ''}${bi(p.pergunta || p.pedido)}</li>`).join('\n');
  const ld = { '@context': 'https://schema.org', '@type': 'LearningResource', name: s.titulo.pt, description: s.descricao.pt, url, inLanguage: ['pt-BR', 'en'], isAccessibleForFree: true,
    educationalLevel: 'Iniciante', learningResourceType: 'Exercício interativo', image: `${SITE}img/og-beaver-flow.png`, isPartOf: curso };
  return cabeca({ titulo: `${s.titulo.pt} · Beaver.flow`, descricao: s.descricao.pt, url, nivel: '../../', ld }) + `<main id="principal" class="aula wrap">
  <header class="aula-cab">
    <div class="aula-ilha" aria-hidden="true">${ilhaSVG(mu.n, '../../')}</div>
    <div>
      <p class="placa-sobre">${bi(nomeMundo(mu))}</p>
      ${bi(s.titulo, 'h1')}
      ${bi(m.resumo, 'p', ' class="lead"')}
      <p class="acoes"><a class="btn grande" href="../../#/missao/${id}">${bi({ pt: 'Jogar esta missão', en: 'Play this mission' })}</a> <a class="btn alt" href="../../#/mapa">${bi({ pt: 'Ver o mapa do rio', en: 'See the river map' })}</a></p>
    </div>
  </header>
  <article class="placa-madeira aula-corpo">
    ${bi(m.titulo, 'h2', ' class="aula-missao"')}
${ideias}
    <section>
      ${bi({ pt: 'O que você pratica nesta missão', en: 'What you practise in this mission' }, 'h2')}
      <ol class="aula-pratica">
${pratica}
      </ol>
      ${bi({ pt: 'Cada passo tem retorno explicado e dicas em três degraus. Não precisa saber programar nem instalar nada.', en: 'Every step has explained feedback and hints in three steps. No programming or installation needed.' }, 'p', ' class="small"')}
    </section>
  </article>
  <nav class="aula-nav" aria-label="Outras aulas">
    ${ant ? `<a class="btn alt" href="../${ant.seo.slug}/">← ${bi(ant.titulo)}</a>` : '<span></span>'}
    <a class="btn alt" href="../">${bi({ pt: 'Todas as aulas', en: 'All lessons' })}</a>
    ${prox ? `<a class="btn alt" href="../${prox.seo.slug}/">${bi(prox.titulo)} →</a>` : '<span></span>'}
  </nav>
</main>
` + rodape('../../');
}

// ---------- lista de aulas ----------
function listaAulas(prefixo) {
  return mapa.mundos.map(mu => `    <li class="aulas-mundo">
      <span class="aulas-ilha" aria-hidden="true">${ilhaSVG(mu.n, prefixo === 'aulas/' ? '' : '../')}</span>
      <div>${bi(nomeMundo(mu), 'h2')}${bi(mu.competencia, 'p')}
        <ul>${mu.missoes.map(id => `<li><a href="${prefixo}${missoes[id].seo.slug}/">${bi(missoes[id].seo.titulo)}</a></li>`).join('')}</ul></div>
    </li>`).join('\n');
}
function paginaIndice() {
  const url = `${SITE}aulas/`;
  const ld = { '@context': 'https://schema.org', '@type': 'ItemList', name: 'Aulas de engenharia de dados · Beaver.flow', url,
    itemListElement: ordem.map((id, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}aulas/${missoes[id].seo.slug}/`, name: missoes[id].seo.titulo.pt })) };
  return cabeca({ titulo: 'Aulas de engenharia de dados grátis · Beaver.flow', descricao: 'Todas as aulas do Beaver.flow: fontes e ingestão, ETL e ELT, data lake e warehouse, camadas Bronze, Silver e Gold, qualidade, orquestração, streaming, partições, linhagem, custo e governança.', url, nivel: '../', tipo: 'website', ld }) + `<main id="principal" class="aula wrap">
  <header class="aula-cab sem-ilha"><div>
    <p class="placa-sobre">Beaver.flow</p>
    ${bi({ pt: 'Aulas de engenharia de dados', en: 'Data engineering lessons' }, 'h1')}
    ${bi({ pt: 'Uma aula por missão, ilha por ilha, da nascente ao delta. Cada uma abre direto no jogo.', en: 'One lesson per mission, island by island, from source to delta. Each one opens straight in the game.' }, 'p', ' class="lead"')}
    <p class="acoes"><a class="btn grande" href="../">${bi({ pt: 'Jogar do começo', en: 'Play from the start' })}</a></p>
  </div></header>
  <ol class="aulas-lista">
${listaAulas('')}
  </ol>
</main>
` + rodape('../');
}

// ---------- raiz: dados estruturados e resumo sem JavaScript ----------
const ldRaiz = { '@context': 'https://schema.org', '@type': 'Course', name: 'Curso de engenharia de dados grátis e jogando · Beaver.flow',
  description: 'Aprenda engenharia de dados do zero jogando: fontes e ingestão, ETL e ELT, reservatórios, camadas Bronze, Silver e Gold, qualidade, orquestração, streaming, escala, linhagem, custo e governança, em 10 mundos e um projeto final.',
  url: SITE, inLanguage: ['pt-BR', 'en'], isAccessibleForFree: true, educationalLevel: 'Iniciante',
  teaches: ['engenharia de dados', 'ingestão de dados', 'ETL e ELT', 'data lake e data warehouse', 'arquitetura medalhão', 'qualidade de dados', 'orquestração (DAG)', 'streaming', 'particionamento', 'linhagem de dados', 'governança de dados'],
  image: `${SITE}img/og-beaver-flow.png`, provider: curso.provider, author: { '@type': 'Person', name: 'Yury Cavalcante', url: 'https://yucavalcante.com/' },
  offers: { '@type': 'Offer', price: 0, priceCurrency: 'BRL', category: 'Free' },
  hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online', courseWorkload: 'PT5H' },
  syllabusSections: mapa.mundos.map(mu => ({ '@type': 'Syllabus', name: nomeMundo(mu).pt, description: mu.missoes.map(id => missoes[id].seo.titulo.pt).join('; ') })) };
const conteudoRaiz = `<main id="principal" class="aula wrap seo-estatico">
  <h1>Beaver.flow · engenharia de dados grátis, jogando</h1>
  <p class="lead">Com o castor Beaver, você constrói canais, reservatórios e estações para os dados de uma comunidade ribeirinha: 10 mundos e um projeto final, do zero, sem instalar nada. O jogo precisa de JavaScript; as aulas abaixo funcionam em qualquer navegador.</p>
  <ol class="aulas-lista">
${listaAulas('aulas/')}
  </ol>
</main>`;

for (const id of ordem) gravar(`aulas/${missoes[id].seo.slug}/index.html`, paginaAula(id));
gravar('aulas/index.html', paginaIndice());
const idx = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
gravar('index.html', trocarEntre(trocarEntre(idx, 'ld', `<script type="application/ld+json">\n${JSON.stringify(ldRaiz, null, 2)}\n</script>`), 'conteudo', conteudoRaiz));
const urls = ['', 'ementa/', 'aulas/', ...ordem.map(id => `aulas/${missoes[id].seo.slug}/`)];
gravar('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${HOJE}</lastmod></url>`).join('\n')}\n</urlset>\n`);
gravar('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);

if (verificar) {
  if (pendencias.length) { console.error('Páginas desatualizadas (rode node ferramentas/gerar_paginas.mjs):\n  ' + pendencias.join('\n  ')); process.exit(1); }
  console.log(`páginas em dia: ${ordem.length} aulas, índice, raiz, sitemap`);
}
