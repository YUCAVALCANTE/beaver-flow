/* Arte do Beaver.flow: monta a maquete do rio, o castor Beaver, os retratos da equipe (imagens de img/maquete/) e os ícones.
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

  /* As imagens da maquete (renderizadas em 3D por ferramentas/arte/) ficam em img/maquete/. */
  var script = document.currentScript, PASTA = (script ? script.src : "js/cena.js").replace(/js\/cena\.js.*$/, "img/maquete/");
  function imagem(nome, x, y, w, h, classe) {
    return '<image href="' + PASTA + nome + '.webp" x="' + x + '" y="' + y + '" width="' + w + '" height="' + h + '"' + (classe ? ' class="' + classe + '"' : "") + "/>";
  }
  /* Placa com o nome da camada, presa na estação. */
  function placa(u, v, alto, nome, cor) {
    var q = p(u, v, alto), w = nome.length * 7.4 + 20;
    return '<g class="estacao"><g class="placa"><rect x="' + f1(q[0] - w / 2) + '" y="' + f1(q[1] - 11) + '" width="' + f1(w) + '" height="21" rx="7" fill="#FBF6EA" stroke="' + cor + '" stroke-width="2.5"/>' +
      '<text x="' + f1(q[0]) + '" y="' + f1(q[1] + 4.5) + '" text-anchor="middle" font-family="Fredoka, sans-serif" font-weight="600" font-size="13" fill="#29463F">' + nome + "</text></g></g>";
  }

  /* O castor Beaver, de feltro: rabo e corpo em camadas para animar, mais os olhos fechados da piscada. */
  function castor(classeExtra) {
    return '<g class="castor ' + (classeExtra || "") + '"><ellipse cx="6" cy="1" rx="44" ry="7" fill="#1E3530" opacity=".22"/>' +
      imagem("beaver-rabo", -59, -127.6, 150, 150, "cauda") +
      '<g class="cabeca">' + imagem("beaver", -59, -127.6, 150, 150) + imagem("beaver-pisca", -59, -127.6, 150, 150, "piscada") + "</g></g>";
  }

  /* Pontos do centro do rio, no topo do diorama (u, v). */
  var RIO = [[0, 0.46], [0.2, 0.62], [0.44, 0.42], [0.68, 0.6], [0.86, 0.5], [1, 0.5]];

  function montarCena(rotulos) {
    var r = rotulos || { bronze: "Bronze", silver: "Silver", gold: "Gold" }, s = "";
    var d = curva(RIO.map(function (q) { return p(q[0], q[1]); }));
    s += '<svg viewBox="60 4 680 476" xmlns="http://www.w3.org/2000/svg" class="cena-svg" aria-hidden="true" focusable="false">';
    /* a máscara deixa ver só o rio: os pacotes somem atrás da ponte e das casas */
    s += '<defs><mask id="m-rio" maskUnits="userSpaceOnUse" x="0" y="0" width="800" height="520">' + imagem("rio-mascara", 0, 0, 800, 520) + "</mask></defs>";
    s += '<ellipse class="sombra" cx="400" cy="455" rx="260" ry="20" fill="#29463F" opacity=".16"/>';
    s += '<g class="flutua">' + imagem("diorama", 0, 0, 800, 520);
    s += '<g mask="url(#m-rio)">';
    s += '<path class="correnteza c1" d="' + d + '" stroke="' + COR.espuma + '" stroke-width="2" fill="none" stroke-dasharray="14 30" stroke-linecap="round" opacity=".55" transform="translate(0,-6)"/>';
    s += '<path class="correnteza c2" d="' + d + '" stroke="' + COR.espuma + '" stroke-width="1.6" fill="none" stroke-dasharray="8 40" stroke-linecap="round" opacity=".55" transform="translate(0,7)"/>';
    s += '<g id="pacotes"></g></g>';
    s += placa(0.315, 0.215, 82, r.bronze, COR.bronze) + placa(0.555, 0.715, 82, r.silver, "#7E979F") + placa(0.795, 0.235, 82, r.gold, COR.gold);
    s += "</g>"; /* flutua */
    s += '<g transform="translate(146,446) scale(1.6)">' + castor("na-cena") + "</g>";
    s += '<path id="rio-caminho" d="' + d + '" fill="none" stroke="none"/>';
    return s + "</svg>";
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
    ajustes: '<path d="M4 7h9M17 7h3M4 17h3M11 17h9"/><circle cx="15" cy="7" r="2.4"/><circle cx="9" cy="17" r="2.4"/>',
    som: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M15.5 9a4.2 4.2 0 0 1 0 6M18 6.5a8 8 0 0 1 0 11"/>',
    mudo: '<path d="M4 9.5v5h3.5L12 18.5v-13L7.5 9.5z"/><path d="M16 9.5l5 5M21 9.5l-5 5"/>',
    fechar: '<path d="M6 6l12 12M18 6L6 18"/>',
    certo: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
    estrela: '<path d="M12 3.5l2.6 5.4 5.9.8-4.3 4.1 1 5.9-5.2-2.8-5.2 2.8 1-5.9L3.5 9.7l5.9-.8z"/>',
    contrato: '<path d="M6 3h9l4 4v14H6z"/><path d="M14 3v5h5"/><path d="M9 13l2 2 4-4"/>',
    rejeito: '<path d="M4 7h16l-2 13H6z"/><path d="M9 4h6"/><path d="M10 11l4 4M14 11l-4 4"/>',
    lupa: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="M15.5 15.5L21 21"/>',
    cadeado: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
    rio: '<path d="M4 3c4 3 0 6 4 9s8 0 8 4-4 3-4 5"/><path d="M14 3c3 2 1 4 4 6"/>'
  };
  function icone(nome, classe) {
    return '<svg viewBox="0 0 24 24" class="icone ' + (classe || "") + '" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' + (ICONES[nome] || "") + "</svg>";
  }

  /* Retratos da equipe, em medalhas: o castor, o melro-d'água Brook (ave que só vive em rio limpo) e a rã-touro Reed. */
  var MEDALHA = { beaver: ["#BFE0E8", "#6FA9BC", "beaver-rosto", -56, -58, 112], brook: ["#E4EFD6", "#8FB07C", "brook", -60, -50, 120], reed: ["#F3E2BE", "#C99F62", "reed", -58, -58, 116] };
  function retrato(id) {
    var m = MEDALHA[id] || MEDALHA.beaver, k = MEDALHA[id] ? id : "beaver";
    return '<svg viewBox="-60 -60 120 120" class="retrato" aria-hidden="true" focusable="false">' +
      '<defs><radialGradient id="md-' + k + '" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="' + m[0] + '"/><stop offset="1" stop-color="' + m[1] + '"/></radialGradient>' +
      '<clipPath id="mc-' + k + '"><circle r="54"/></clipPath></defs>' +
      '<circle r="54" fill="url(#md-' + k + ')"/><g clip-path="url(#mc-' + k + ')">' + imagem(m[2], m[3], m[4], m[5], m[5]) + "</g>" +
      '<circle r="54" fill="none" stroke="#6E4E2C" stroke-width="5"/><circle r="54" fill="none" stroke="#B98A57" stroke-width="2"/></svg>';
  }

  /* Pacotes de dados descendo o rio. Mudam de cor ao passar por cada estação;
     de vez em quando um pacote duplicado é retirado na Silver (a "cheia de registros"). */
  function animarPacotes(raiz) {
    var caminho = raiz.querySelector("#rio-caminho");
    var grupo = raiz.querySelector("#pacotes");
    if (!caminho || !grupo || !caminho.getTotalLength) return { parar: function () {}, seguir: function () {} };
    var total = caminho.getTotalLength(), NS = "http://www.w3.org/2000/svg";
    var pacotes = [], N = 9, rodando = false, ultimo = 0, id = 0;
    function caixote(f) { return PASTA + "pacote-" + (f < 0.3 ? "cru" : f < 0.55 ? "bronze" : f < 0.78 ? "silver" : "gold") + ".webp"; }
    for (var i = 0; i < N; i++) {
      var g = document.createElementNS(NS, "g");
      g.setAttribute("class", "pacote");
      var r = document.createElementNS(NS, "image");
      r.setAttribute("x", "-14"); r.setAttribute("y", "-15"); r.setAttribute("width", "28"); r.setAttribute("height", "24");
      g.appendChild(r); grupo.appendChild(g);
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
        var im = pk.dup && f > 0.45 ? PASTA + "pacote-repetido.webp" : caixote(f);
        if (im !== pk.im) { pk.im = im; pk.r.setAttribute("href", im); }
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

  window.ARTE = { montarCena: montarCena, animarPacotes: animarPacotes, icone: icone, retrato: retrato, castor: castor, COR: COR, PASTA: PASTA };
})();
