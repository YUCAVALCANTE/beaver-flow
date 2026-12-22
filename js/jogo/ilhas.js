// Beaver.flow: as ilhas do mapa. Cada mundo é uma ilha-diorama no rio com a sua construção
// (nascente, canal, reservatório, camadas, comporta, torre do relógio, roda d'água, silos, mirante, nuvem e a barragem).
// Tudo é SVG gerado aqui, sem estilo inline (CSP). As classes .gira, .balanca, .pisca e .ondula são animadas no CSS.
const f = n => Math.round(n * 10) / 10;
const pts = l => l.map(q => `${f(q[0])},${f(q[1])}`).join(' ');
const poly = (l, cor, extra = '') => `<polygon points="${pts(l)}" fill="${cor}"${extra}/>`;

// Caixa isométrica com centro da base em (x, y): a = meia-largura no eixo U, b = no eixo V
function caixa(x, y, a, b, alt, topo, esq, dir) {
  const W = [x - a - b, y - a / 2 + b / 2], S = [x + a - b, y + a / 2 + b / 2], E = [x + a + b, y + a / 2 - b / 2], N = [x - a + b, y - a / 2 - b / 2];
  const up = q => [q[0], q[1] - alt];
  return poly([W, S, up(S), up(W)], esq) + poly([S, E, up(E), up(S)], dir) + poly([up(N), up(E), up(S), up(W)], topo);
}
// Telhado de duas águas sobre uma caixa
function telhado(x, y, a, b, alt, sobe, cor1, cor2) {
  const t = alt, W = [x - a - b - 3, y - a / 2 + b / 2 - t + 1.5], S = [x + a - b + 3, y + a / 2 + b / 2 - t + 1.5], E = [x + a + b + 3, y + a / 2 - b / 2 - t], N = [x - a + b - 3, y - a / 2 - b / 2 - t];
  const m1 = [(W[0] + N[0]) / 2, (W[1] + N[1]) / 2 - sobe], m2 = [(S[0] + E[0]) / 2, (S[1] + E[1]) / 2 - sobe];
  return poly([W, S, m2, m1], cor1) + poly([S, E, m2], cor2);
}
// Cilindro em pé (tanque, silo)
function cil(x, y, r, alt, topo, lado, aro = '#5E4227') {
  const ry = r / 2;
  return `<path d="M${f(x - r)},${f(y - alt)} V${f(y)} A${r},${ry} 0 0 0 ${f(x + r)},${f(y)} V${f(y - alt)} Z" fill="${lado}"/>` +
    `<path d="M${f(x - r)},${f(y)} A${r},${ry} 0 0 0 ${f(x + r)},${f(y)}" fill="none" stroke="${aro}" stroke-width="1.2" opacity=".5"/>` +
    `<ellipse cx="${f(x)}" cy="${f(y - alt)}" rx="${r}" ry="${ry}" fill="${topo}" stroke="${aro}" stroke-width="1.4"/>`;
}
const sombra = (x, y, rx, ry = rx / 3) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${rx}" ry="${f(ry)}" fill="#1E3530" opacity=".2"/>`;
function pinheiro(x, y, s = 1) {
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})">${sombra(3, 1, 11, 4)}<rect x="-1.6" y="-8" width="3.2" height="9" fill="#6E4E2C"/>` +
    `<path d="M0,-34 L11,-14 H-11 Z" fill="#3F6343"/><path d="M0,-27 L13,-6 H-13 Z" fill="#4F7653"/><path d="M0,-34 L11,-14 H2 Z M0,-27 L13,-6 H3 Z" fill="#29463F" opacity=".35"/></g>`;
}
function copa(x, y, s = 1) {
  return `<g transform="translate(${f(x)},${f(y)}) scale(${s})">${sombra(3, 1, 12, 4)}<rect x="-1.8" y="-10" width="3.6" height="11" fill="#6E4E2C"/>` +
    `<circle cx="0" cy="-18" r="11" fill="#4F7653"/><circle cx="-5" cy="-21" r="6" fill="#638E65"/><circle cx="5" cy="-13" r="6" fill="#3F6343" opacity=".7"/></g>`;
}
const tufo = (x, y) => `<path d="M${f(x - 4)},${f(y)} q2,-6 3,-1 q1,-7 2,0 q2,-5 3,1" fill="none" stroke="#3F6343" stroke-width="1.4" stroke-linecap="round"/>`;
const pedra = (x, y, r = 5) => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${r}" ry="${f(r * 0.62)}" fill="#8C958F"/><ellipse cx="${f(x - r * 0.25)}" cy="${f(y - r * 0.2)}" rx="${f(r * 0.5)}" ry="${f(r * 0.3)}" fill="#B6BDB7"/>`;

