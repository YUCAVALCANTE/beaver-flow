/* Arte do Beaver.flow em SVG gerado por código: o diorama do rio, o castor Beaver e os ícones.
   Projeção isométrica simples: p(u, v, h) leva um ponto do topo do diorama (u, v entre 0 e 1,
   h = altura) para a tela. Nada aqui usa estilo inline, por causa da CSP. */
"use strict";

(function () {
  var COR = {
    floresta: "#29463F", musgo: "#638E65", agua: "#77B3C7", madeira: "#B98A57", creme: "#F1EEE1",
    floresta2: "#1E3530", musgo2: "#4F7653", agua2: "#5A97AC", madeira2: "#946B3F", madeira3: "#6E4E2C",
    bronze: "#B5783F", silver: "#A9BCC2", gold: "#E0B243", cru: "#8C6B4E", espuma: "#D8EEF4"
  };

  var B = [400, 92], U = [300, 135], V = [-300, 135];
  function p(u, v, h) {
    return [B[0] + U[0] * u + V[0] * v, B[1] + U[1] * u + V[1] * v - (h || 0)];
  }
  function pts(lista) {
    return lista.map(function (q) { return q[0].toFixed(1) + "," + q[1].toFixed(1); }).join(" ");
  }
  function poly(lista, cor, extra) {
    return '<polygon points="' + pts(lista) + '" fill="' + cor + '"' + (extra || "") + "/>";
  }

  /* Curva suave (Catmull-Rom convertida em Bézier) passando pelos pontos da tela. */
  function curva(lista) {
    var d = "M" + lista[0][0].toFixed(1) + "," + lista[0][1].toFixed(1);
    for (var i = 0; i < lista.length - 1; i++) {
      var p0 = lista[i - 1] || lista[i], p1 = lista[i], p2 = lista[i + 1], p3 = lista[i + 2] || p2;
      var c1 = [p1[0] + (p2[0] - p0[0]) / 6, p1[1] + (p2[1] - p0[1]) / 6];
      var c2 = [p2[0] - (p3[0] - p1[0]) / 6, p2[1] - (p3[1] - p1[1]) / 6];
      d += " C" + c1.map(f1).join(",") + " " + c2.map(f1).join(",") + " " + p2.map(f1).join(",");
    }
    return d;
  }
  function f1(n) { return n.toFixed(1); }

  /* Caixa isométrica: topo + duas faces visíveis. */
  function caixa(u, v, du, dv, h, topo, esq, dir) {
    return poly([p(u, v + dv, 0), p(u + du, v + dv, 0), p(u + du, v + dv, h), p(u, v + dv, h)], esq) +
      poly([p(u + du, v, 0), p(u + du, v + dv, 0), p(u + du, v + dv, h), p(u + du, v, h)], dir) +
      poly([p(u, v, h), p(u + du, v, h), p(u + du, v + dv, h), p(u, v + dv, h)], topo);
  }

  /* Estação de tratamento: casinha de madeira com um tanque e o nome da camada. */
  function estacao(u, v, nome, corLiquido, classe) {
    var s = '<g class="estacao ' + classe + '">';
    s += caixa(u, v, 0.11, 0.11, 30, COR.madeira, COR.madeira2, COR.madeira3);
    var a = p(u, v, 30), b = p(u + 0.11, v, 30), c = p(u + 0.11, v + 0.11, 30), d = p(u, v + 0.11, 30);
    var topoTelhado = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 22];
    s += poly([d, c, topoTelhado], COR.floresta) + poly([c, b, topoTelhado], COR.floresta2);
    /* tanque ao lado */
    var t = p(u + 0.14, v + 0.04, 0);
    s += '<rect x="' + f1(t[0] - 9) + '" y="' + f1(t[1] - 30) + '" width="18" height="30" rx="3" fill="' + COR.creme + '" stroke="' + COR.madeira3 + '" stroke-width="1.5"/>';
    s += '<rect class="nivel" x="' + f1(t[0] - 7) + '" y="' + f1(t[1] - 18) + '" width="14" height="16" rx="2" fill="' + corLiquido + '"/>';
    s += '<ellipse cx="' + f1(t[0]) + '" cy="' + f1(t[1] - 30) + '" rx="9" ry="3" fill="' + COR.creme + '" stroke="' + COR.madeira3 + '" stroke-width="1.5"/>';
    /* placa */
    var pl = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 44];
    s += '<g class="placa"><rect x="' + f1(pl[0] - 30) + '" y="' + f1(pl[1] - 12) + '" width="60" height="20" rx="10" fill="' + COR.creme + '" stroke="' + corLiquido + '" stroke-width="2.5"/>';
    s += '<text x="' + f1(pl[0]) + '" y="' + f1(pl[1] + 3) + '" text-anchor="middle" class="placa-txt" data-cena-t="' + classe + '">' + nome + "</text></g>";
    return s + "</g>";
  }

  function arvore(u, v, esc, classe) {
    var b = p(u, v, 0), e = esc || 1;
    var s = '<g transform="translate(' + f1(b[0]) + "," + f1(b[1]) + ") scale(" + e + ')"><g class="arvore ' + (classe || "") + '">';
    s += '<rect x="-3" y="-14" width="6" height="14" fill="' + COR.madeira3 + '"/>';
    s += '<polygon points="0,-62 -20,-26 20,-26" fill="' + COR.musgo + '"/><polygon points="0,-62 0,-26 20,-26" fill="' + COR.musgo2 + '"/>';
    s += '<polygon points="0,-46 -24,-10 24,-10" fill="' + COR.floresta + '"/><polygon points="0,-46 0,-10 24,-10" fill="' + COR.floresta2 + '"/>';
    return s + "</g></g>";
  }

  function casa(u, v, cor) {
    var s = caixa(u, v, 0.07, 0.07, 22, COR.creme, "#D9D3C0", "#C3BCA6");
    var a = p(u, v, 22), c = p(u + 0.07, v + 0.07, 22), d = p(u, v + 0.07, 22), b = p(u + 0.07, v, 22);
    var tp = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 16];
    s += poly([d, c, tp], cor) + poly([c, b, tp], COR.madeira3);
    var j = p(u + 0.035, v + 0.07, 8);
    s += '<rect class="janela" x="' + f1(j[0] - 3) + '" y="' + f1(j[1] - 3) + '" width="6" height="6" fill="' + COR.gold + '"/>';
    return s;
  }

  function juncos(u, v) {
    var b = p(u, v, 0), s = '<g class="juncos" transform="translate(' + f1(b[0]) + "," + f1(b[1]) + ')">';
    [[-6, 18], [-2, 24], [3, 20], [7, 15]].forEach(function (j, i) {
      s += '<path class="junco j' + i + '" d="M' + j[0] + ",0 q" + (j[0] > 0 ? 2 : -2) + "," + (-j[1] / 2) + " " + (j[0] > 0 ? 1 : -1) + "," + (-j[1]) + '" stroke="' + COR.musgo2 + '" stroke-width="2" fill="none" stroke-linecap="round"/>';
      s += '<ellipse class="junco j' + i + '" cx="' + (j[0] + (j[0] > 0 ? 1 : -1)) + '" cy="' + (-j[1] + 2) + '" rx="1.8" ry="4" fill="' + COR.madeira3 + '"/>';
    });
    return s + "</g>";
  }

  function nuvem(x, y, e, classe) {
    return '<g transform="translate(' + x + "," + y + ") scale(" + e + ')" opacity=".9"><g class="nuvem ' + classe + '">' +
      '<ellipse cx="0" cy="0" rx="34" ry="12" fill="#FFFFFF"/><ellipse cx="-12" cy="-8" rx="16" ry="12" fill="#FFFFFF"/><ellipse cx="12" cy="-10" rx="18" ry="14" fill="#FFFFFF"/></g></g>';
  }

  /* O castor Beaver, de frente, com capacete de obra. Origem nos pés. */
  function castor(classeExtra) {
    var c = COR;
    return '<g class="castor ' + (classeExtra || "") + '">' +
      '<g class="cauda"><ellipse cx="22" cy="-10" rx="15" ry="22" fill="#4A3220" transform="rotate(35 22 -10)"/>' +
      '<path d="M14,-24 l16,12 M10,-16 l18,14 M10,-6 l14,10 M20,-28 l8,6" stroke="#6B4A30" stroke-width="1.6"/></g>' +
      '<ellipse cx="0" cy="-26" rx="20" ry="24" fill="#7A4E2A"/>' +
      '<ellipse cx="0" cy="-22" rx="12" ry="16" fill="#C99A66"/>' +
      '<ellipse cx="-10" cy="-1" rx="8" ry="4" fill="#4A3220"/><ellipse cx="10" cy="-1" rx="8" ry="4" fill="#4A3220"/>' +
      '<g class="braco"><ellipse cx="-17" cy="-28" rx="5" ry="10" fill="#6A4223" transform="rotate(20 -17 -28)"/></g>' +
      '<ellipse cx="17" cy="-28" rx="5" ry="10" fill="#6A4223" transform="rotate(-20 17 -28)"/>' +
      '<g class="cabeca">' +
      '<circle cx="-14" cy="-66" r="6" fill="#6A4223"/><circle cx="14" cy="-66" r="6" fill="#6A4223"/>' +
      '<circle cx="-14" cy="-66" r="3" fill="#C99A66"/><circle cx="14" cy="-66" r="3" fill="#C99A66"/>' +
      '<ellipse cx="0" cy="-56" rx="19" ry="17" fill="#7A4E2A"/>' +
      '<ellipse cx="0" cy="-49" rx="11" ry="8" fill="#C99A66"/>' +
      '<g class="olhos"><circle cx="-7" cy="-59" r="2.8" fill="#1A1410"/><circle cx="7" cy="-59" r="2.8" fill="#1A1410"/>' +
      '<circle cx="-6" cy="-60" r=".9" fill="#FFF"/><circle cx="8" cy="-60" r=".9" fill="#FFF"/></g>' +
      '<ellipse cx="0" cy="-52" rx="4" ry="2.8" fill="#2A1C14"/>' +
      '<rect x="-3.5" y="-48" width="3.2" height="5" rx="1" fill="#FFF8EC"/><rect x=".3" y="-48" width="3.2" height="5" rx="1" fill="#FFF8EC"/>' +
      '<path d="M-19,-66 q19,-22 38,0 z" fill="' + c.gold + '"/><rect x="-22" y="-67" width="44" height="4" rx="2" fill="#C8952C"/>' +
      '<rect x="-2" y="-80" width="4" height="12" rx="2" fill="#C8952C"/>' +
      "</g></g>";
  }

  /* Pontos do centro do rio, no topo do diorama (u, v). */
  var RIO = [[0, 0.46], [0.2, 0.62], [0.44, 0.42], [0.68, 0.6], [0.86, 0.5], [1, 0.5]];

  function montarCena(rotulos) {
    var r = rotulos || { bronze: "Bronze", silver: "Silver", gold: "Gold" };
    var H = 86, s = "";
    s += '<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" class="cena-svg" aria-hidden="true" focusable="false">';
    s += '<defs><linearGradient id="g-ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE6EC"/><stop offset="1" stop-color="#F1EEE1" stop-opacity="0"/></linearGradient>' +
      '<clipPath id="clip-topo"><polygon points="' + pts([p(0, 0), p(1, 0), p(1, 1), p(0, 1)]) + '"/></clipPath></defs>';
    s += nuvem(170, 70, 1, "n1") + nuvem(610, 46, 0.8, "n2") + nuvem(700, 120, 0.6, "n3");
    s += '<ellipse class="sombra" cx="400" cy="492" rx="250" ry="20" fill="#29463F" opacity=".16"/>';
    s += '<g class="flutua">';
    /* faces de terra com camadas (estratos) */
    var esq = [p(0, 1, 0), p(1, 1, 0), p(1, 1, -H), p(0, 1, -H)];
    var dir = [p(1, 0, 0), p(1, 1, 0), p(1, 1, -H), p(1, 0, -H)];
    s += poly(esq, COR.madeira) + poly(dir, COR.madeira2);
    [[0, 14, COR.musgo2, "#3F6343"], [14, 40, "#A77B4C", "#87613A"], [40, 64, "#946B3F", "#76552F"], [64, 86, "#6E4E2C", "#573D22"]].forEach(function (e) {
      s += poly([p(0, 1, -e[0]), p(1, 1, -e[0]), p(1, 1, -e[1]), p(0, 1, -e[1])], e[2]);
      s += poly([p(1, 0, -e[0]), p(1, 1, -e[0]), p(1, 1, -e[1]), p(1, 0, -e[1])], e[3]);
    });
    /* pedrinhas nos estratos */
    [[0.2, 52, 4], [0.45, 30, 3], [0.7, 72, 5], [0.88, 46, 3]].forEach(function (q) {
      var a = p(q[0], 1, -q[1]); s += '<ellipse cx="' + f1(a[0]) + '" cy="' + f1(a[1]) + '" rx="' + q[2] + '" ry="' + (q[2] * 0.6) + '" fill="#D9C7A8" opacity=".55"/>';
      var b = p(1, q[0], -q[1] - 6); s += '<ellipse cx="' + f1(b[0]) + '" cy="' + f1(b[1]) + '" rx="' + q[2] + '" ry="' + (q[2] * 0.6) + '" fill="#D9C7A8" opacity=".4"/>';
    });
    /* topo gramado */
    s += poly([p(0, 0), p(1, 0), p(1, 1), p(0, 1)], COR.musgo);
    s += '<g clip-path="url(#clip-topo)">';
    [[0.15, 0.2], [0.6, 0.85], [0.35, 0.75], [0.8, 0.12], [0.1, 0.7]].forEach(function (q) {
      var a = p(q[0], q[1]); s += '<ellipse cx="' + f1(a[0]) + '" cy="' + f1(a[1]) + '" rx="60" ry="22" fill="#6F9A70" opacity=".6"/>';
    });
    /* rio */
    var tela = RIO.map(function (q) { return p(q[0], q[1]); });
    var d = curva(tela);
    s += '<path d="' + d + '" stroke="#C9A877" stroke-width="44" fill="none" stroke-linecap="butt"/>';
    s += '<path d="' + d + '" stroke="' + COR.agua2 + '" stroke-width="34" fill="none"/>';
    s += '<path d="' + d + '" stroke="' + COR.agua + '" stroke-width="26" fill="none"/>';
    s += '<path class="correnteza c1" d="' + d + '" stroke="' + COR.espuma + '" stroke-width="2.5" fill="none" stroke-dasharray="14 30" stroke-linecap="round" transform="translate(0,-6)"/>';
    s += '<path class="correnteza c2" d="' + d + '" stroke="' + COR.espuma + '" stroke-width="2" fill="none" stroke-dasharray="8 40" stroke-linecap="round" transform="translate(0,7)"/>';
    s += "</g>";
    /* cachoeira na face direita */
    var w1 = p(1, 0.45, 0), w2 = p(1, 0.55, 0), w3 = p(1, 0.55, -H), w4 = p(1, 0.45, -H);
    s += poly([w1, w2, w3, w4], COR.agua);
    for (var k = 0; k < 4; k++) {
      var x0 = p(1, 0.465 + k * 0.024, 0);
      s += '<line class="queda q' + k + '" x1="' + f1(x0[0]) + '" y1="' + f1(x0[1]) + '" x2="' + f1(x0[0]) + '" y2="' + f1(x0[1] + H) + '" stroke="' + COR.espuma + '" stroke-width="2" stroke-dasharray="10 14"/>';
    }
    var base = p(1, 0.5, -H);
    s += '<ellipse class="espuma" cx="' + f1(base[0]) + '" cy="' + f1(base[1] + 4) + '" rx="26" ry="7" fill="' + COR.espuma + '"/>';
    /* comporta de troncos na entrada do rio */
    var g1 = p(0.06, 0.37, 0), g2 = p(0.06, 0.56, 0);
    for (var t = 0; t < 3; t++) {
      s += '<line x1="' + f1(g1[0]) + '" y1="' + f1(g1[1] - 6 - t * 5) + '" x2="' + f1(g2[0]) + '" y2="' + f1(g2[1] - 6 - t * 5) + '" stroke="' + (t % 2 ? COR.madeira2 : COR.madeira) + '" stroke-width="5" stroke-linecap="round"/>';
    }
    /* cenário */
    s += arvore(0.06, 0.08, 0.9) + arvore(0.18, 0.06, 0.7, "a2") + arvore(0.42, 0.05, 0.85) + arvore(0.6, 0.06, 0.6, "a2");
    s += juncos(0.17, 0.5) + juncos(0.4, 0.32) + juncos(0.62, 0.68) + juncos(0.9, 0.4);
    s += estacao(0.26, 0.16, r.bronze, COR.bronze, "bronze");
    s += estacao(0.5, 0.66, r.silver, COR.silver, "silver");
    s += estacao(0.74, 0.18, r.gold, COR.gold, "gold");
    s += '<g id="pacotes"></g>';
    s += casa(0.86, 0.66, COR.floresta) + casa(0.9, 0.8, COR.musgo2) + arvore(0.97, 0.9, 0.6, "a2");
    s += arvore(0.05, 0.92, 0.8);
    var pc = p(0.25, 0.86, 0);
    s += '<g transform="translate(' + f1(pc[0]) + "," + f1(pc[1]) + ') scale(1.35)">' + castor("na-cena") + "</g>";
    s += "</g>"; /* flutua */
    s += '<path id="rio-caminho" d="' + d + '" fill="none" stroke="none"/>';
    s += "</svg>";
    return s;
  }

  /* Ícones de linha (24x24) para os mundos e a página. */
  var ICONES = {
    fonte: '<path d="M12 3c3 4 5 6.5 5 9a5 5 0 0 1-10 0c0-2.5 2-5 5-9z"/><path d="M4 21h16M7 18h10"/>',
    fluxo: '<rect x="2" y="9" width="5" height="6" rx="1"/><rect x="9.5" y="9" width="5" height="6" rx="1"/><rect x="17" y="9" width="5" height="6" rx="1"/><path d="M7 12h2.5M14.5 12H17"/>',
    reservatorio: '<ellipse cx="12" cy="5.5" rx="7" ry="2.5"/><path d="M5 5.5v13c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5v-13"/><path d="M5 12c0 1.4 3.1 2.5 7 2.5s7-1.1 7-2.5"/>',
    camadas: '<path d="M12 3l9 4.5-9 4.5-9-4.5z"/><path d="M3 12l9 4.5 9-4.5"/><path d="M3 16.5L12 21l9-4.5"/>',
    qualidade: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/><path d="M7.5 10.5l2 2 4-4"/>',
    agenda: '<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/><path d="M8 15h3v3"/>',
    corredeira: '<path d="M2 8c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1"/><path d="M2 13c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1"/><path d="M2 18c2.5-2 5-2 7.5 0s5 2 7.5 0 3.5-1.5 5-1"/>',
    escala: '<rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="4" rx="1"/><rect x="14" y="10" width="7" height="11" rx="1"/><rect x="3" y="13" width="7" height="8" rx="1"/>',
    rastro: '<circle cx="5" cy="19" r="2"/><circle cx="12" cy="12" r="2"/><circle cx="19" cy="5" r="2"/><path d="M6.5 17.5l4-4M13.5 10.5l4-4"/><path d="M15 19h5v-5"/>',
    nuvem: '<path d="M7 18h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/>'
  };
  function icone(nome, classe) {
    return '<svg viewBox="0 0 24 24" class="icone ' + (classe || "") + '" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONES[nome] || "") + "</svg>";
  }

  /* Retratos da equipe. Brook e Reed ainda não têm espécie definida no GDD: aparecem como emblemas. */
  function retrato(id) {
    if (id === "beaver") {
      return '<svg viewBox="-50 -100 100 110" class="retrato" aria-hidden="true" focusable="false"><circle cx="0" cy="-45" r="48" fill="#77B3C7" opacity=".35"/>' + castor("no-retrato") + "</svg>";
    }
    if (id === "brook") {
      return '<svg viewBox="-50 -50 100 100" class="retrato emblema" aria-hidden="true" focusable="false"><circle r="46" fill="#77B3C7" opacity=".35"/>' +
        '<path class="gota" d="M-6,-30 c10,13 16,21 16,29 a16,16 0 0 1 -32,0 c0,-8 6,-16 16,-29z" fill="#77B3C7" stroke="#29463F" stroke-width="3"/>' +
        '<circle cx="6" cy="6" r="15" fill="none" stroke="#29463F" stroke-width="4"/><path d="M17,17 l14,14" stroke="#29463F" stroke-width="6" stroke-linecap="round"/>' +
        '<path d="M0,6 l4,4 8,-8" stroke="#29463F" stroke-width="3" fill="none" stroke-linecap="round" stroke-linejoin="round"/></svg>';
    }
    return '<svg viewBox="-50 -50 100 100" class="retrato emblema" aria-hidden="true" focusable="false"><circle r="46" fill="#B98A57" opacity=".35"/>' +
      '<g class="volante"><circle r="24" fill="none" stroke="#29463F" stroke-width="5"/><circle r="6" fill="#29463F"/>' +
      '<path d="M0,-24 V24 M-24,0 H24 M-17,-17 L17,17 M17,-17 L-17,17" stroke="#29463F" stroke-width="3.5"/></g>' +
      '<rect x="-34" y="30" width="68" height="8" rx="4" fill="#638E65"/></svg>';
  }

  /* Pacotes de dados descendo o rio. Mudam de cor ao passar por cada estação;
     de vez em quando um pacote duplicado é retirado na Silver (a "cheia de registros"). */
  function animarPacotes(raiz) {
    var caminho = raiz.querySelector("#rio-caminho");
    var grupo = raiz.querySelector("#pacotes");
    if (!caminho || !grupo || !caminho.getTotalLength) return { parar: function () {}, seguir: function () {} };
    var total = caminho.getTotalLength(), NS = "http://www.w3.org/2000/svg";
    var pacotes = [], N = 9, rodando = false, ultimo = 0, id = 0;
    function cor(f) { return f < 0.3 ? COR.cru : f < 0.55 ? COR.bronze : f < 0.78 ? COR.silver : COR.gold; }
    for (var i = 0; i < N; i++) {
      var g = document.createElementNS(NS, "g");
      g.setAttribute("class", "pacote");
      var r = document.createElementNS(NS, "rect");
      r.setAttribute("x", "-7"); r.setAttribute("y", "-6"); r.setAttribute("width", "14"); r.setAttribute("height", "11"); r.setAttribute("rx", "3");
      r.setAttribute("stroke", COR.floresta); r.setAttribute("stroke-width", "1.5");
      var l = document.createElementNS(NS, "path");
      l.setAttribute("d", "M-4,-2 h8 M-4,1.5 h5"); l.setAttribute("stroke", COR.floresta); l.setAttribute("stroke-width", "1.3");
      g.appendChild(r); g.appendChild(l); grupo.appendChild(g);
      pacotes.push({ g: g, r: r, f: i / N, dup: i === 4 });
    }
    function desenhar() {
      pacotes.forEach(function (pk) {
        var f = pk.f, pt = caminho.getPointAtLength(f * total), dy = 0, op = 1;
        if (pk.dup && f > 0.5 && f < 0.6) { var k = (f - 0.5) / 0.1; dy = -26 * k; op = 1 - k; }
        if (pk.dup && f >= 0.6) op = 0;
        if (f > 0.95) op = Math.min(op, (1 - f) / 0.05);
        if (f < 0.03) op = Math.min(op, f / 0.03);
        pk.g.setAttribute("transform", "translate(" + f1(pt.x) + "," + f1(pt.y - 3 + dy) + ")");
        pk.g.setAttribute("opacity", op.toFixed(2));
        pk.r.setAttribute("fill", pk.dup && f > 0.45 ? "#D9705A" : cor(f));
      });
    }
    function passo(t) {
      if (!rodando) return;
      var dt = ultimo ? Math.min(t - ultimo, 64) : 16; ultimo = t;
      pacotes.forEach(function (pk) {
        pk.f += dt / 16000;
        if (pk.f >= 1) { pk.f -= 1; pk.dup = (++id % 3 === 0); }
      });
      desenhar();
      requestAnimationFrame(passo);
    }
    desenhar();
    return {
      seguir: function () { if (!rodando) { rodando = true; ultimo = 0; requestAnimationFrame(passo); } },
      parar: function () { rodando = false; }
    };
  }

  window.ARTE = { montarCena: montarCena, animarPacotes: animarPacotes, icone: icone, retrato: retrato, castor: castor, COR: COR };
})();
