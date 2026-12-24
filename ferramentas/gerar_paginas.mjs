// Beaver.flow: gera as páginas estáticas de SEO a partir do conteúdo (padrão docs/seo-dos-jogos.md do hub).
//  - aulas/<slug>/index.html: uma aula por missão (as ideias, o que se pratica e o botão de jogar);
//  - aulas/<slug>/index.html também para as missões do nível avançado (conteudo/avancado/), sem o código das soluções;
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
import { AVANCADAS, ESTACOES } from '../conteudo/avancado/indice.js';

const RAIZ = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const SITE = 'https://yucavalcante.com/beaver-flow/';
const HOJE = process.env.DATA_SITEMAP || '2026-12-23';
const verificar = process.argv.includes('--verificar');
const ler = p => JSON.parse(fs.readFileSync(path.join(RAIZ, p), 'utf8'));
const mapa = ler('conteudo/mundos.json');
const ordem = mapa.mundos.flatMap(m => m.missoes);
const missoes = Object.fromEntries(ordem.map(id => [id, ler(`conteudo/missoes/${id}.json`)]));
const avancadas = await Promise.all(AVANCADAS.map(async a => ({ ...a, ...(await import(`../conteudo/avancado/${a.id}.js`)).default, passosTotal: a.passos })));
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

// ---------- uma página por missão avançada ----------
const bil = v => typeof v === 'object' && v ? v : { pt: String(v ?? ''), en: String(v ?? '') };
const rotulo = (pt, en, n) => ` aria-label="${pt} ${n}" data-aria-pt="${pt} ${n}" data-aria-en="${en} ${n}"`;
const extraAula = (x, n) => x.codigo ? `        <pre class="codigo" tabindex="0" role="region"${rotulo('Exemplo de código', 'Code example', n)}>${bi(bil(x.codigo), 'code')}</pre>${x.legenda ? `\n        ${bi(x.legenda, 'p', ' class="small"')}` : ''}`
  : x.tabela ? `        <div class="tabela-rolagem" tabindex="0" role="region"${rotulo('Tabela', 'Table', n)}><table class="tabela"><thead><tr>${x.tabela.colunas.map(c => bi(bil(c), 'th', ' scope="col"')).join('')}</tr></thead><tbody>${x.tabela.linhas.map(l => `<tr>${l.map(v => bi(bil(v), 'td')).join('')}</tr>`).join('')}</tbody></table></div>${x.legenda ? `\n        ${bi(x.legenda, 'p', ' class="small"')}` : ''}`
    : `        ${bi(x, 'p')}`;
