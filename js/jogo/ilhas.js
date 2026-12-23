// Beaver.flow: as ilhas do mapa. Cada mundo é uma ilha-diorama no rio com a sua construção (nascente, canal,
// reservatórios, tonéis, peneira, torre do relógio, roda-d'água, silos, mirante, nuvem e a barragem).
// As ilhas são imagens 3D geradas por ferramentas/arte/ (img/maquete/ilha-1 a ilha-11); aqui entram a água em volta
// e o movimento. raiz = caminho até a pasta do jogo, para as páginas de aula.
export function ilhaSVG(n, raiz = '') {
  const arte = typeof n === 'string' ? n : `ilha-${n}`; // texto = estação da Grande Represa
  return `<svg viewBox="0 0 260 175" class="ilha-svg" aria-hidden="true" focusable="false">` +
    `<ellipse class="ondula" cx="130" cy="124" rx="122" ry="43" fill="#77B3C7" opacity=".4"/>` +
    `<ellipse class="ondula lenta" cx="130" cy="122" rx="109" ry="37" fill="none" stroke="#D8EEF4" stroke-width="1.8" stroke-dasharray="14 10" opacity=".9"/>` +
    `<g class="ilha-boia"><image href="${raiz}img/maquete/${arte}.webp" width="260" height="175"/></g></svg>`;
}

// O rio nasce na primeira ilha e passa por baixo das outras, com seixos e juncos nas margens
export function desenharRio(mapa, rio) {
  const ilhas = [...mapa.querySelectorAll('.ilha-arte')];
  if (!ilhas.length) return;
  const mb = mapa.getBoundingClientRect();
  const pts = ilhas.map(el => { const b = el.getBoundingClientRect(); return [b.left - mb.left + b.width / 2, b.top - mb.top + b.height * 0.72]; });
  const W = mapa.clientWidth, H = mapa.clientHeight;
  let d = `M${pts[0][0]},${pts[0][1]}`;
  for (let i = 1; i < pts.length; i++) { const [x0, y0] = pts[i - 1], [x1, y1] = pts[i], m = (y0 + y1) / 2; d += ` C${x0},${m} ${x1},${m} ${x1},${y1}`; }
  const feitas = mapa.querySelectorAll('.ilha.feito').length;
  rio.innerHTML = `<svg width="${W}" height="${H}" viewBox="0 0 ${W} ${H}"><defs><pattern id="p-agua" width="480" height="200" patternUnits="userSpaceOnUse"><image href="img/maquete/agua.webp" width="480" height="200" preserveAspectRatio="none"/></pattern></defs>` +
    `<path class="rio-margem" d="${d}"/><path class="rio-raso" d="${d}"/><path class="rio-agua" d="${d}" stroke="url(#p-agua)"/><path class="rio-brilho" d="${d}"/><path class="rio-brilho b2" d="${d}"/><g class="rio-beira"></g></svg>`;
  // beira: posições sorteadas sempre iguais (sem Math.random), para o mapa não mudar a cada visita
  const linha = rio.querySelector('.rio-agua'), total = linha.getTotalLength(), beira = [];
  for (let s = 60, k = 1; s < total - 20; s += 34, k++) {
    const r = Math.abs(Math.sin(k * 12.9898) * 43758.5453) % 1, lado = k % 2 ? 1 : -1;
    const a = linha.getPointAtLength(s), b = linha.getPointAtLength(s + 2), n = Math.hypot(b.x - a.x, b.y - a.y) || 1;
    const dist = lado * (36 + r * 9), x = Math.round(a.x - (b.y - a.y) / n * dist), y = Math.round(a.y + (b.x - a.x) / n * dist), t = 4 + r * 6;
    if (k % 5 === 0) beira.push(`<path class="junco-r" d="M${x - 5},${y + 4}q-3,-14 -6,-22M${x},${y + 5}q0,-18 1,-30M${x + 5},${y + 4}q2,-12 7,-20"/><path class="junco-e" d="M${x + 1},${y - 24}v-10M${x - 11},${y - 17}l-2,-8"/>`);
    else beira.push(`<ellipse cx="${x}" cy="${y + 2}" rx="${t + 1}" ry="${t * 0.62}" fill="#1E3530" opacity=".18"/><ellipse cx="${x}" cy="${y}" rx="${t}" ry="${t * 0.66}" fill="${['#A3A79B', '#8B938B', '#C2BEAC'][k % 3]}"/><ellipse cx="${x - t * 0.25}" cy="${y - t * 0.2}" rx="${t * 0.5}" ry="${t * 0.26}" fill="#fff" opacity=".35"/>`);
  }
  rio.querySelector('.rio-beira').innerHTML = beira.join('');
  rio.dataset.feitas = String(feitas);
}
