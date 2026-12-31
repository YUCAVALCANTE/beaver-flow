// Roda antes do primeiro desenho da página: quem tem JavaScript vê a placa do jogo enquanto ele abre, não a lista de aulas
// (que continua ali para buscadores e para quem está sem JavaScript). Se o jogo não abrir em 8 segundos, a lista aparece.
document.documentElement.classList.add('com-js');
setTimeout(function () { document.documentElement.classList.remove('com-js'); }, 8000);
