// Beaver.flow: a missão em tela focada. Um passo por vez, barra de progresso no topo (o canal enchendo)
// e o botão principal preso embaixo. Dicas em três degraus: uma pergunta, onde olhar e, por fim, a resposta.
import { nomeCurto } from './nomes.js';
import { oiDaTela } from './espera.js';
import { tx, L, cel } from './i18n.js';
import { h, limpar, fala, anunciar, icone, retrato, papel, tabela } from './ui.js';
import * as E from './estado.js';
import { PASSOS, figura } from './passos.js';
import './lab.js';
import { codigo, comNomes } from './editor.js';
import { cabecaFoco, atualizarBarra, margemDoRio } from './foco.js';
import { castorVivo, reagir } from './mascote.js';
import { som } from './som.js';
import { vozDoBicho } from './voz.js';
import { ev } from './metricas.js';
import { xp, nivelMissao, mundoDe, proximaMissao, proximaAvancada } from './jornada.js';
import { idsGanhas, calcularConquistas, seloSVG } from './conquistas.js';

const ehExercicio = p => !['fala', 'ideia'].includes(p.tipo);

// Texto, código ou tabela que acompanha uma ideia (missões avançadas)
const extra = x => x.codigo ? h('figure', { class: 'ideia-codigo' }, codigo(tx(x.codigo), x.legenda ? tx(x.legenda) : L('Exemplo de código', 'Code example')), x.legenda ? h('figcaption', {}, tx(x.legenda)) : null)
  : x.tabela ? h('figure', { class: 'ideia-codigo' }, tabela(x.tabela.colunas.map(cel), x.tabela.linhas.map(l => l.map(cel)), { legenda: x.legenda ? tx(x.legenda) : undefined }), x.legenda ? h('figcaption', {}, tx(x.legenda)) : null)
    : h('p', { class: 'ideia-mais' }, tx(x));

