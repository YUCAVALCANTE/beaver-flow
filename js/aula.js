/* Beaver.flow · páginas de aula: troca PT/EN pelos atributos data-pt/data-en, com a mesma escolha do jogo. */
"use strict";
(function () {
  var CHAVE = "code-fauna-idioma", atual = "pt", b = document.getElementById("b-idioma");
  function aplicar(l) {
    atual = l;
    document.documentElement.lang = l === "en" ? "en" : "pt-BR";
    document.querySelectorAll("[data-pt]").forEach(function (el) { el.textContent = el.getAttribute(l === "en" ? "data-en" : "data-pt"); });
    document.querySelectorAll("[data-aria-pt]").forEach(function (el) { el.setAttribute("aria-label", el.getAttribute(l === "en" ? "data-aria-en" : "data-aria-pt")); });
    if (b) { b.textContent = l === "en" ? "PT" : "EN"; b.setAttribute("aria-label", l === "en" ? "PT: mudar para português" : "EN: switch to English"); b.setAttribute("lang", l === "en" ? "pt" : "en"); }
    try { localStorage.setItem(CHAVE, l); } catch (e) { /* sem armazenamento */ }
  }
  if (b) b.addEventListener("click", function () { aplicar(atual === "en" ? "pt" : "en"); });
  var url = new URLSearchParams(location.search).get("lang"), salvo = null;
  try { salvo = localStorage.getItem(CHAVE); } catch (e) { /* sem armazenamento */ }
  var l = url === "en" || url === "pt" ? url : salvo;
  if (l === "en") aplicar("en");
})();
