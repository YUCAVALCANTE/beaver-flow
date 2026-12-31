// Beaver.flow: revisão espaçada (caixas de Leitner) e o teste "Já sei um pouco".
// As perguntas são as escolhas das próprias missões. Na revisão, só entram missões já concluídas;
// acertar empurra a pergunta para mais longe (1, 3, 7, 16 e 35 dias) e errar a traz de volta.
import { nomeCurto } from './nomes.js';
import { tx, L } from './i18n.js';
import { h, limpar, fala, anunciar, icone } from './ui.js';
import * as E from './estado.js';
import { PASSOS } from './passos.js';
import { cabecaFoco, atualizarBarra, margemDoRio } from './foco.js';
import { castorVivo, reagir } from './mascote.js';
import { som } from './som.js';
import { ev } from './metricas.js';

export const INTERV = [1, 1, 3, 7, 16, 35];
const diaDe = ms => Math.floor((ms - new Date(ms).getTimezoneOffset() * 60000) / 86400000);

export function itensDisponiveis(C) {
  const st = E.estado(), itens = [];
  for (const mid of C.ordem) {
    const reg = st.missoes[mid];
    if (!reg?.concluida) continue;
    const desde = reg.concluidaEm ? diaDe(reg.concluidaEm) : E.hoje() - 1;
    C.missoes[mid].passos.forEach((p, i) => { if (['escolha', 'cenario', 'particao'].includes(p.tipo)) itens.push({ id: `${mid}.${i}`, mid, i, p, desde }); });
  }
  return itens;
}
export function itensDevidos(C) {
  const d = E.hoje(), rev = E.estado().revisao || {};
  return itensDisponiveis(C).filter(it => { const r = rev[it.id]; return r ? d - r.t >= INTERV[r.b] : d - it.desde >= 1; })
    .sort((a, b) => ((rev[a.id]?.b ?? -1) - (rev[b.id]?.b ?? -1)) || ((rev[a.id]?.t ?? a.desde) - (rev[b.id]?.t ?? b.desde)));
}

// Sessão de perguntas em tela focada. aoResponder(item, ok) volta false para parar (usado no diagnóstico).
function sessao(raiz, { titulo, itens, aoResponder, aoFim }) {
  let k = 0, acertos = 0;
  const cab = cabecaFoco(0, titulo);
  const palco = h('main', { class: 'palco', id: 'principal', tabindex: '-1' });
  const barra = h('div', { class: 'barra-acao' });
  limpar(raiz).append(h('div', { class: 'tela-missao tela-quiz' }, cab, h('div', { class: 'palco-rio' }, palco), margemDoRio(), barra));
  const proximo = () => {
    atualizarBarra(cab, k / itens.length);
    if (k >= itens.length) return aoFim(acertos, k, palco, barra);
    const it = itens[k];
    const fb = h('div', { class: 'retorno', role: 'status', 'aria-live': 'polite' });
    const ctx = { chave: `q${it.id}`, mudou: () => { b.disabled = !api.pronto(); } };
    const api = PASSOS[it.p.tipo](it.p, ctx);
    limpar(palco).append(h('section', { class: 'passo passo-ex' }, h('p', { class: 'passo-onde' }, `${titulo} · ${k + 1} / ${itens.length}`),
      fala(it.p.quem || 'beaver', h('h1', { class: 'pergunta', tabindex: '-1' }, tx(it.p.pergunta))), h('div', { class: 'area' }, api.el), fb));
    const b = h('button', { type: 'button', class: 'btn b-principal', disabled: true, onclick: () => {
      const r = api.conferir();
      som(r.ok ? 'ok' : 'erro'); reagir(r.ok ? 'feliz' : 'erro');
      if (r.ok) acertos++;
      const seguir = aoResponder(it, r.ok) !== false;
      limpar(fb).append(h('p', { class: 'fb-tit' }, r.ok ? L('Certo!', 'Right!') : L('Não era essa', 'Not that one')), h('p', {}, r.msg));
      fb.className = `retorno ${r.ok ? 'ok' : 'erro'}`;
      anunciar(fb.textContent);
      limpar(barra).append(h('button', { type: 'button', class: 'btn b-principal', onclick: () => { k = seguir ? k + 1 : itens.length; proximo(); } }, L('Seguir', 'Continue')));
      barra.querySelector('button').focus();
    } }, L('Conferir', 'Check'));
    limpar(barra).append(b);
    requestAnimationFrame(() => palco.querySelector('h1')?.focus({ preventScroll: true }));
  };
  proximo();
}

