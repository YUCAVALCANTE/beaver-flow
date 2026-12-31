// Beaver.flow: a Grande Represa, o lugar do nível avançado. Rio abaixo do curso, a barragem inteira com as suas seis
// estações: a cena com as placas em cima e, embaixo, cada estação com as pedras das missões. A ordem é livre.
// Não mexe no curso: as missões daqui ficam em estado.avancado e não contam para o mapa nem para o certificado.
import { nomeCurto } from './nomes.js';
import { tx, L } from './i18n.js';
import { h, limpar, icone, fala } from './ui.js';
import * as E from './estado.js';
import { AVANCADAS, ESTACOES } from '../../conteudo/avancado/indice.js';
import { ilhaSVG, desenharRio } from './ilhas.js';
import { avancadaAberta, avancadasFeitas, proximaAvancada, cursoFeito } from './jornada.js';
import { abrirMissao } from './missao.js';

const dois = n => String(n).padStart(2, '0');
const TOTAL = AVANCADAS.length;
const nomeMundo = (C, n) => { const m = C.mundos.find(x => x.n === n); return m.projeto ? L('o projeto final', 'the final project') : L(`o mundo ${dois(n)}, ${nomeCurto(m.nome)}`, `world ${dois(n)}, ${nomeCurto(m.nome)}`); };
const abertas = C => AVANCADAS.filter(m => avancadaAberta(C, m)).length;

// O que falta para abrir a próxima, em uma frase
function falta(C) {
  if (cursoFeito(C)) return '';
  const m = AVANCADAS.find(x => !avancadaAberta(C, x));
  return m ? L(`Conclua ${nomeMundo(C, m.mundo)} para abrir “${tx(m.titulo)}”.`, `Complete ${nomeMundo(C, m.mundo)} to open “${tx(m.titulo)}”.`) : '';
}
const cena = () => h('img', { class: 'represa-img', src: 'img/maquete/represa.webp', alt: '', width: '2200', height: '860', loading: 'lazy' });

// A entrada, no início e no fim do mapa: a represa à vista, mesmo antes de abrir
export function convite(C) {
  const n = abertas(C), feitas = avancadasFeitas(), f = falta(C);
  return h('section', { class: `convite${n ? '' : ' distante'}`, 'aria-labelledby': 'gr-t' }, h('div', { class: 'convite-cena', 'aria-hidden': 'true' }, cena()),
    h('div', { class: 'placa-madeira convite-placa' }, h('p', { class: 'placa-sobre' }, L('Nível avançado', 'Advanced level')), h('h2', { id: 'gr-t' }, L('A Grande Represa', 'The Great Dam')),
      h('p', {}, L(`Rio abaixo do curso, ${TOTAL} missões em que você escreve o código e as provas tentam quebrar: carga incremental, histórico, DAG, streaming, custo e um projeto inteiro.`, `Downriver from the course, ${TOTAL} missions where you write the code and the checks try to break it: incremental loads, history, DAGs, streaming, cost and a whole project.`)),
      h('p', { class: 'convite-conta' }, n ? L(`${n} de ${TOTAL} abertas · ${feitas} ${feitas === 1 ? 'concluída' : 'concluídas'}`, `${n} of ${TOTAL} open · ${feitas} completed`) : L('Ainda fechada. ', 'Still closed. ') + f),
      h('a', { class: 'btn b-principal', href: '#/represa' }, n ? L('Descer até a represa', 'Go down to the dam') : L('Ver a represa', 'See the dam'))));
}

