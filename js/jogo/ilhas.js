// Beaver.flow: as ilhas do mapa. Cada mundo é uma ilha-diorama no rio com a sua construção (nascente, canal,
// reservatórios, tonéis, peneira, torre do relógio, roda-d'água, silos, mirante, nuvem e a barragem).
// As ilhas são imagens 3D geradas por ferramentas/arte/ (img/maquete/ilha-1 a ilha-11); aqui entram a água em volta
// e o movimento. raiz = caminho até a pasta do jogo, para as páginas de aula.
export function ilhaSVG(n, raiz = '') {
  return `<svg viewBox="0 0 260 175" class="ilha-svg" aria-hidden="true" focusable="false">` +
    `<ellipse class="ondula" cx="130" cy="124" rx="122" ry="43" fill="#77B3C7" opacity=".4"/>` +
    `<ellipse class="ondula lenta" cx="130" cy="122" rx="109" ry="37" fill="none" stroke="#D8EEF4" stroke-width="1.8" stroke-dasharray="14 10" opacity=".9"/>` +
    `<g class="ilha-boia"><image href="${raiz}img/maquete/ilha-${n}.webp" width="260" height="175"/></g></svg>`;
}