export function telaRevisao(C, raiz) {
  let itens = itensDevidos(C).slice(0, 5), treino = false;
  if (!itens.length) { itens = itensDisponiveis(C).sort(() => Math.random() - 0.5).slice(0, 5); treino = true; }
  if (!itens.length) {
    limpar(raiz).append(h('main', { class: 'pagina-simples', id: 'principal', tabindex: '-1' }, h('div', { class: 'placa-madeira placa-com-castor' },
      h('div', { class: 'placa-castor', 'aria-hidden': 'true' }, castorVivo('castor-placa')),
      h('h1', {}, L('Revisão', 'Review')), h('p', {}, L('A revisão começa depois da primeira missão concluída: as perguntas voltam em dias espaçados, para a ideia ficar.', 'Review starts after your first completed mission: questions come back on spaced days, so the idea sticks.')),
      h('a', { class: 'btn b-principal', href: '#/mapa' }, L('Ir para o mapa', 'Go to the map')))));
    return;
  }
  ev('treino', { detalhe: treino ? 'livre' : 'devida' });
  sessao(raiz, {
    titulo: treino ? L('Treino livre', 'Free practice') : L('Revisão do dia', 'Today\'s review'), itens,
    aoResponder: (it, ok) => { if (!treino) E.responderRevisao(it.id, ok); },
    aoFim: (a, n, palco, barra) => {
      E.concluirRevisao(); som('fim'); reagir('comemora');
      limpar(palco).append(h('section', { class: 'passo passo-fim' }, h('div', { class: 'fim-cena', 'aria-hidden': 'true' }, castorVivo('castor-fim')),
        h('h1', { tabindex: '-1' }, L('Revisão feita', 'Review done')), h('p', { class: 'fim-tit' }, L(`${a} de ${n} certas.`, `${a} of ${n} right.`)),
        h('p', { class: 'fim-exp' }, L('As que você errou voltam amanhã; as certas, mais para a frente.', 'The ones you missed come back tomorrow; the right ones, later on.'))));
      limpar(barra).append(h('a', { class: 'btn b-principal', href: '#/mapa' }, L('Voltar ao mapa', 'Back to the map')));
      palco.querySelector('h1').focus();
    },
  });
}

// "Já sei um pouco": duas perguntas por mundo, em ordem; para no primeiro erro e libera os mundos certos.
export function telaDiagnostico(C, raiz) {
  const itens = C.diag.flatMap(d => d.perguntas.map(q => ({ id: `${q.missao}.${q.passo}`, mundo: d.mundo, p: C.missoes[q.missao].passos[q.passo] })));
  let ultimoOk = 0;
  const certosPorMundo = {};
  sessao(raiz, {
    titulo: L('Já sei um pouco', 'I know a bit'), itens,
    aoResponder: (it, ok) => {
      if (!ok) return false;
      certosPorMundo[it.mundo] = (certosPorMundo[it.mundo] || 0) + 1;
      if (certosPorMundo[it.mundo] === 2) ultimoOk = it.mundo;
      return true;
    },
    aoFim: (a, n, palco, barra) => {
      E.liberar(ultimoOk);
      ev('treino', { detalhe: `diagnostico ${ultimoOk}` });
      som(ultimoOk ? 'fim' : 'ok'); reagir('comemora');
      const m = C.mundos.find(x => x.n === ultimoOk);
      limpar(palco).append(h('section', { class: 'passo passo-fim' }, h('div', { class: 'fim-cena', 'aria-hidden': 'true' }, castorVivo('castor-fim')),
        h('h1', { tabindex: '-1' }, ultimoOk ? L('Rio liberado', 'River opened') : L('Vamos da nascente', 'Let\'s start at the source')),
        h('p', { class: 'fim-exp' }, ultimoOk
          ? L(`Você mostrou que já conhece até o mundo ${String(ultimoOk).padStart(2, '0')} (${nomeCurto(m.nome)}). As ilhas até ele estão abertas e o seu próximo passo é o mundo seguinte. Dá para voltar em qualquer uma.`, `You showed you already know up to world ${String(ultimoOk).padStart(2, '0')} (${nomeCurto(m.nome)}). The islands up to it are open and your next step is the following world. You can go back to any of them.`)
          : L('Sem problema: o jogo começa do zero e explica cada ideia. Nada do que você respondeu conta contra você.', 'No problem: the game starts from scratch and explains every idea. Nothing you answered counts against you.'))));
      limpar(barra).append(h('a', { class: 'btn b-principal', href: '#/mapa' }, L('Ver o mapa do rio', 'See the river map')));
      palco.querySelector('h1').focus();
    },
  });
}
