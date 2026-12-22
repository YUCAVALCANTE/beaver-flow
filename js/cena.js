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

  /* Estação de tratamento: casinha de madeira com beiral, porta, tanque e o nome da camada. */
  function estacao(u, v, nome, corLiquido, classe) {
    var du = 0.11, h = 30, s = '<g class="estacao ' + classe + '">';
    s += '<ellipse cx="' + f1(p(u + du / 2, v + du / 2)[0]) + '" cy="' + f1(p(u + du / 2, v + du / 2)[1] + 4) + '" rx="40" ry="12" fill="#1E3530" opacity=".18"/>';
    s += caixa(u, v, du, du, h, COR.madeira, "#A57A48", "#7E5A33");
    /* tábuas nas duas faces */
    for (var i = 1; i < 4; i++) {
      var e1 = p(u, v + du, h * i / 4), e2 = p(u + du, v + du, h * i / 4), d1 = p(u + du, v, h * i / 4);
      s += '<path d="M' + f1(e1[0]) + "," + f1(e1[1]) + " L" + f1(e2[0]) + "," + f1(e2[1]) + " L" + f1(d1[0]) + "," + f1(d1[1]) + '" stroke="#5E4227" stroke-width=".8" fill="none" opacity=".45"/>';
    }
    /* porta na face da esquerda */
    var pa = p(u + 0.035, v + du, 0), pb = p(u + 0.07, v + du, 0);
    s += '<polygon points="' + pts([pa, pb, [pb[0], pb[1] - 17], [pa[0], pa[1] - 17]]) + '" fill="#4A331D"/>';
    /* janela redonda na face da direita */
    var jn = p(u + du, v + du / 2, 19);
    s += '<ellipse cx="' + f1(jn[0]) + '" cy="' + f1(jn[1]) + '" rx="3.6" ry="4.2" fill="' + corLiquido + '" stroke="#4A331D" stroke-width="1.2"/>';
    /* telhado com beiral */
    var o = 0.018;
    var a = p(u - o, v - o, h), b = p(u + du + o, v - o, h), c = p(u + du + o, v + du + o, h), d = p(u - o, v + du + o, h);
    var tt = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 24];
    s += poly([d, c, tt], "#335A50") + poly([c, b, tt], COR.floresta2);
    s += '<path d="M' + f1(d[0]) + "," + f1(d[1]) + " L" + f1(c[0]) + "," + f1(c[1]) + " L" + f1(b[0]) + "," + f1(b[1]) + '" stroke="#162824" stroke-width="2" fill="none" stroke-linejoin="round"/>';
    s += '<path d="M' + f1(tt[0]) + "," + f1(tt[1]) + " L" + f1(c[0]) + "," + f1(c[1]) + '" stroke="#4F7A6D" stroke-width="1.4"/>';
    /* tanque ao lado */
    var t = p(u + du + 0.035, v + 0.05, 0);
    s += '<ellipse cx="' + f1(t[0]) + '" cy="' + f1(t[1]) + '" rx="10" ry="3.5" fill="#1E3530" opacity=".2"/>';
    s += '<rect x="' + f1(t[0] - 9) + '" y="' + f1(t[1] - 30) + '" width="18" height="30" rx="4" fill="#F7F4EA" stroke="#5E4227" stroke-width="1.4"/>';
    s += '<rect class="nivel" x="' + f1(t[0] - 6.5) + '" y="' + f1(t[1] - 19) + '" width="13" height="16.5" rx="2.5" fill="' + corLiquido + '"/>';
    s += '<rect x="' + f1(t[0] - 6) + '" y="' + f1(t[1] - 27) + '" width="2.5" height="22" rx="1.2" fill="#FFF" opacity=".7"/>';
    s += '<ellipse cx="' + f1(t[0]) + '" cy="' + f1(t[1] - 30) + '" rx="9" ry="3" fill="#E9E3D2" stroke="#5E4227" stroke-width="1.4"/>';
    /* placa com haste */
    var pl = [tt[0], tt[1] - 20];
    s += '<g class="placa"><line x1="' + f1(tt[0]) + '" y1="' + f1(tt[1]) + '" x2="' + f1(pl[0]) + '" y2="' + f1(pl[1]) + '" stroke="#5E4227" stroke-width="1.6"/>';
    s += '<rect x="' + f1(pl[0] - 31) + '" y="' + f1(pl[1] - 12) + '" width="62" height="20" rx="10" fill="#FBF9F2" stroke="' + corLiquido + '" stroke-width="2.5"/>';
    s += '<text x="' + f1(pl[0]) + '" y="' + f1(pl[1] + 3) + '" text-anchor="middle" class="placa-txt" data-cena-t="' + classe + '">' + nome + "</text></g>";
    return s + "</g>";
  }

  function arvore(u, v, esc, classe) {
    var b = p(u, v, 0), e = esc || 1;
    var s = '<g transform="translate(' + f1(b[0]) + "," + f1(b[1]) + ") scale(" + e + ')"><g class="arvore ' + (classe || "") + '">';
    s += '<ellipse cx="4" cy="1" rx="18" ry="5" fill="#1E3530" opacity=".22"/>';
    s += '<rect x="-3" y="-14" width="6" height="14" fill="' + COR.madeira3 + '"/><rect x="0" y="-14" width="3" height="14" fill="#4E3720"/>';
    s += '<polygon points="0,-62 -20,-26 20,-26" fill="' + COR.musgo + '"/><polygon points="0,-62 0,-26 20,-26" fill="' + COR.musgo2 + '"/>';
    s += '<polygon points="0,-46 -24,-10 24,-10" fill="' + COR.floresta + '"/><polygon points="0,-46 0,-10 24,-10" fill="' + COR.floresta2 + '"/>';
    return s + "</g></g>";
  }

  function casa(u, v, cor) {
    var du = 0.085, h = 24, s = "";
    var cc = p(u + du / 2, v + du / 2);
    s += '<ellipse cx="' + f1(cc[0]) + '" cy="' + f1(cc[1] + 4) + '" rx="30" ry="9" fill="#1E3530" opacity=".18"/>';
    s += caixa(u, v, du, du, h, "#F4F0E4", "#E3DCC8", "#CBC2AA");
    var ch = p(u + 0.02, v + 0.03, h + 12);
    s += '<rect x="' + f1(ch[0] - 3) + '" y="' + f1(ch[1] - 6) + '" width="6" height="14" fill="#8E5E3A"/>';
    var o = 0.012;
    var a = p(u - o, v - o, h), b = p(u + du + o, v - o, h), c = p(u + du + o, v + du + o, h), d = p(u - o, v + du + o, h);
    var tp = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2 - 18];
    s += poly([d, c, tp], cor) + poly([c, b, tp], "#5B3D24");
    var pa = p(u + 0.03, v + du, 0), pb = p(u + 0.055, v + du, 0);
    s += '<polygon points="' + pts([pa, pb, [pb[0], pb[1] - 13], [pa[0], pa[1] - 13]]) + '" fill="#8E5E3A"/>';
    var j = p(u + du, v + du / 2, 12);
    s += '<rect class="janela" x="' + f1(j[0] - 4) + '" y="' + f1(j[1] - 4) + '" width="7" height="7" rx="1" fill="' + COR.gold + '" stroke="#8E5E3A" stroke-width="1"/>';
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

  /* O castor Beaver em três quartos, sentado sobre o rabo, de capacete e segurando um tronco.
     Origem no chão, entre os pés; mede cerca de 120 unidades de altura.
     "id" deixa os gradientes únicos quando há mais de um castor na página. */
  function castor(classeExtra, id) {
    var k = "cs-" + (id || "a");
    function u(n) { return "url(#" + k + "-" + n + ")"; }
    var defs = "<defs>" +
      '<radialGradient id="' + k + '-pelo" cx=".38" cy=".3" r=".8"><stop offset="0" stop-color="#A9764A"/><stop offset=".55" stop-color="#7E5131"/><stop offset="1" stop-color="#55361F"/></radialGradient>' +
      '<radialGradient id="' + k + '-cabeca" cx=".4" cy=".32" r=".75"><stop offset="0" stop-color="#B07D50"/><stop offset=".6" stop-color="#835534"/><stop offset="1" stop-color="#5A3920"/></radialGradient>' +
      '<radialGradient id="' + k + '-barriga" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#E2BC8E"/><stop offset="1" stop-color="#BF9364"/></radialGradient>' +
      '<radialGradient id="' + k + '-focinho" cx=".45" cy=".35" r=".7"><stop offset="0" stop-color="#EBCDA6"/><stop offset="1" stop-color="#C79C6C"/></radialGradient>' +
      '<linearGradient id="' + k + '-rabo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#4E3A2C"/><stop offset="1" stop-color="#2B1F17"/></linearGradient>' +
      '<linearGradient id="' + k + '-capacete" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#F6CF5E"/><stop offset="1" stop-color="#D49B24"/></linearGradient>' +
      '<linearGradient id="' + k + '-tronco" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#C79A64"/><stop offset=".5" stop-color="#A9763F"/><stop offset="1" stop-color="#7B5229"/></linearGradient>' +
      '<pattern id="' + k + '-escamas" width="6" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-18)"><path d="M0 5 Q3 0 6 5" fill="none" stroke="#6A5444" stroke-width=".9" opacity=".8"/></pattern>' +
      "</defs>";
    return '<g class="castor ' + (classeExtra || "") + '">' + defs +
      /* sombra no chão */
      '<ellipse cx="6" cy="1" rx="38" ry="7" fill="#1E3530" opacity=".28"/>' +
      /* rabo em forma de remo, deitado atrás */
      '<g class="cauda"><path d="M8,-4 C20,-14 46,-16 54,-6 C60,2 50,10 34,9 C22,8 12,4 8,-4 Z" fill="' + u("rabo") + '"/>' +
      '<path d="M8,-4 C20,-14 46,-16 54,-6 C60,2 50,10 34,9 C22,8 12,4 8,-4 Z" fill="' + u("escamas") + '"/>' +
      '<path d="M20,-9 C32,-13 46,-12 52,-6" fill="none" stroke="#7A6352" stroke-width="1.2" opacity=".6" stroke-linecap="round"/></g>' +
      /* corpo em forma de pera */
      '<path d="M-24,-8 C-30,-30 -26,-58 -4,-66 C18,-70 30,-50 28,-28 C27,-14 22,-4 10,-2 L-14,-2 C-20,-3 -23,-5 -24,-8 Z" fill="' + u("pelo") + '"/>' +
      '<path d="M-14,-10 C-19,-28 -15,-50 0,-54 C14,-55 20,-38 17,-22 C15,-12 10,-7 2,-6 C-6,-6 -11,-7 -14,-10 Z" fill="' + u("barriga") + '"/>' +
      /* pés com membrana */
      '<g fill="#3A2A1F"><path d="M-22,-4 C-26,-1 -24,3 -16,3 L-4,3 C-1,3 -1,-1 -4,-3 C-9,-6 -18,-6 -22,-4 Z"/>' +
      '<path d="M6,-4 C3,-1 4,3 11,3 L22,3 C25,3 25,-1 22,-3 C17,-6 10,-6 6,-4 Z"/></g>' +
      '<g stroke="#5B4636" stroke-width=".9" stroke-linecap="round"><path d="M-18,2 v-3 M-13,2.5 v-3 M-8,2.5 v-3 M10,2.5 v-3 M15,2.5 v-3 M20,2 v-3"/></g>' +
      /* tronco nos braços */
      '<g class="tronco"><rect x="-30" y="-33" width="54" height="13" rx="6.5" fill="' + u("tronco") + '"/>' +
      '<path d="M-22,-29 h14 M-4,-24 h16 M6,-30 h10" stroke="#7B5229" stroke-width="1.2" stroke-linecap="round" opacity=".7"/>' +
      '<ellipse cx="24" cy="-26.5" rx="5" ry="6.5" fill="#E7C894"/><ellipse cx="24" cy="-26.5" rx="3.2" ry="4.3" fill="none" stroke="#B88C55" stroke-width="1"/><ellipse cx="24" cy="-26.5" rx="1.3" ry="1.8" fill="#B88C55"/>' +
      "</g>" +
      /* braços por cima do tronco */
      '<g class="braco"><path d="M-22,-46 C-28,-38 -26,-28 -16,-26 C-11,-25 -9,-29 -12,-32 C-16,-35 -16,-41 -14,-45 Z" fill="#6B4428"/></g>' +
      '<path d="M18,-46 C24,-38 22,-28 13,-26 C8,-25 6,-29 9,-32 C13,-35 13,-41 11,-45 Z" fill="#6B4428"/>' +
      '<g fill="#3A2A1F"><circle cx="-14" cy="-27" r="1.4"/><circle cx="-10.5" cy="-26.3" r="1.4"/><circle cx="10" cy="-26.3" r="1.4"/><circle cx="13.5" cy="-27" r="1.4"/></g>' +
      /* cabeça */
      '<g class="cabeca">' +
      '<circle cx="-21" cy="-85" r="5.5" fill="#6B4428"/><circle cx="-21" cy="-85" r="2.8" fill="#C79C6C"/>' +
      '<circle cx="20" cy="-86" r="5.5" fill="#6B4428"/><circle cx="20" cy="-86" r="2.8" fill="#C79C6C"/>' +
      '<path d="M-22,-76 C-24,-92 -12,-100 0,-100 C13,-100 23,-92 21,-77 C20,-66 12,-60 0,-60 C-12,-60 -21,-66 -22,-76 Z" fill="' + u("cabeca") + '"/>' +
      '<ellipse cx="-14" cy="-71" rx="4.5" ry="3" fill="#E39A7B" opacity=".35"/><ellipse cx="13" cy="-71" rx="4.5" ry="3" fill="#E39A7B" opacity=".35"/>' +
      '<path d="M-11,-72 C-11,-80 11,-80 11,-72 C11,-65 6,-62 0,-62 C-6,-62 -11,-65 -11,-72 Z" fill="' + u("focinho") + '"/>' +
      '<g class="olhos"><ellipse cx="-8.5" cy="-82" rx="3" ry="3.4" fill="#1B1310"/><ellipse cx="8.5" cy="-82" rx="3" ry="3.4" fill="#1B1310"/>' +
      '<circle cx="-7.4" cy="-83.3" r="1.1" fill="#FFF"/><circle cx="9.6" cy="-83.3" r="1.1" fill="#FFF"/></g>' +
      '<path d="M-12,-88 q3.5,-2 7,-.5 M5,-88.5 q3.5,-1.5 7,.5" stroke="#4A2F1B" stroke-width="1.3" fill="none" stroke-linecap="round"/>' +
      '<path d="M-4.2,-75.5 C-4.2,-78 4.2,-78 4.2,-75.5 C4.2,-73.3 1.8,-72 0,-72 C-1.8,-72 -4.2,-73.3 -4.2,-75.5 Z" fill="#2A1C14"/>' +
      '<ellipse cx="-1.3" cy="-76.4" rx="1.3" ry=".7" fill="#FFF" opacity=".55"/>' +
      '<path d="M0,-72 v2.5 M-4,-69.5 q4,2 8,0" stroke="#5A3920" stroke-width="1" fill="none" stroke-linecap="round"/>' +
      '<rect x="-3.2" y="-69" width="3" height="5.2" rx=".9" fill="#F3C27A" stroke="#C98F40" stroke-width=".5"/><rect x=".2" y="-69" width="3" height="5.2" rx=".9" fill="#F3C27A" stroke="#C98F40" stroke-width=".5"/>' +
      '<g stroke="#FBF3E6" stroke-width=".7" opacity=".85" stroke-linecap="round"><path d="M-7,-71 l-10,-2 M-7,-69.5 l-10,1 M7,-71 l10,-2 M7,-69.5 l10,1"/></g>' +
      /* capacete */
      '<path d="M-20,-92 C-20,-107 -9,-113 0,-113 C10,-113 20,-107 20,-92 Z" fill="' + u("capacete") + '"/>' +
      '<path d="M-3,-113 h6 v20 h-6 z" fill="#E6B33C"/>' +
      '<path d="M-24,-93 C-12,-96 12,-96 25,-93 C26,-90.5 24,-89 22,-89 C10,-91.5 -10,-91.5 -22,-89 C-24,-89 -25,-91 -24,-93 Z" fill="#C88E1E"/>' +
      '<path d="M-14,-102 C-12,-107 -7,-110 -3,-110.5" stroke="#FFF2C4" stroke-width="2.2" fill="none" stroke-linecap="round" opacity=".8"/>' +
      "</g></g>";
  }

  /* Pontos do centro do rio, no topo do diorama (u, v). */
  var RIO = [[0, 0.46], [0.2, 0.62], [0.44, 0.42], [0.68, 0.6], [0.86, 0.5], [1, 0.5]];

  function montarCena(rotulos) {
    var r = rotulos || { bronze: "Bronze", silver: "Silver", gold: "Gold" };
    var H = 86, s = "";
    s += '<svg viewBox="0 0 800 520" xmlns="http://www.w3.org/2000/svg" class="cena-svg" aria-hidden="true" focusable="false">';
    s += '<defs><linearGradient id="g-luz-topo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FFFFFF" stop-opacity=".16"/><stop offset=".6" stop-color="#FFFFFF" stop-opacity="0"/><stop offset="1" stop-color="#1E3530" stop-opacity=".18"/></linearGradient>' +
      '<linearGradient id="g-face" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#1A120B" stop-opacity=".28"/></linearGradient>' +
      '<linearGradient id="g-ceu" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#CFE6EC"/><stop offset="1" stop-color="#F1EEE1" stop-opacity="0"/></linearGradient>' +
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
    s += poly(esq, "url(#g-face)") + poly(dir, "url(#g-face)");
    s += poly(dir, "#0F1A16", ' opacity=".12"');
    /* raízes saindo do primeiro estrato */
    [[0.12, 0], [0.36, 0], [0.82, 0]].forEach(function (q) {
      var a = p(q[0], 1, -14);
      s += '<path d="M' + f1(a[0]) + "," + f1(a[1]) + " q-3,8 2,14 M" + f1(a[0]) + "," + f1(a[1]) + ' q5,6 3,11" stroke="#5B3F25" stroke-width="1.4" fill="none" stroke-linecap="round" opacity=".7"/>';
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
    s += poly([p(0, 0), p(1, 0), p(1, 1), p(0, 1)], "url(#g-luz-topo)");
    /* tufos de grama */
    [[0.08, 0.3], [0.14, 0.72], [0.3, 0.32], [0.33, 0.62], [0.42, 0.88], [0.55, 0.3], [0.62, 0.46], [0.7, 0.86], [0.8, 0.36], [0.93, 0.62], [0.2, 0.95], [0.48, 0.18]].forEach(function (q) {
      var a = p(q[0], q[1]);
      s += '<path d="M' + f1(a[0] - 4) + "," + f1(a[1]) + " q1,-6 2,-8 M" + f1(a[0]) + "," + f1(a[1]) + " q0,-7 0,-10 M" + f1(a[0] + 4) + "," + f1(a[1]) + ' q-1,-6 -2,-8" stroke="#4F7653" stroke-width="1.6" fill="none" stroke-linecap="round"/>';
    });
    /* rio */
    var tela = RIO.map(function (q) { return p(q[0], q[1]); });
    var d = curva(tela);
    s += '<path d="' + d + '" stroke="#B89466" stroke-width="48" fill="none"/>';
    s += '<path d="' + d + '" stroke="#D4B583" stroke-width="42" fill="none"/>';
    s += '<path d="' + d + '" stroke="' + COR.agua2 + '" stroke-width="34" fill="none"/>';
    s += '<path d="' + d + '" stroke="' + COR.agua + '" stroke-width="26" fill="none"/>';
    s += '<path d="' + d + '" stroke="#FFFFFF" stroke-width="6" fill="none" opacity=".18" transform="translate(-2,-5)"/>';
    s += '<path class="correnteza c1" d="' + d + '" stroke="' + COR.espuma + '" stroke-width="2.5" fill="none" stroke-dasharray="14 30" stroke-linecap="round" transform="translate(0,-6)"/>';
    s += '<path class="correnteza c2" d="' + d + '" stroke="' + COR.espuma + '" stroke-width="2" fill="none" stroke-dasharray="8 40" stroke-linecap="round" transform="translate(0,7)"/>';
    s += "</g>";
    [[0.12, 0.47], [0.3, 0.6], [0.55, 0.43], [0.78, 0.63], [0.9, 0.44]].forEach(function (q, i) {
      var a = p(q[0], q[1]);
      s += '<ellipse cx="' + f1(a[0]) + '" cy="' + f1(a[1]) + '" rx="' + (5 + i % 2 * 2) + '" ry="3.4" fill="#9BA49A"/><ellipse cx="' + f1(a[0] - 1) + '" cy="' + f1(a[1] - 1) + '" rx="3" ry="1.6" fill="#C6CCC2"/>';
    });
    /* brilho na borda de cima */
    s += '<polyline points="' + pts([p(0, 1), p(1, 1), p(1, 0)]) + '" fill="none" stroke="#B9D3A8" stroke-width="2" opacity=".7" stroke-linejoin="round"/>';
    /* cachoeira na face direita */
    var w1 = p(1, 0.45, 0), w2 = p(1, 0.55, 0), w3 = p(1, 0.55, -H), w4 = p(1, 0.45, -H);
    s += poly([w1, w2, w3, w4], COR.agua);
    for (var k = 0; k < 4; k++) {
      var x0 = p(1, 0.465 + k * 0.024, 0);
      s += '<line class="queda q' + k + '" x1="' + f1(x0[0]) + '" y1="' + f1(x0[1]) + '" x2="' + f1(x0[0]) + '" y2="' + f1(x0[1] + H) + '" stroke="' + COR.espuma + '" stroke-width="2" stroke-dasharray="10 14"/>';
    }
    var base = p(1, 0.5, -H);
    s += '<ellipse class="espuma" cx="' + f1(base[0]) + '" cy="' + f1(base[1] + 4) + '" rx="26" ry="7" fill="' + COR.espuma + '"/>';
    /* barragem do Beaver: troncos empilhados na entrada do rio */
    s += '<g class="barragem">';
    [[0.06, 0.36, 0.06, 0.58, 0], [0.075, 0.37, 0.075, 0.57, 5], [0.065, 0.39, 0.065, 0.55, 10]].forEach(function (l, i) {
      var a = p(l[0], l[1]), b = p(l[2], l[3]);
      s += '<line x1="' + f1(a[0]) + '" y1="' + f1(a[1] - 4 - l[4]) + '" x2="' + f1(b[0]) + '" y2="' + f1(b[1] - 4 - l[4]) + '" stroke="' + (i % 2 ? "#946B3F" : "#B98A57") + '" stroke-width="7" stroke-linecap="round"/>';
      s += '<ellipse cx="' + f1(b[0]) + '" cy="' + f1(b[1] - 4 - l[4]) + '" rx="3.3" ry="3.5" fill="#E7C894" stroke="#8A6236" stroke-width=".8"/>';
    });
    var gv = p(0.07, 0.47);
    s += '<path d="M' + f1(gv[0] - 14) + "," + f1(gv[1] - 22) + " l10,9 M" + f1(gv[0] + 4) + "," + f1(gv[1] - 24) + ' l-6,10" stroke="#6E4E2C" stroke-width="2.2" stroke-linecap="round"/>';
    s += "</g>";
    /* cenário */
    s += arvore(0.05, 0.12, 0.95) + arvore(0.38, 0.0, 0.7, "a2") + arvore(0.04, 0.27, 0.65, "a2") + arvore(0.95, 0.08, 0.8) + arvore(0.9, 0.02, 0.6, "a2");
    s += juncos(0.17, 0.5) + juncos(0.4, 0.32) + juncos(0.62, 0.68) + juncos(0.9, 0.4);
    s += estacao(0.26, 0.16, r.bronze, COR.bronze, "bronze");
    s += estacao(0.5, 0.66, r.silver, COR.silver, "silver");
    s += estacao(0.74, 0.18, r.gold, COR.gold, "gold");
    s += '<g id="pacotes"></g>';
    s += casa(0.84, 0.66, "#B5543C") + casa(0.88, 0.84, COR.floresta);
    s += arvore(0.05, 0.9, 0.85);
    var pc = p(0.22, 0.84, 0);
    s += '<g transform="translate(' + f1(pc[0]) + "," + f1(pc[1]) + ') scale(.9)">' + castor("na-cena", "cena") + "</g>";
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
    nuvem: '<path d="M7 18h10.5a4 4 0 0 0 .5-8 6 6 0 0 0-11.5 1.5A3.3 3.3 0 0 0 7 18z"/>',
    casa: '<path d="M3 11l9-7 9 7"/><path d="M5 10v10h14V10"/><path d="M10 20v-6h4v6"/>',
    sensor: '<rect x="7" y="3" width="10" height="13" rx="2"/><path d="M12 16v5M9 21h6"/><circle cx="12" cy="8" r="2"/><path d="M4 6a8 8 0 0 0 0 6M20 6a8 8 0 0 1 0 6"/>',
    tabela: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 9h18M3 14h18M9 9v11"/>',
    relogio: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
    soma: '<path d="M17 5H7l6 7-6 7h10"/>',
    juntar: '<path d="M4 6h5a3 3 0 0 1 3 3v6"/><path d="M4 18h5a3 3 0 0 0 3-3"/><path d="M12 12h8"/><path d="M17 9l3 3-3 3"/>',
    filtro: '<path d="M3 5h18l-7 8v6l-4-2v-4z"/>',
    chave: '<circle cx="8" cy="15" r="4"/><path d="M11 12l8-8M16 7l3 3M14 9l2 2"/>',
    copia: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M4 16V6a2 2 0 0 1 2-2h10"/>',
    contrato: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13l2 2 4-4"/>',
    rejeito: '<path d="M4 7h16l-2 13H6z"/><path d="M9 4h6"/><path d="M10 11l4 4M14 11l-4 4"/>',
    lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
    cadeado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    rio: '<path d="M4 3c4 3 0 6 4 9s8 0 8 4-4 3-4 5"/><path d="M14 3c3 2 1 4 4 6"/>'
  };
  function icone(nome, classe) {
    return '<svg viewBox="0 0 24 24" class="icone ' + (classe || "") + '" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONES[nome] || "") + "</svg>";
  }

  /* Retratos da equipe. Brook e Reed ainda não têm espécie definida no GDD: aparecem como
     medalhas com o símbolo do papel de cada um (qualidade e operação das estações). */
  function medalha(id, cor1, cor2, miolo) {
    return '<svg viewBox="-60 -60 120 120" class="retrato emblema" aria-hidden="true" focusable="false">' +
      '<defs><radialGradient id="md-' + id + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="' + cor1 + '"/><stop offset="1" stop-color="' + cor2 + '"/></radialGradient></defs>' +
      '<clipPath id="mc-' + id + '"><circle r="52.5"/></clipPath>' +
      '<circle r="54" fill="url(#md-' + id + ')"/>' +
      '<circle r="47" fill="none" stroke="#F1EEE1" stroke-width="1.6" stroke-dasharray="2 4" opacity=".7"/>' +
      '<g clip-path="url(#mc-' + id + ')">' + miolo + "</g>" +
      '<circle r="54" fill="none" stroke="#29463F" stroke-width="3"/></svg>';
  }
  function retrato(id) {
    if (id === "beaver") {
      return '<svg viewBox="-60 -116 120 124" class="retrato" aria-hidden="true" focusable="false">' +
        '<defs><radialGradient id="md-beaver" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#B5D9E4"/><stop offset="1" stop-color="#6FA9BC"/></radialGradient></defs>' +
        '<clipPath id="mc-beaver"><circle cx="0" cy="-58" r="52.5"/></clipPath>' +
        '<circle cx="0" cy="-58" r="54" fill="url(#md-beaver)"/>' +
        '<g clip-path="url(#mc-beaver)"><path d="M-56,-30 Q-26,-40 0,-32 T56,-34 V0 H-56 Z" fill="#638E65"/><path d="M-56,-16 Q-20,-24 10,-18 T56,-20 V0 H-56 Z" fill="#4F7653"/></g>' +
        '<circle cx="0" cy="-58" r="54" fill="none" stroke="#29463F" stroke-width="3"/>' +
        '<g transform="translate(-6,-4) scale(.9)">' + castor("no-retrato", "retrato") + "</g></svg>";
    }
    if (id === "brook") {
      return medalha("brook", "#CFE8EF", "#77B3C7",
        '<g class="gota"><path d="M0,-34 C12,-18 20,-8 20,4 A20,20 0 0 1 -20,4 C-20,-8 -12,-18 0,-34 Z" fill="#F7FBFC" stroke="#29463F" stroke-width="3.5" stroke-linejoin="round"/>' +
        '<path d="M-9,-2 C-9,-8 -6,-13 -3,-17" stroke="#77B3C7" stroke-width="3" fill="none" stroke-linecap="round"/>' +
        '<path d="M-8,6 l6,6 12,-13" stroke="#3E7F95" stroke-width="4.5" fill="none" stroke-linecap="round" stroke-linejoin="round"/></g>' +
        '<path d="M-54,40 Q-27,30 0,38 T54,36 V60 H-54 Z" fill="#3E7F95" opacity=".55"/>' +
        '<path d="M-30,44 q6,-4 12,0 t12,0 M8,46 q6,-4 12,0 t12,0" stroke="#F7FBFC" stroke-width="2" fill="none" stroke-linecap="round" opacity=".8"/>');
    }
    return medalha("reed", "#E8D3B3", "#B98A57",
      '<rect x="-6" y="6" width="12" height="40" fill="#29463F"/><rect x="-40" y="22" width="80" height="12" rx="3" fill="#29463F"/>' +
      '<rect x="-44" y="19" width="6" height="18" rx="1.5" fill="#29463F"/><rect x="38" y="19" width="6" height="18" rx="1.5" fill="#29463F"/>' +
      '<g class="volante"><circle r="25" fill="none" stroke="#29463F" stroke-width="6"/>' +
      '<path d="M0,-25 V25 M-21.7,-12.5 L21.7,12.5 M21.7,-12.5 L-21.7,12.5" stroke="#29463F" stroke-width="4" stroke-linecap="round"/>' +
      '<circle r="7" fill="#E0B243" stroke="#29463F" stroke-width="3"/></g>' +
      '<circle cx="26" cy="-28" r="10" fill="#F7F4EA" stroke="#29463F" stroke-width="2.5"/><path d="M26,-28 l5,-4" stroke="#B5543C" stroke-width="2.2" stroke-linecap="round"/>');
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