// A ilha: anel de água, terra em estratos e o topo de grama
function base(seed) {
  const g = seed % 2 ? '#6E9A6F' : '#638E65';
  return `<ellipse class="ondula" cx="130" cy="130" rx="122" ry="40" fill="#77B3C7" opacity=".35"/>` +
    `<ellipse cx="130" cy="128" rx="108" ry="33" fill="none" stroke="#D8EEF4" stroke-width="1.5" stroke-dasharray="14 10" opacity=".8"/>` +
    `<ellipse cx="130" cy="113" rx="94" ry="42" fill="#76552F"/>` +
    `<path d="M38,104 C60,128 200,128 222,104" fill="none" stroke="#946B3F" stroke-width="5" opacity=".7"/>` +
    `<path d="M40,96 C64,120 196,120 220,96" fill="none" stroke="#A77B4C" stroke-width="4" opacity=".7"/>` +
    `<ellipse cx="130" cy="92" rx="96" ry="44" fill="${g}"/>` +
    `<ellipse cx="116" cy="84" rx="66" ry="26" fill="#FFFFFF" opacity=".08"/>` +
    `<ellipse cx="130" cy="92" rx="96" ry="44" fill="none" stroke="#3F6343" stroke-width="1.5" opacity=".5"/>`;
}

// ---------- construções de cada mundo ----------
const PROPS = {
  1: () => // nascente: rochas, água que brota e cai num poço; medidor com luz
    sombra(122, 98, 36, 10) + pedra(100, 90, 12) + pedra(122, 80, 15) + pedra(140, 92, 10) +
    `<path d="M124,66 C126,58 120,52 118,58" fill="none" stroke="#D8EEF4" stroke-width="3" stroke-linecap="round"/>` +
    `<ellipse cx="128" cy="104" rx="24" ry="8" fill="#5A97AC"/><ellipse cx="128" cy="103" rx="18" ry="5" fill="#77B3C7"/>` +
    `<path class="ondula" d="M120,68 C124,80 126,92 127,100" fill="none" stroke="#77B3C7" stroke-width="4" stroke-linecap="round"/>` +
    `<path d="M121,72 C124,82 125,90 126,98" fill="none" stroke="#E4F3F7" stroke-width="1.5" stroke-linecap="round" opacity=".9"/>` +
    `<rect x="168" y="70" width="4" height="26" fill="#6E4E2C"/><rect x="162" y="62" width="16" height="12" rx="2" fill="#29463F"/>` +
    `<circle class="pisca" cx="170" cy="68" r="3" fill="#9CE0F2"/>` + caixa(76, 104, 9, 3, 4, '#B98A57', '#946B3F', '#7E5A33'),
  2: () => // canal com três comportas: E, T, L
    sombra(130, 100, 64, 14) + caixa(130, 96, 58, 8, 7, '#77B3C7', '#946B3F', '#7E5A33') +
    `<path class="ondula" d="M86,74 L174,118" stroke="#E4F3F7" stroke-width="1.5" stroke-dasharray="6 7"/>` +
    [[96, 79, '#B5783F', 'E'], [130, 96, '#2E6B4F', 'T'], [164, 113, '#316A7D', 'L']].map(([x, y, c, l]) =>
      `<rect x="${x - 15}" y="${y - 22}" width="3" height="20" fill="#5E4227"/><rect x="${x + 12}" y="${y - 22}" width="3" height="20" fill="#5E4227"/>` +
      `<rect x="${x - 15}" y="${y - 25}" width="30" height="4" rx="1" fill="#6E4E2C"/><g class="balanca"><rect x="${x - 7}" y="${y - 40}" width="14" height="14" rx="3" fill="${c}"/>` +
      `<text x="${x}" y="${y - 29.5}" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="10" fill="#F1EEE1">${l}</text></g>`).join(''),
  3: () => // lago, armazém e a casa sobre palafitas (lakehouse)
    `<ellipse cx="94" cy="96" rx="34" ry="13" fill="#5A97AC"/><ellipse class="ondula" cx="92" cy="94" rx="26" ry="9" fill="#77B3C7"/>` +
    sombra(166, 96, 24, 8) + caixa(166, 92, 14, 12, 20, '#E8E2D0', '#B9AE92', '#9C9277') + telhado(166, 92, 14, 12, 20, 9, '#8A6236', '#6E4E2C') +
    `<rect x="160" y="86" width="5" height="9" fill="#4A331D"/>` +
    `<g><rect x="104" y="78" width="2" height="16" fill="#5E4227"/><rect x="120" y="76" width="2" height="16" fill="#5E4227"/></g>` +
    caixa(113, 74, 8, 6, 12, '#B98A57', '#A57A48', '#7E5A33') + telhado(113, 74, 8, 6, 12, 7, '#4F7653', '#3F6343'),
  4: () => // três tanques em degraus: Bronze, Silver, Gold, ligados por canos
    sombra(130, 102, 70, 14) +
    `<path d="M96,82 H128 M134,90 H164" stroke="#5E4227" stroke-width="4" stroke-linecap="round"/>` +
    cil(84, 102, 18, 22, '#D9A066', '#B5783F', '#6E4E2C') + cil(130, 98, 18, 32, '#C9D8DC', '#A9BCC2', '#5E6E72') + cil(176, 94, 18, 42, '#F2CF6B', '#E0B243', '#8A6A1E') +
    `<ellipse class="ondula" cx="84" cy="80" rx="12" ry="4" fill="#8C6B4E" opacity=".7"/><ellipse class="ondula" cx="130" cy="66" rx="12" ry="4" fill="#77B3C7"/><ellipse class="ondula" cx="176" cy="52" rx="12" ry="4" fill="#9CE0F2"/>`,
  5: () => // comporta de qualidade com peneira e a caixa de rejeitados
    sombra(124, 102, 56, 12) + caixa(124, 98, 48, 7, 6, '#77B3C7', '#946B3F', '#7E5A33') +
    `<rect x="108" y="58" width="4" height="40" fill="#5E4227"/><rect x="140" y="72" width="4" height="40" fill="#5E4227"/>` +
    `<path d="M108,60 L144,76" stroke="#5E4227" stroke-width="5" stroke-linecap="round"/>` +
    `<g class="balanca"><path d="M112,66 L140,79 L140,98 L112,85 Z" fill="#E8E2D0" stroke="#6E4E2C" stroke-width="1.5"/>` +
    `<path d="M116,70 V87 M122,72 V90 M128,75 V93 M134,78 V96 M112,74 L140,87 M112,80 L140,93" stroke="#8A6236" stroke-width=".8"/></g>` +
    cil(184, 108, 11, 14, '#B5543C', '#8E3E2A', '#5E2A1C') + `<path d="M178,92 l5,4 8,-9" stroke="#F1EEE1" stroke-width="0" fill="none"/>` +
    `<rect x="60" y="78" width="3" height="16" fill="#6E4E2C"/><rect x="52" y="68" width="20" height="13" rx="2" fill="#F1EEE1" stroke="#29463F" stroke-width="1.5"/><path d="M56,75 l3,3 6,-6" stroke="#3E7F95" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
  6: () => // torre do relógio do orquestrador
    sombra(132, 104, 28, 9) + caixa(132, 100, 13, 13, 46, '#B98A57', '#A57A48', '#7E5A33') + telhado(132, 100, 13, 13, 46, 18, '#29463F', '#1E3530') +
    `<circle cx="146" cy="74" r="8.5" fill="#F1EEE1" stroke="#4A331D" stroke-width="2"/><g class="gira-lento"><path d="M146,74 V68" stroke="#29463F" stroke-width="1.8" stroke-linecap="round"/></g><path d="M146,74 L150,76" stroke="#B5543C" stroke-width="1.6" stroke-linecap="round"/>` +
    `<rect x="120" y="88" width="6" height="10" fill="#4A331D"/>` +
    `<path d="M72,108 C86,96 100,104 114,96" fill="none" stroke="#E0B243" stroke-width="2.4" stroke-dasharray="1 6" stroke-linecap="round"/>` +
    [[70, 110], [178, 98], [192, 110]].map(([x, y]) => caixa(x, y, 6, 6, 9, '#E8E2D0', '#B9AE92', '#9C9277')).join(''),
  7: () => // roda d'água na correnteza e um balde de lote
    sombra(120, 104, 60, 12) + `<path d="M64,104 C96,86 140,110 196,86" fill="none" stroke="#5A97AC" stroke-width="14" stroke-linecap="round"/>` +
    `<path class="ondula" d="M70,102 C98,88 140,110 190,88" fill="none" stroke="#E4F3F7" stroke-width="1.6" stroke-dasharray="7 8"/>` +
    `<rect x="108" y="66" width="5" height="34" fill="#5E4227"/>` +
    `<g class="gira" transform="translate(128,80)"><g><circle r="22" fill="none" stroke="#6E4E2C" stroke-width="4"/>` +
    [0, 45, 90, 135].map(a => `<path d="M0,0 L${f(22 * Math.cos(a * Math.PI / 180))},${f(22 * Math.sin(a * Math.PI / 180))} M0,0 L${f(-22 * Math.cos(a * Math.PI / 180))},${f(-22 * Math.sin(a * Math.PI / 180))}" stroke="#8A6236" stroke-width="2.5"/>`).join('') +
    [0, 45, 90, 135, 180, 225, 270, 315].map(a => `<rect x="-3" y="-27" width="6" height="8" fill="#B98A57" transform="rotate(${a})"/>`).join('') +
    `<circle r="4" fill="#E0B243" stroke="#5E4227" stroke-width="1.5"/></g></g>` +
    cil(184, 106, 10, 14, '#77B3C7', '#8A6236') + `<path d="M174,92 Q184,82 194,92" fill="none" stroke="#5E4227" stroke-width="1.6"/>`,
  8: () => // silos em paralelo (partições), um deles sobrecarregado
    sombra(130, 104, 74, 14) + [[70, 96, 26], [100, 104, 26], [130, 96, 26], [160, 104, 26], [190, 96, 46]].map(([x, y, a], i) =>
      cil(x, y, 12, a, i === 4 ? '#E8A77A' : '#E8E2D0', i === 4 ? '#B5543C' : '#B9AE92', '#6E4E2C') +
      `<path d="M${x - 12},${y - a * 0.5} A12,6 0 0 0 ${x + 12},${y - a * 0.5}" fill="none" stroke="#6E4E2C" stroke-width="1" opacity=".5"/>`).join('') +
    `<path d="M60,120 H200" stroke="#5E4227" stroke-width="0"/>`,
  9: () => // mirante da linhagem com luneta e trilha de pegadas
    sombra(150, 102, 26, 8) + `<g><rect x="138" y="58" width="4" height="46" fill="#5E4227"/><rect x="160" y="58" width="4" height="46" fill="#5E4227"/>` +
    `<path d="M140,96 L162,70 M162,96 L140,70" stroke="#6E4E2C" stroke-width="2"/></g>` +
    caixa(151, 64, 13, 9, 8, '#B98A57', '#A57A48', '#7E5A33') + telhado(151, 64, 13, 9, 8, 10, '#B5543C', '#8E3E2A') +
    `<g class="balanca"><rect x="160" y="38" width="20" height="5" rx="2" fill="#29463F" transform="rotate(-18 160 40)"/></g>` +
    [[70, 104], [82, 98], [94, 104], [106, 97], [118, 102]].map(([x, y]) => `<ellipse cx="${x}" cy="${y}" rx="3" ry="1.8" fill="#4A331D" opacity=".6"/>`).join('') +
    `<circle class="pisca" cx="70" cy="104" r="5" fill="none" stroke="#E0B243" stroke-width="2"/>`,
  10: () => // nuvem sobre a torre, com moeda (custo) e cadeado (governança)
    sombra(124, 104, 30, 9) + caixa(124, 100, 12, 12, 30, '#E8E2D0', '#B9AE92', '#9C9277') + telhado(124, 100, 12, 12, 30, 12, '#316A7D', '#245160') +
    `<rect x="114" y="88" width="6" height="9" fill="#4A331D"/>` +
    `<g class="flutua-ilha"><ellipse cx="128" cy="30" rx="30" ry="11" fill="#FFFFFF"/><ellipse cx="114" cy="24" rx="14" ry="11" fill="#FFFFFF"/><ellipse cx="136" cy="20" rx="17" ry="13" fill="#FFFFFF"/>` +
    `<path d="M120,42 v10 M128,42 v14 M136,42 v8" stroke="#77B3C7" stroke-width="2" stroke-linecap="round" stroke-dasharray="2 4"/></g>` +
    `<circle cx="176" cy="92" r="9" fill="#E0B243" stroke="#8A6A1E" stroke-width="2"/><text x="176" y="96" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="700" font-size="10" fill="#6B4E12">$</text>` +
    `<rect x="70" y="92" width="14" height="11" rx="2" fill="#29463F"/><path d="M73,92 v-4 a4,4 0 0 1 8,0 v4" fill="none" stroke="#29463F" stroke-width="2.2"/>`,
  11: () => // a barragem completa e a toca do castor
    sombra(130, 108, 80, 14) +
    Array.from({ length: 9 }, (_, i) => { const x = 62 + i * 17, y = 100 - i * 1.2; return `<rect x="${x}" y="${y - 16}" width="16" height="18" rx="7" fill="${i % 2 ? '#946B3F' : '#A9763F'}"/><ellipse cx="${x + 8}" cy="${y - 16}" rx="7" ry="3" fill="#E7C894"/>`; }).join('') +
    `<path d="M60,92 H214" stroke="#6E4E2C" stroke-width="2" opacity=".6"/>` +
    `<path d="M150,82 C150,52 196,52 196,82 Z" fill="#7B5229"/>` +
    Array.from({ length: 7 }, (_, i) => `<path d="M${152 + i * 6},${80 - (i % 3) * 3} L${160 + i * 5},${56 + (i % 2) * 6}" stroke="#5E4227" stroke-width="2.2" stroke-linecap="round"/>`).join('') +
    `<path d="M166,82 a7,7 0 0 1 14,0 Z" fill="#2B1F17"/>` +
    `<rect x="203" y="40" width="2.5" height="44" fill="#5E4227"/><path class="balanca" d="M205.5,40 L226,46 L205.5,52 Z" fill="#E0B243"/>`,
};

// Árvores e tufos espalhados diferentes em cada ilha (sem cobrir a construção)
const ENFEITES = {
  1: () => pinheiro(64, 92, 0.9) + copa(196, 104, 0.8) + tufo(150, 116) + tufo(88, 112),
  2: () => pinheiro(66, 104, 0.8) + copa(198, 80, 0.8) + tufo(118, 116) + tufo(176, 76),
  3: () => pinheiro(150, 70, 0.8) + copa(204, 108, 0.75) + tufo(60, 104) + tufo(140, 116),
  4: () => pinheiro(214, 104, 0.8) + tufo(108, 118) + tufo(150, 116) + tufo(60, 100),
  5: () => pinheiro(204, 84, 0.85) + copa(78, 112, 0.7) + tufo(160, 118) + tufo(100, 70),
  6: () => pinheiro(92, 82, 0.9) + copa(168, 76, 0.75) + tufo(110, 118) + tufo(160, 116),
  7: () => pinheiro(76, 82, 0.85) + copa(210, 104, 0.7) + tufo(150, 70) + tufo(160, 118),
  8: () => pinheiro(214, 118, 0.7) + tufo(84, 74) + tufo(150, 74) + tufo(60, 112),
  9: () => pinheiro(196, 100, 0.9) + copa(96, 80, 0.8) + tufo(120, 118) + tufo(176, 116),
  10: () => pinheiro(200, 80, 0.85) + copa(66, 108, 0.7) + tufo(150, 118) + tufo(100, 76),
  11: () => pinheiro(66, 78, 0.85) + copa(110, 70, 0.75) + tufo(130, 118) + tufo(90, 118),
};

export function ilhaSVG(n) {
  return `<svg viewBox="0 0 260 175" class="ilha-svg" aria-hidden="true" focusable="false">` +
    `<g class="ilha-boia">${base(n)}${(ENFEITES[n] || (() => ''))()}${(PROPS[n] || (() => ''))()}</g></svg>`;
}
