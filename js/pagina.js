/* Página da ementa do Beaver.flow: idioma, ementa, rio do mapa, animações e acessibilidade. */
"use strict";

(function () {
  var E = window.EMENTA, T = window.TEXTOS, A = window.ARTE;
  var CHAVE_IDIOMA = "beaver-flow:idioma", CHAVE_MOV = "beaver-flow:movimento";
  var idioma = lerIdioma();
  var movimento = lerMovimento();
  var pacotes = null, cenaVisivel = true;

  function guardar(chave, valor) { try { localStorage.setItem(chave, valor); } catch (e) { /* modo privado */ } }
  function ler(chave) { try { return localStorage.getItem(chave); } catch (e) { return null; } }
  function lerIdioma() {
    var salvo = ler(CHAVE_IDIOMA);
    if (salvo === "pt" || salvo === "en") return salvo;
    var q = new URLSearchParams(location.search).get("lang");
    if (q === "en" || q === "pt") return q;
    return (navigator.language || "pt").toLowerCase().indexOf("pt") === 0 ? "pt" : "en";
  }
  function lerMovimento() {
    var salvo = ler(CHAVE_MOV);
    if (salvo === "on") return true;
    if (salvo === "off") return false;
    return !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);
  }
  function t(chave) { return (T[idioma] && T[idioma][chave]) || T.pt[chave] || chave; }
  function tx(obj) { return obj[idioma] || obj.pt; }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; });
  }
  function $(sel) { return document.querySelector(sel); }

  /* ---------- textos fixos ---------- */
  function aplicarTextos() {
    document.documentElement.lang = idioma === "pt" ? "pt-BR" : "en";
    document.title = t("tituloPagina");
    var desc = document.querySelector('meta[name="description"]');
    if (desc) desc.setAttribute("content", t("descricao"));
    document.querySelectorAll("[data-t]").forEach(function (el) { el.textContent = t(el.getAttribute("data-t")); });
    document.querySelectorAll("[data-t-aria]").forEach(function (el) { el.setAttribute("aria-label", t(el.getAttribute("data-t-aria"))); });
    document.querySelectorAll("[data-cena-t]").forEach(function (el) { el.textContent = t(el.getAttribute("data-cena-t")); });
    atualizarBotaoMovimento();
  }

  /* ---------- ementa ---------- */
  function mundoPorNumero(n) { return E.mundos.filter(function (m) { return m.n === n; })[0]; }

  function montarEmenta() {
    var abertos = {};
    document.querySelectorAll(".mundo-botao[aria-expanded='true']").forEach(function (b) { abertos[b.getAttribute("data-n")] = true; });
    var lado = 0, h = "";
    E.atos.forEach(function (ato) {
      h += '<section class="ato ato-' + ato.id + '" aria-labelledby="ato-' + ato.id + '">';
      h += '<header class="ato-cab revelar"><span class="ato-num">' + esc(t("ato")) + " " + ato.n + "</span>";
      h += '<h3 id="ato-' + ato.id + '">' + esc(tx(ato.nome)) + "</h3><p>" + esc(tx(ato.texto)) + "</p></header>";
      h += '<ol class="mundos">';
      ato.mundos.forEach(function (n) {
        var m = mundoPorNumero(n), aberto = !!abertos[n];
        h += '<li class="mundo revelar ' + (lado++ % 2 ? "direita" : "esquerda") + '" data-mundo="' + m.n + '">';
        h += '<span class="no" aria-hidden="true"></span>';
        h += '<article class="mundo-cartao">';
        h += '<h4><button type="button" class="mundo-botao" data-n="' + m.n + '" aria-expanded="' + aberto + '" aria-controls="det-' + m.n + '">';
        h += '<span class="mundo-num" aria-hidden="true">' + m.n + "</span>";
        h += '<span class="mundo-ico"><img src="' + A.PASTA + "ilha-" + Number(m.n) + '.webp" alt="" width="680" height="458" loading="lazy"></span>';
        h += '<span class="mundo-tit"><span class="so-leitor">' + esc(t("mundo")) + " " + m.n + ": </span><b>" + esc(m.nome) + "</b><small>" + esc(tx(m.competencia)) + "</small></span>";
        h += '<span class="mundo-seta" aria-hidden="true"></span></button></h4>';
        h += '<div class="mundo-det" id="det-' + m.n + '"' + (aberto ? "" : " hidden") + "><dl>";
        h += "<dt>" + esc(t("missao")) + "</dt><dd>" + esc(tx(m.missao)) + "</dd>";
        h += "<dt>" + esc(t("evidencia")) + "</dt><dd>" + esc(tx(m.evidencia)) + "</dd>";
        h += '</dl><p><a class="tag-breve" href="../#/mapa">' + esc(t("emBreve")) + "</a></p></div>";
        h += "</article></li>";
      });
      h += "</ol></section>";
    });
    $("#atos").innerHTML = h;
    observarRevelar();
    atualizarAbrirTodos();
    requestAnimationFrame(desenharRio);
  }

  function alternarMundo(botao, abrir) {
    var det = document.getElementById(botao.getAttribute("aria-controls"));
    var aberto = typeof abrir === "boolean" ? abrir : botao.getAttribute("aria-expanded") !== "true";
    botao.setAttribute("aria-expanded", String(aberto));
    det.hidden = !aberto;
    botao.closest(".mundo").classList.toggle("aberto", aberto);
  }

  function atualizarAbrirTodos() {
    var bs = document.querySelectorAll(".mundo-botao");
    var todos = bs.length && Array.prototype.every.call(bs, function (b) { return b.getAttribute("aria-expanded") === "true"; });
    var b = $("#b-abrir-todos");
    b.textContent = t(todos ? "fecharTodos" : "abrirTodos");
    b.setAttribute("data-t", todos ? "fecharTodos" : "abrirTodos");
    b.setAttribute("aria-pressed", String(!!todos));
  }

  /* ---------- rio que liga os mundos ---------- */
  function desenharRio() {
    var mapa = $("#rio-mapa"), svg = $("#rio-linha");
    if (!mapa || !svg) return;
    /* posições pelo layout (offset), sem as transformações da animação de entrada */
    var nos = Array.prototype.map.call(document.querySelectorAll(".mundo .no"), function (n) {
      var x = n.offsetWidth / 2, y = n.offsetHeight / 2, el = n;
      while (el && el !== mapa) { x += el.offsetLeft; y += el.offsetTop; el = el.offsetParent; }
      return [x, y];
    });
    if (!nos.length) return;
    var w = mapa.clientWidth, hgt = mapa.scrollHeight;
    /* nasce atrás da placa do primeiro ato */
    var placa1 = mapa.querySelector(".ato-cab"), topo = placa1 ? placa1.offsetTop + placa1.offsetHeight / 2 : 0;
    for (var pai = placa1 && placa1.offsetParent; pai && pai !== mapa; pai = pai.offsetParent) topo += pai.offsetTop;
    var pontos = [[nos[0][0], topo]].concat(nos);
    var d = "M" + pontos[0][0].toFixed(1) + "," + pontos[0][1].toFixed(1);
    /* o rio passa por cada mundo e faz uma curva entre um e outro (meandro) */
    var forca = Math.min(1, w / 1000) * 0.36;
    for (var i = 1; i < pontos.length; i++) {
      var a = pontos[i - 1], b = pontos[i], dy = b[1] - a[1], lado = (i % 2 ? 1 : -1) * dy * forca;
      d += " C" + (a[0] + lado).toFixed(1) + "," + (a[1] + dy * 0.35).toFixed(1) + " " + (b[0] + lado).toFixed(1) + "," + (b[1] - dy * 0.35).toFixed(1) + " " + b[0].toFixed(1) + "," + b[1].toFixed(1);
    }
    svg.setAttribute("viewBox", "0 0 " + w + " " + hgt);
    svg.setAttribute("width", w); svg.setAttribute("height", hgt);
    svg.innerHTML = '<defs><pattern id="p-agua" width="480" height="200" patternUnits="userSpaceOnUse"><image href="' + A.PASTA + 'agua.webp" width="480" height="200" preserveAspectRatio="none"/></pattern></defs>' +
      '<path class="rio-margem" d="' + d + '"/>' +
      '<path class="rio-agua" d="' + d + '"/>' +
      '<path class="rio-cheio" id="rio-cheio" d="' + d + '"/>' +
      '<path class="rio-brilho" d="' + d + '"/>' + lago(nos[nos.length - 1]);
    var cheio = $("#rio-cheio");
    var L = cheio.getTotalLength();
    cheio.style.strokeDasharray = L + " " + L;
    cheio.setAttribute("data-l", L);
    encherRio();
  }

  /* o rio termina num lago, com seixos na beira */
  function lago(fim) {
    var x = fim[0], y = fim[1] + 30, r = Math.min(74, x + 14), s = "";
    s += '<ellipse cx="' + x + '" cy="' + y + '" rx="' + r + '" ry="36" fill="#DCC598"/><ellipse cx="' + x + '" cy="' + y + '" rx="' + (r - 7) + '" ry="29" fill="#C6E6EC"/><ellipse cx="' + x + '" cy="' + y + '" rx="' + (r - 11) + '" ry="25" fill="url(#p-agua)"/>';
    for (var i = 0; i < 9; i++) { var a = 0.25 + i * 0.33; s += '<ellipse cx="' + (x + Math.cos(a) * (r - 3)).toFixed(1) + '" cy="' + (y + Math.sin(a) * 33).toFixed(1) + '" rx="' + (4 + i % 3 * 1.6) + '" ry="' + (3 + i % 3) + '" fill="' + ["#A3A79B", "#8B938B", "#C2BEAC"][i % 3] + '"/>'; }
    return s;
  }

  function encherRio() {
    var cheio = $("#rio-cheio"), mapa = $("#rio-mapa");
    if (!cheio || !mapa) return;
    var L = +cheio.getAttribute("data-l"), r = mapa.getBoundingClientRect();
    var vista = window.innerHeight * 0.6;
    var prog = Math.max(0, Math.min(1, (vista - r.top) / r.height));
    cheio.style.strokeDashoffset = String(L * (1 - prog));
    document.querySelectorAll(".mundo").forEach(function (m) {
      var no = m.querySelector(".no").getBoundingClientRect();
      m.classList.toggle("alcancado", no.top < vista);
    });
  }

  /* ---------- como funciona ---------- */
  function montarMissao() {
    $("#ciclo").innerHTML = E.ciclo.map(function (c, i) {
      return '<li class="etapa revelar"><span class="etapa-ico">' + A.icone(["agenda", "qualidade", "fluxo", "corredeira", "rastro"][i]) + '</span><span class="etapa-num"><span class="so-leitor">' + esc(t("etapa")) + " </span>0" + (i + 1) + '</span><span class="etapa-txt">' + esc(tx(c)) + "</span></li>";
    }).join("") + '<li class="ciclo-cano" aria-hidden="true"><span class="gota-cano g1"></span><span class="gota-cano g2"></span><span class="gota-cano g3"></span></li>';
    $("#missoes").innerHTML = E.missoes.map(function (m, i) {
      return '<article class="cartao-missao revelar"><p class="sobretitulo">' + esc(t("missaoReferencia")) + " " + (i + 1) + "</p><h3>" + esc(tx(m.nome)) + "</h3><p>" + esc(tx(m.texto)) + "</p></article>";
    }).join("");
    $("#projeto-final").textContent = tx(E.projetoFinal);
    $("#av-estacoes").innerHTML = E.avancado.map(function (e) {
      return '<li class="av-estacao revelar"><img src="' + A.PASTA + e.arte + '.webp" alt="" width="680" height="458" loading="lazy"><div><h3>' + esc(tx(e.nome)) + "</h3><p>" + esc(tx(e.tema)) + "</p><ul>" + e.missoes.map(function (m) {
        return "<li><b>" + esc(tx(m.titulo)) + "</b> " + esc(tx(m.resumo)) + " <small>" + esc(m.mundo > 10 ? t("avAbreProjeto") : t("avAbre") + " " + (m.mundo < 10 ? "0" : "") + m.mundo) + ".</small></li>";
      }).join("") + "</ul></div></li>";
    }).join("");
    $("#personagens").innerHTML = E.personagens.map(function (p) {
      return '<article class="personagem revelar personagem-' + p.id + '">' + A.retrato(p.id) + "<h3>" + esc(p.nome) + "</h3><p>" + esc(tx(p.papel)) + "</p></article>";
    }).join("");
    observarRevelar();
  }

  /* ---------- diorama ---------- */
  function montarCena() {
    var palco = $("#cena");
    palco.innerHTML = A.montarCena({ bronze: t("bronze"), silver: t("silver"), gold: t("gold") });
    pacotes = A.animarPacotes(palco);
    if ("IntersectionObserver" in window) {
      new IntersectionObserver(function (es) {
        cenaVisivel = es[0].isIntersecting;
        controlarPacotes();
      }).observe(palco);
    }
    document.addEventListener("visibilitychange", controlarPacotes);
    controlarPacotes();
  }
  function controlarPacotes() {
    if (!pacotes) return;
    if (movimento && cenaVisivel && !document.hidden) pacotes.seguir(); else pacotes.parar();
  }

  /* ---------- movimento ---------- */
  function aplicarMovimento() {
    document.documentElement.classList.toggle("sem-movimento", !movimento);
    atualizarBotaoMovimento();
    controlarPacotes();
  }
  function atualizarBotaoMovimento() {
    var b = $("#b-movimento");
    if (!b) return;
    b.setAttribute("aria-pressed", String(!movimento));
    var span = b.querySelector("[data-t]");
    span.setAttribute("data-t", movimento ? "movimentoBotao" : "movimentoBotaoParado");
    span.textContent = t(movimento ? "movimentoBotao" : "movimentoBotaoParado");
  }

  /* ---------- revelar ao rolar ---------- */
  var observador = null;
  function observarRevelar() {
    var els = document.querySelectorAll(".revelar:not(.visivel)");
    if (!("IntersectionObserver" in window)) { els.forEach(function (e) { e.classList.add("visivel"); }); return; }
    if (!observador) {
      observador = new IntersectionObserver(function (es) {
        es.forEach(function (e) { if (e.isIntersecting) { e.target.classList.add("visivel"); observador.unobserve(e.target); } });
      }, { rootMargin: "0px 0px -8% 0px" });
    }
    els.forEach(function (e) { observador.observe(e); });
  }

  /* ---------- eventos ---------- */
  function ligar() {
    $("#b-idioma").addEventListener("click", function () {
      idioma = idioma === "pt" ? "en" : "pt";
      guardar(CHAVE_IDIOMA, idioma);
      aplicarTextos(); montarEmenta(); montarMissao();
    });
    $("#b-movimento").addEventListener("click", function () {
      movimento = !movimento;
      guardar(CHAVE_MOV, movimento ? "on" : "off");
      aplicarMovimento();
    });
    $("#atos").addEventListener("click", function (ev) {
      var b = ev.target.closest(".mundo-botao");
      if (!b) return;
      alternarMundo(b);
      atualizarAbrirTodos();
      requestAnimationFrame(desenharRio);
    });
    $("#b-abrir-todos").addEventListener("click", function () {
      var bs = document.querySelectorAll(".mundo-botao");
      var abrir = !Array.prototype.every.call(bs, function (b) { return b.getAttribute("aria-expanded") === "true"; });
      bs.forEach(function (b) { alternarMundo(b, abrir); });
      atualizarAbrirTodos();
      requestAnimationFrame(desenharRio);
    });
    var agendado = false;
    window.addEventListener("scroll", function () {
      if (agendado) return; agendado = true;
      requestAnimationFrame(function () { agendado = false; encherRio(); document.body.classList.toggle("rolou", window.scrollY > 8); });
    }, { passive: true });
    var tempo = null;
    window.addEventListener("resize", function () { clearTimeout(tempo); tempo = setTimeout(desenharRio, 120); });
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(desenharRio);
    window.addEventListener("load", desenharRio);
  }

  aplicarTextos();
  montarCena();
  montarEmenta();
  montarMissao();
  aplicarMovimento();
  ligar();
  aplicarTextos();
})();