// av = { def, estacao } abre uma missão do nível avançado: mesma tela, com a saída para a Grande Represa
export function abrirMissao(C, raiz, id, av = null) {
  const def = av ? av.def : C.missoes[id];
  const mundo = av ? null : mundoDe(C, id);
  const lugar = av ? `${L('Nível avançado', 'Advanced level')} · ${tx(av.estacao.nome)}` : mundo.projeto ? L('Projeto final', 'Final project') : `${L('Mundo', 'World')} ${String(mundo.n).padStart(2, '0')} · ${nomeCurto(mundo.nome)}`;
  const passos = def.passos;
  const reg = E.missao(id);
  const xpAntes = xp(reg);
  const ganhasAntes = new Set(idsGanhas(C, E.estado()));
  let i = Math.min(reg.passo || 0, passos.length - 1);
  if (i > 0) anunciar(L('Continuando de onde você parou.', 'Picking up where you left off.'));
  if (i === 0) ev('licao_inicio', { licao: id });

  const cab = cabecaFoco(i / passos.length, L('Progresso da missão', 'Mission progress'), av ? { href: '#/represa', nome: L('Sair para a Grande Represa', 'Leave to the Great Dam') } : undefined);
  const palco = h('main', { class: 'palco', id: 'principal', tabindex: '-1' });
  const barra = h('div', { class: 'barra-acao' });
  limpar(raiz).append(h('div', { class: `tela-missao ${av ? 'avancada' : `mundo-${mundo.n}`}` }, cab, h('div', { class: 'palco-rio' }, palco), margemDoRio(av ? av.estacao.arte : mundo.n), barra));
  oiDaTela(raiz.firstChild, () => [...raiz.querySelectorAll('.castor-margem .castor-vivo, .palco .castor-vivo')], b => reagir('feliz', b.parentElement));

  function mostrar() {
    E.salvarPasso(id, i);
    atualizarBarra(cab, i / passos.length);
    const p = passos[i];
    const chave = `${id}.${i}`;
    const cabecalho = h('p', { class: 'passo-onde' }, `${lugar} · ${tx(def.titulo)}`);
    limpar(barra);
    if (p.tipo === 'fala') {
      limpar(palco).append(h('section', { class: 'passo passo-fala' }, cabecalho,
        h('div', { class: 'fala-grande' }, retrato(p.quem, 'medalhao-g'), h('div', { class: 'balao-grande' }, h('p', { class: 'fala-quem' }, papel(p.quem)), h('h1', { class: 'fala-texto', tabindex: '-1' }, tx(p.texto))))));
      barra.append(botao(L('Seguir', 'Continue'), avancar));
      focar(); return;
    }
    if (p.tipo === 'ideia') {
      limpar(palco).append(h('section', { class: 'passo passo-ideia' }, cabecalho,
        h('h1', { class: 'ideia-tit', tabindex: '-1' }, tx(p.titulo)),
        fala(p.quem || 'beaver', h('p', {}, tx(p.texto))),
        p.figura ? figura(p.figura) : null, p.mais ? h('div', { class: 'ideia-corpo' }, p.mais.map(extra)) : null));
      barra.append(botao(L('Entendi, seguir', 'Got it, continue'), avancar));
      focar(); return;
    }
    // exercício
    let dicas = 0, resolvido = false;
    const fb = h('div', { class: 'retorno', role: 'status', 'aria-live': 'polite' });
    const caixaDicas = h('div', { class: 'dicas' });
    const ctx = { chave, mudou: () => { principal.disabled = !api.pronto(); }, enviar: () => { if (!principal.disabled) conferir(); }, previsao: v => { E.missao(id).previsoes[i] = v; E.salvar(); } };
    const fabrica = PASSOS[p.tipo];
    const api = fabrica(p, ctx);
    const pergunta = p.tipo === 'fluxo' ? p.pedido : p.pergunta;
    limpar(palco).append(h('section', { class: `passo passo-ex tipo-${p.tipo}${p.transf ? ' transf' : ''}` }, cabecalho,
      p.transf ? h('p', { class: 'faixa-transf' }, icone('rio'), h('span', {}, h('b', {}, L('Agora sem copiar. ', 'Now without copying. ')), av ? L('Você constrói, e as provas tentam quebrar.', 'You build it, and the checks try to break it.') : L('Um caso novo, para ver se a ideia ficou.', 'A new case, to see if the idea stuck.'))) : null,
      fala(p.quem || def.quem, h('h1', { class: 'pergunta', tabindex: '-1' }, p.tipo === 'sql' ? comNomes(tx(pergunta)) : tx(pergunta))),
      p.codigo ? codigo(tx(p.codigo), L('Código da pergunta', 'Code for the question')) : null,
      h('div', { class: 'area' }, api.el), fb, caixaDicas));
    const rotulo = api.rotuloBotao || L('Conferir', 'Check');
    const principal = botao(rotulo, () => conferir());
    principal.disabled = !api.pronto();
    const bDica = h('button', { type: 'button', class: 'btn alt b-dica', onclick: () => {
      if (dicas >= 3) return;
      dicas++; som('pista');
      caixaDicas.append(h('p', { class: `dica d${dicas}` }, h('b', {}, dicas === 3 ? L('Resposta: ', 'Answer: ') : L(`Dica ${dicas}: `, `Hint ${dicas}: `)), p.dicas[dicas - 1] ? tx(p.dicas[dicas - 1]) : L('uma solução possível. Leia, entenda cada parte e escreva a sua.', 'one possible solution. Read it, understand each part and write your own.')));
      if (!p.dicas[dicas - 1]) caixaDicas.append(...p.arquivos.map(a => h('div', { class: 'solucao' }, h('p', { class: 'fonte-nome' }, h('b', {}, a.nome)), codigo(a.solucao, L(`Solução de ${a.nome}`, `Solution for ${a.nome}`)))));
      bDica.textContent = dicas < 3 ? L(`Outra dica (${dicas + 1} de 3)`, `Another hint (${dicas + 1} of 3)`) : L('Sem mais dicas', 'No more hints');
      bDica.disabled = dicas >= 3;
      reagir('pensa');
    } }, L('Preciso de uma dica (1 de 3)', 'I need a hint (1 of 3)'));
    barra.append(bDica, principal);
    focar();

    let conferindo = false;
    async function conferir() {
      if (resolvido || conferindo) return;
      conferindo = true;
      let r = api.conferir();
      if (r instanceof Promise) { principal.disabled = true; r = await r.finally(() => { conferindo = false; principal.disabled = !api.pronto(); }); if (!principal.isConnected) return; } // saiu da tela enquanto rodava
      conferindo = false;
      if (r.ok === null) { // etapa intermediária (linhagem)
        limpar(fb).append(h('p', { class: 'fb ok' }, r.msg)); fb.className = 'retorno ok';
        principal.disabled = !api.pronto(); return;
      }
      ev('resposta', { licao: id, exercicio: `${id}.${p.transf ? 'T' : i}`, acertou: !!r.ok, detalhe: r.ok ? undefined : r.detalhe });
      if (r.ok) {
        resolvido = true;
        som('ok'); reagir('feliz');
        E.registrarEtapa(id, i, { pista: dicas, demo: dicas >= 3, transf: !!p.transf });
        limpar(fb).append(h('p', { class: 'fb-tit' }, icone('qualidade'), L('Certo!', 'Right!')), h('p', {}, r.msg));
        fb.className = 'retorno ok';
        limpar(barra).append(botao(i === passos.length - 1 ? L('Concluir a missão', 'Finish the mission') : L('Seguir', 'Continue'), avancar));
        barra.querySelector('button').focus();
      } else {
        som('erro'); reagir('erro');
        E.registrarErro(id, r.msg);
        limpar(fb).append(h('p', { class: 'fb-tit' }, L('Ainda não', 'Not yet')), h('p', {}, r.msg));
        fb.className = 'retorno erro';
      }
      anunciar(fb.textContent);
    }
  }

  function botao(txt, fn) { return h('button', { type: 'button', class: 'btn b-principal', onclick: () => { som('clique'); fn(); } }, txt); }
  function focar() { requestAnimationFrame(() => { (palco.querySelector('h1[tabindex]') || palco).focus({ preventScroll: true }); window.scrollTo(0, 0); }); }
  function avancar() { if (i < passos.length - 1) { i++; mostrar(); } else concluir(); }

  function concluir() {
    const primeira = !E.missao(id).concluida;
    E.concluirMissao(id);
    ev('licao_fim', { licao: id });
    atualizarBarra(cab, 1);
    som('fim');
    const r = E.missao(id), ganho = xp(r) - xpAntes, nv = nivelMissao(r);
    const novas = calcularConquistas(C, E.estado()).filter(c => c.ganha && !ganhasAntes.has(c.id));
    if (novas.length) setTimeout(() => som('conquista'), 900);
    setTimeout(() => { if (palco.querySelector('.passo-fim')) vozDoBicho(); }, 2000); // depois da música, o bicho comemora
    const prox = av ? proximaAvancada(C, id)?.id : proximaMissao(C);
    const nomesNivel = [null, [L('Reconhecer', 'Recognise'), L('Você concluiu vendo alguma resposta. Volte mais tarde sem ela para subir de nível.', 'You finished after seeing an answer. Come back later without it to level up.')],
      [L('Aplicar', 'Apply'), L('Você resolveu as etapas sozinho. Resolva o caso novo sem dica para chegar a Transferir.', 'You solved the steps on your own. Solve the new case without a hint to reach Transfer.')],
      [L('Transferir', 'Transfer'), L('Você resolveu tudo e ainda aplicou a ideia num caso novo, sem dica.', 'You solved everything and applied the idea to a new case, without a hint.')]];
    limpar(barra).append(
      av ? (prox ? h('a', { class: 'btn b-principal', href: `#/avancada/${prox}` }, L('Próxima missão', 'Next mission')) : null)
        : prox ? h('a', { class: 'btn b-principal', href: `#/missao/${prox}` }, L('Próxima missão', 'Next mission')) : h('a', { class: 'btn b-principal', href: '#/certificado' }, L('Ver o certificado', 'See the certificate')),
      av ? h('a', { class: `btn ${prox ? 'alt' : 'b-principal'}`, href: '#/represa' }, L('Voltar à represa', 'Back to the dam')) : h('a', { class: 'btn alt', href: '#/mapa' }, L('Voltar ao mapa', 'Back to the map')));
    limpar(palco).append(h('section', { class: 'passo passo-fim' },
      h('div', { class: 'fim-cena', 'aria-hidden': 'true' }, castorVivo('castor-fim'), h('span', { class: 'confete' }, Array.from({ length: 14 }, () => h('i', {})))),
      h('h1', { tabindex: '-1' }, L('Missão concluída', 'Mission complete')),
      h('p', { class: 'fim-tit' }, tx(def.titulo)),
      h('ul', { class: 'fim-placar' },
        h('li', {}, h('b', {}, `+${ganho}`), h('span', {}, 'XP')),
        nv ? h('li', {}, h('b', {}, nomesNivel[nv][0]), h('span', {}, L('nível da missão', 'mission level'))) : null),
      nv ? h('p', { class: 'fim-exp' }, nomesNivel[nv][1]) : null,
      novas.length ? h('div', { class: 'fim-selos' }, h('p', { class: 'rotulo-lab' }, L('Conquista nova', 'New achievement')), novas.map(c => h('p', { class: 'fim-selo' }, seloSVG(c, true), h('b', {}, L(c.nome.pt, c.nome.en))))) : null,
      primeira && !prox && !av ? h('p', { class: 'fim-exp' }, L('Você chegou ao fim do rio. O certificado está pronto.', 'You reached the end of the river. Your certificate is ready.')) : null));
    reagir('comemora');
    focar();
  }

  mostrar();
}