export function telaRepresa(C, raiz, rodape) {
  const st = E.estado().avancado, feitas = avancadasFeitas(), prox = proximaAvancada(C), f = falta(C);
  const lista = h('ol', { class: 'ilhas estacoes' });
  ESTACOES.forEach((e, k) => {
    const ms = AVANCADAS.filter(m => m.estacao === e.id), ok = ms.filter(m => st[m.id]?.concluida).length, ab = ms.filter(m => avancadaAberta(C, m)).length;
    const estado = ok === ms.length ? 'feito' : ab ? 'aberto' : 'travado';
    lista.append(h('li', { class: `ilha ${k % 2 ? 'dir' : 'esq'} ${estado}${e.id === 'represa' ? ' projeto' : ''}`, id: `estacao-${e.id}` },
      h('div', { class: 'ilha-arte', 'aria-hidden': 'true', arte: ilhaSVG(e.arte) }), estado === 'travado' ? h('span', { class: 'neblina', 'aria-hidden': 'true' }) : null,
      h('div', { class: 'ilha-placa' }, h('h2', { tabindex: '-1' }, e.id === 'represa' ? h('span', { class: 'ilha-num' }, icone('estrela')) : null, h('span', {}, tx(e.nome))), h('p', { class: 'ilha-comp' }, tx(e.tema)),
        h('p', { class: `ilha-estado e-${estado}` }, estado === 'feito' ? L('Concluída', 'Completed') : estado === 'travado' ? L('Ainda fechada', 'Still closed') : L(`${ok} de ${ms.length}`, `${ok} of ${ms.length}`)),
        h('ul', { class: 'pedras', 'aria-label': L(`Missões: ${tx(e.nome)}`, `Missions: ${tx(e.nome)}`) }, ms.map(m => {
          const r = st[m.id], feita = r?.concluida, aberta = avancadaAberta(C, m);
          const dentro = [h('span', { class: 'pedra-marca', 'aria-hidden': 'true' }, feita ? icone('certo') : aberta ? '' : icone('cadeado')),
            h('span', { class: 'pedra-txt' }, tx(m.titulo), h('small', {}, aberta ? tx(m.resumo) : L(`Abre quando você concluir ${nomeMundo(C, m.mundo)}.`, `Opens when you complete ${nomeMundo(C, m.mundo)}.`))),
            h('span', { class: 'so-leitor' }, feita ? L(' (concluída)', ' (completed)') : aberta ? '' : L(' (fechada)', ' (closed)'))];
          return h('li', {}, aberta ? h('a', { class: `pedra${feita ? ' ok' : ''}${m === prox ? ' atual' : ''}`, href: `#/avancada/${m.id}` }, dentro) : h('span', { class: 'pedra travada' }, dentro));
        })))));
  });
  const rio = h('div', { class: 'rio-fundo', 'aria-hidden': 'true' }), mapa = h('div', { class: 'mapa-rio' }, rio, lista);
  const ir = id => { const el = document.getElementById(`estacao-${id}`); el.scrollIntoView({ block: 'center', behavior: document.documentElement.classList.contains('sem-movimento') ? 'instant' : 'smooth' }); el.querySelector('h2').focus({ preventScroll: true }); };
  limpar(raiz).append(h('main', { id: 'principal', tabindex: '-1', class: 'pagina-mapa pagina-represa' },
    h('section', { class: 'represa-cena', 'aria-labelledby': 'rp-t' },
      h('div', { class: 'wrap represa-cab' }, h('p', { class: 'placa-sobre' }, L('Nível avançado', 'Advanced level')), h('h1', { id: 'rp-t', tabindex: '-1' }, L('A Grande Represa', 'The Great Dam'))),
      h('div', { class: 'represa-quadro' }, cena(), h('span', { class: 'represa-brilho', 'aria-hidden': 'true' }),
        h('div', { class: 'represa-placas', role: 'group', 'aria-label': L('Estações da represa', 'Dam stations') }, ESTACOES.map(e => h('button', { type: 'button', class: `placa-estacao pe-${e.id}`, onclick: () => ir(e.id) }, tx(e.nome)))))),
    h('div', { class: 'wrap represa-fala' }, fala('beaver', h('p', {}, cursoFeito(C)
      ? L('Você já conhece o rio, então aqui está tudo aberto. Comece pela estação que o seu trabalho pede. Nesta represa a gente escreve o código, e as provas repetem a carga, atrasam a água e cortam a luz.', 'You already know the river, so everything here is open. Start with the station your work calls for. At this dam we write the code, and the checks repeat the load, delay the water and cut the power.')
      : L('Aqui a gente escreve o código, e as provas repetem a carga, atrasam a água e cortam a luz. Cada mundo que você conclui no rio abre missões nesta represa. O curso e o certificado não dependem dela.', 'Here we write the code, and the checks repeat the load, delay the water and cut the power. Each world you complete on the river opens missions at this dam. The course and the certificate do not depend on it.')),
      h('p', { class: 'convite-conta' }, L(`${C.ordem.length} missões do curso + ${TOTAL} avançadas. Você concluiu ${feitas} ${feitas === 1 ? 'avançada' : 'avançadas'}.`, `${C.ordem.length} course missions + ${TOTAL} advanced. You have completed ${feitas} advanced.`), f ? ` ${f}` : ''),
      h('p', { class: 'small' }, L('SQL básico (SELECT, JOIN, GROUP BY) se aprende no ', 'Basic SQL (SELECT, JOIN, GROUP BY) is taught in '), h('a', { href: '/mole-sql/' }, 'Mole.sql'), L(', da mesma turma.', ', from the same family.')),
      prox ? h('div', { class: 'acoes' }, h('a', { class: 'btn', href: `#/avancada/${prox.id}` }, st[prox.id]?.passo ? L('Continuar: ', 'Continue: ') : L('Entrar em: ', 'Enter: '), tx(prox.titulo))) : null)),
    mapa, h('div', { class: 'wrap mapa-pe' }, h('a', { class: 'btn alt', href: '#/mapa' }, L('Voltar ao mapa do rio', 'Back to the river map')))), rodape());
  desenharRio(mapa, rio);
  const ro = new ResizeObserver(() => desenharRio(mapa, rio));
  ro.observe(mapa);
  return () => ro.disconnect();
}

export async function abrirAvancada(C, raiz, id) {
  const m = AVANCADAS.find(x => x.id === id);
  if (!m || !avancadaAberta(C, m)) { location.replace('#/represa'); return; }
  document.title = `${tx(m.titulo)} · Beaver.flow`;
  const aqui = location.hash;
  let def;
  try { def = (await import(`../../conteudo/avancado/${id}.js`)).default; }
  catch {
    if (location.hash === aqui) limpar(raiz).append(h('main', { id: 'principal', class: 'pagina-simples', tabindex: '-1' }, h('div', { class: 'placa-madeira' }, h('h1', {}, tx(m.titulo)), h('p', {}, L('Não deu para carregar esta missão. Confira a conexão e tente de novo.', 'Could not load this mission. Check your connection and try again.')), h('a', { class: 'btn b-principal', href: '#/represa' }, L('Voltar à represa', 'Back to the dam')))));
    return;
  }
  if (location.hash !== aqui) return; // a pessoa já foi para outra tela
  abrirMissao(C, raiz, id, { def, estacao: ESTACOES.find(e => e.id === m.estacao) });
}
