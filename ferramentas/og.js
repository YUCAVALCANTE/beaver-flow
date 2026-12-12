"use strict";
document.getElementById("cena").innerHTML = window.ARTE.montarCena();
window.ARTE.animarPacotes(document.getElementById("cena"));
document.documentElement.classList.add("sem-movimento");