function paginaAvancada(m, i) {
  const s = m.seo, url = `${SITE}aulas/${s.slug}/`, est = ESTACOES.find(e => e.id === m.estacao), ant = avancadas[i - 1], prox = avancadas[i + 1], abre = mapa.mundos.find(x => x.n === m.mundo);
  let n = 0; // os exemplos numerados têm nomes diferentes para quem usa leitor de tela
  const ideias = m.passos.filter(p => p.tipo === 'ideia').map(p => `      <section class="aula-ideia">
        ${bi(p.titulo, 'h2')}
        ${bi(p.texto, 'p')}
${p.figura ? `        <ol class="figura-canal">${p.figura.map(f => `<li class="fig-estacao"><span class="fig-txt">${bi(f.t)}</span></li>`).join('')}</ol>\n` : ''}${(p.mais || []).map(x => extraAula(x, ++n) + '\n').join('')}      </section>`).join('\n');
  const pratica = m.passos.filter(p => !['fala', 'ideia'].includes(p.tipo)).map(p => `        <li>${p.transf ? `<b>${bi({ pt: 'Quase sem ajuda:', en: 'With almost no help:' })}</b> ` : ''}${bi({ pt: p.pergunta.pt.replace(/`/g, ''), en: p.pergunta.en.replace(/`/g, '') })}</li>`).join('\n');
  const ld = { '@context': 'https://schema.org', '@type': 'LearningResource', name: s.titulo.pt, description: m.resumo.pt, url, inLanguage: ['pt-BR', 'en'], isAccessibleForFree: true,
    educationalLevel: 'Avançado', learningResourceType: 'Exercício interativo', image: `${SITE}img/og-beaver-flow.png`, isPartOf: curso };
  const lugar = { pt: `Nível avançado · ${est.nome.pt}`, en: `Advanced level · ${est.nome.en}` }, porta = nomeMundo(abre);
  return cabeca({ titulo: `${s.titulo.pt} · Beaver.flow`, descricao: m.resumo.pt, url, nivel: '../../', ld }) + `<main id="principal" class="aula wrap">
  <header class="aula-cab">
    <div class="aula-ilha" aria-hidden="true">${ilhaSVG(est.arte, '../../')}</div>
    <div>
      <p class="placa-sobre">${bi(lugar)}</p>
      ${bi(s.titulo, 'h1')}
      ${bi(m.resumo, 'p', ' class="lead"')}
      <p class="acoes"><a class="btn grande" href="../../#/avancada/${m.id}">${bi({ pt: 'Jogar esta missão', en: 'Play this mission' })}</a> <a class="btn alt" href="../../#/represa">${bi({ pt: 'Ver a Grande Represa', en: 'See the Great Dam' })}</a></p>
      ${bi({ pt: `No jogo, esta missão abre quando você conclui: ${porta.pt}. Quem já terminou o curso encontra tudo aberto.`, en: `In the game, this mission opens when you complete: ${porta.en}. If you have finished the course, everything is open.` }, 'p', ' class="small"')}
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
      ${bi({ pt: 'O código roda no seu navegador, sem instalar nada, e é conferido pelo que faz: carga repetida, dado atrasado, defeito e queda no meio. É preciso saber SQL básico (SELECT, JOIN e GROUP BY), que se aprende no Mole.sql.', en: 'The code runs in your browser, with nothing to install, and is checked by what it does: repeated loads, late data, defects and crashes halfway. You need basic SQL (SELECT, JOIN and GROUP BY), which Mole.sql teaches.' }, 'p', ' class="small"')}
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
const listaAvancadas = prefixo => ESTACOES.map(e => `    <li class="aulas-mundo">
      <span class="aulas-ilha" aria-hidden="true">${ilhaSVG(e.arte, prefixo === 'aulas/' ? '' : '../')}</span>
      <div>${bi(e.nome, 'h3')}${bi(e.tema, 'p')}
        <ul>${avancadas.filter(m => m.estacao === e.id).map(m => `<li><a href="${prefixo}${m.seo.slug}/">${bi(m.seo.titulo)}</a></li>`).join('')}</ul></div>
    </li>`).join('\n');
const tituloAvancado = `${bi({ pt: `Nível avançado: a Grande Represa (${AVANCADAS.length} missões)`, en: `Advanced level: the Great Dam (${AVANCADAS.length} missions)` }, 'h2', ' class="aulas-avancado"')}
  ${bi({ pt: 'Rio abaixo do curso, com código de verdade: SQL no navegador, modelos no estilo dbt e DAGs do Airflow.', en: 'Downriver from the course, with real code: SQL in the browser, dbt-style models and Airflow DAGs.' }, 'p', ' class="lead"')}`;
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
    itemListElement: [...ordem.map(id => missoes[id]), ...avancadas].map((m, i) => ({ '@type': 'ListItem', position: i + 1, url: `${SITE}aulas/${m.seo.slug}/`, name: m.seo.titulo.pt })) };
  return cabeca({ titulo: 'Aulas de engenharia de dados grátis · Beaver.flow', descricao: 'Todas as aulas do Beaver.flow: fontes e ingestão, ETL e ELT, data lake e warehouse, camadas Bronze, Silver e Gold, qualidade, orquestração, streaming, partições, linhagem, custo e governança. E 14 aulas avançadas: SCD tipo 2, CDC, dbt, Airflow e backfill.', url, nivel: '../', tipo: 'website', ld }) + `<main id="principal" class="aula wrap">
  <header class="aula-cab sem-ilha"><div>
    <p class="placa-sobre">Beaver.flow</p>
    ${bi({ pt: 'Aulas de engenharia de dados', en: 'Data engineering lessons' }, 'h1')}
    ${bi({ pt: 'Uma aula por missão, ilha por ilha, da nascente ao delta. Cada uma abre direto no jogo.', en: 'One lesson per mission, island by island, from source to delta. Each one opens straight in the game.' }, 'p', ' class="lead"')}
    <p class="acoes"><a class="btn grande" href="../">${bi({ pt: 'Jogar do começo', en: 'Play from the start' })}</a></p>
  </div></header>
  <ol class="aulas-lista">
${listaAulas('')}
  </ol>
  ${tituloAvancado}
  <ol class="aulas-lista">
${listaAvancadas('')}
  </ol>
</main>
` + rodape('../');
}

// ---------- raiz: dados estruturados e resumo sem JavaScript ----------
const ldRaiz = { '@context': 'https://schema.org', '@type': 'Course', name: 'Curso de engenharia de dados grátis e jogando · Beaver.flow',
  description: 'Aprenda engenharia de dados do zero jogando: fontes e ingestão, ETL e ELT, reservatórios, camadas Bronze, Silver e Gold, qualidade, orquestração, streaming, escala, linhagem, custo e governança, em 10 mundos e um projeto final. Depois, um nível avançado com 14 missões de código: carga incremental, SCD tipo 2, dbt, Airflow, streaming e custo.',
  url: SITE, inLanguage: ['pt-BR', 'en'], isAccessibleForFree: true, educationalLevel: 'Do iniciante ao avançado',
  teaches: ['engenharia de dados', 'ingestão de dados', 'ETL e ELT', 'data lake e data warehouse', 'arquitetura medalhão', 'qualidade de dados', 'orquestração (DAG)', 'streaming', 'particionamento', 'linhagem de dados', 'governança de dados', 'carga incremental', 'upsert e CDC', 'SCD tipo 2', 'backfill', 'dbt', 'Airflow'],
  image: `${SITE}img/og-beaver-flow.png`, provider: curso.provider, author: { '@type': 'Person', name: 'Yury Cavalcante', url: 'https://yucavalcante.com/' },
  offers: { '@type': 'Offer', price: 0, priceCurrency: 'BRL', category: 'Free' },
  hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online', courseWorkload: 'PT5H' },
  syllabusSections: [...mapa.mundos.map(mu => ({ '@type': 'Syllabus', name: nomeMundo(mu).pt, description: mu.missoes.map(id => missoes[id].seo.titulo.pt).join('; ') })),
    { '@type': 'Syllabus', name: 'Nível avançado: a Grande Represa', description: avancadas.map(m => m.titulo.pt).join('; ') }] };
const conteudoRaiz = `<main id="principal" class="aula wrap seo-estatico">
  <h1>Beaver.flow · engenharia de dados grátis, jogando</h1>
  <p class="lead">Com o castor Beaver, você constrói canais, reservatórios e estações para os dados de uma comunidade ribeirinha: 10 mundos e um projeto final, do zero, sem instalar nada. O jogo precisa de JavaScript; as aulas abaixo funcionam em qualquer navegador.</p>
  <ol class="aulas-lista">
${listaAulas('aulas/')}
  </ol>
  ${tituloAvancado}
  <ol class="aulas-lista">
${listaAvancadas('aulas/')}
  </ol>
</main>`;

for (const id of ordem) gravar(`aulas/${missoes[id].seo.slug}/index.html`, paginaAula(id));
avancadas.forEach((m, i) => gravar(`aulas/${m.seo.slug}/index.html`, paginaAvancada(m, i)));
gravar('aulas/index.html', paginaIndice());
const idx = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
gravar('index.html', trocarEntre(trocarEntre(idx, 'ld', `<script type="application/ld+json">\n${JSON.stringify(ldRaiz, null, 2)}\n</script>`), 'conteudo', conteudoRaiz));
const urls = ['', 'ementa/', 'aulas/', ...ordem.map(id => `aulas/${missoes[id].seo.slug}/`), ...avancadas.map(m => `aulas/${m.seo.slug}/`)];
gravar('sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.map(u => `  <url><loc>${SITE}${u}</loc><lastmod>${HOJE}</lastmod></url>`).join('\n')}\n</urlset>\n`);
gravar('robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}sitemap.xml\n`);

if (verificar) {
  if (pendencias.length) { console.error('Páginas desatualizadas (rode node ferramentas/gerar_paginas.mjs):\n  ' + pendencias.join('\n  ')); process.exit(1); }
  console.log(`páginas em dia: ${ordem.length} aulas + ${avancadas.length} avançadas, índice, raiz, sitemap`);
}
