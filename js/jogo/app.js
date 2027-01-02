// Beaver.flow: entrada do jogo. Carrega o conteúdo, aplica os ajustes e troca de tela pelo endereço:
// #/ (o rio), #/mapa, #/missao/<id>, #/revisao, #/diagnostico, #/certificado, #/represa (nível avançado), #/avancada/<id>.
import { aindaFechada } from './cuidados.js';
import { nomeDoMundo } from './nomes.js';
import { tx, L, setLang, getLang, num } from './i18n.js';
import { h, limpar, anunciar, icone, cliqueSeparado } from './ui.js';
import * as E from './estado.js';
import { abrirMissao } from './missao.js';
import { telaRevisao, telaDiagnostico, itensDevidos, itensDisponiveis } from './quiz.js';
import { secaoConquistas } from './conquistas.js';
import { iniciarConta, botaoConta, usuario, telaDeConsulta } from './conta.js';
import { iniciarMetricas } from './metricas.js';
import { telaCertificado } from './certificado.js';
import { castorFalante, castorVivo } from './mascote.js';
import { ilhaSVG, desenharRio } from './ilhas.js';
import { telaRepresa, convite, abrirAvancada } from './represa.js';
import { encerrar } from './banco.js';
import { som } from './som.js';
import { vozDoBicho, ligarVoz, vozLigada } from './voz.js';
import { andarNoMapa } from './caminho.js';
import { botaoSom, voltarCF } from './foco.js';
import { xpTotal, nivelJornada, sequencia, mundoDe, mundoFeito, mundoIniciado, mundoAberto, desbloqueada, proximaMissao, temProgresso } from './jornada.js';

const raiz = document.getElementById('app');
let C = null, pararCena = null;
const dois = n => String(n).padStart(2, '0');
const ROMANO = ['I', 'II', 'III', 'IV'];

async function carregarConteudo() {
  const base = new URL('../../conteudo/', import.meta.url);
  const json = async nome => (await fetch(new URL(nome, base))).json();
  const [mapa, diag] = await Promise.all([json('mundos.json'), json('diagnostico.json')]);
  const ordem = mapa.mundos.flatMap(m => m.missoes);
  const missoes = Object.fromEntries(await Promise.all(ordem.map(async id => [id, await json(`missoes/${id}.json`)])));
  return { missoes, ordem, mundos: mapa.mundos, atos: mapa.atos, diag: diag.mundos };
}

// clicar no bicho, em qualquer tela, faz ele falar
document.addEventListener('click', e => { if (e.target.closest?.('.castor-vivo')) vozDoBicho(); });
function aplicarAjustes() {
  const a = E.estado().ajustes;
  const reduz = matchMedia('(prefers-reduced-motion: reduce)').matches;
  ligarVoz(a.somBicho ?? a.som !== false); // quem já jogava sem som continua sem som
  document.documentElement.classList.toggle('texto-maior', !!a.textoMaior);
  document.documentElement.classList.toggle('alto-contraste', !!a.contraste);
  document.documentElement.classList.toggle('sem-movimento', a.animacoes === false || (a.animacoes == null && reduz));
}

// Idioma: ?lang= > ajuste do jogo > chave comum da Code Fauna > navegador
function idiomaInicial() {
  const url = new URLSearchParams(location.search).get('lang');
  if (url === 'pt' || url === 'en') return url;
  const a = E.estado().ajustes.idioma;
  if (a) return a;
  try { const s = localStorage.getItem('code-fauna-idioma'); if (s === 'pt' || s === 'en') return s; } catch { /* sem armazenamento */ }
  return /^pt/i.test(navigator.language || '') ? 'pt' : 'en';
}
function trocarIdioma(l) {
  setLang(l); E.ajustar('idioma', l);
  try { localStorage.setItem('code-fauna-idioma', l); } catch { /* sem armazenamento */ }
  montarTopo(); rota();
}

// ---------- topo ----------
function montarTopo() {
  const topo = document.getElementById('topo');
  limpar(topo).append(h('div', { class: 'topo-int' },
    voltarCF(),
    h('a', { class: 'marca', href: '#/' }, h('img', { src: 'img/icone.svg', alt: '', width: '34', height: '34' }), h('span', {}, h('strong', {}, 'Beaver', h('span', { class: 'ponto-flow' }, '.flow')))),
    h('nav', { class: 'menu', 'aria-label': L('Jogo', 'Game') },
      h('a', { href: '#/' }, L('Início', 'Home')), h('a', { href: '#/mapa' }, L('Mapa do rio', 'River map')), h('a', { href: '#/represa' }, L('Grande Represa', 'Great Dam')), h('a', { href: '#/revisao' }, L('Revisão', 'Review'))),
    h('div', { class: 'controles' },
      botaoConta(), botaoSom(),
      h('button', { class: 'b-icone', type: 'button', 'aria-label': L('Ajustes', 'Settings'), onclick: abrirAjustes }, icone('ajustes')),
      h('button', { id: 'b-idioma', class: 'b-icone b-idioma', type: 'button', lang: getLang() === 'pt' ? 'en' : 'pt', 'aria-label': getLang() === 'pt' ? 'EN: switch to English' : 'PT: mudar para português', onclick: () => trocarIdioma(getLang() === 'pt' ? 'en' : 'pt') }, getLang() === 'pt' ? 'EN' : 'PT'))));
  marcarMenu();
}
function marcarMenu() {
  const tela = (location.hash.match(/^#\/([\w-]+)/) || [])[1] || '';
  document.querySelectorAll('#topo .menu a').forEach(a => {
    const alvo = (a.getAttribute('href').match(/^#\/([\w-]+)/) || [])[1] || '';
    if (alvo === tela) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
  });
}

function abrirAjustes() {
  const a = E.estado().ajustes, voltar = document.activeElement;
  const caixa = (rotulo, valor, aoMudar) => h('label', { class: 'ajuste' }, h('input', { type: 'checkbox', checked: valor, onchange: e => { aoMudar(e.target.checked); aplicarAjustes(); } }), h('span', {}, rotulo));
  let confirmar = false; const separado = cliqueSeparado();
  const apagar = h('button', { class: 'btn perigo mini', type: 'button', onclick: e => {
    if (!separado(e)) return;
    if (!confirmar) { confirmar = true; apagar.textContent = L('Tem certeza? Clique de novo para apagar.', 'Are you sure? Click again to delete.'); return; }
    E.limparProgresso(usuario()?.id); anunciar(L('Progresso apagado.', 'Progress deleted.')); fechar(); rota();
  } }, usuario() ? L('Apagar meu progresso neste aparelho e na conta', 'Delete my progress on this device and in the account') : L('Apagar meu progresso neste aparelho', 'Delete my progress on this device'));
  const fechar = () => { dlg.close(); dlg.remove(); document.querySelectorAll('.som-botao').forEach(x => x.dispatchEvent(new Event('repintar'))); voltar?.focus?.(); };
  const dlg = h('dialog', { class: 'ajustes', 'aria-labelledby': 'aj-t' },
    h('div', { class: 'aj-cab' }, h('h2', { id: 'aj-t' }, L('Ajustes', 'Settings')), h('button', { class: 'b-icone', type: 'button', 'aria-label': L('Fechar', 'Close'), onclick: () => fechar() }, icone('fechar'))),
    caixa(L('Sons do jogo', 'Game sounds'), a.som !== false, v => { E.ajustar('somBicho', vozLigada()); E.ajustar('som', v); }),
    caixa(L('Som do bicho', 'Animal sounds'), vozLigada(), v => { E.ajustar('somBicho', v); ligarVoz(v); vozDoBicho(); }),
    caixa(L('Texto maior', 'Larger text'), !!a.textoMaior, v => E.ajustar('textoMaior', v)),
    caixa(L('Alto contraste', 'High contrast'), !!a.contraste, v => E.ajustar('contraste', v)),
    caixa(L('Animações', 'Animations'), !document.documentElement.classList.contains('sem-movimento'), v => { E.ajustar('animacoes', v); }),
    caixa(L('Métricas anônimas', 'Anonymous metrics'), a.metricas !== false, v => E.ajustar('metricas', v)),
    h('p', { class: 'small aj-nota' }, L('Contam, sem nome nem conta, em que passo as pessoas param e que erro mais confunde, para melhorar as missões. Com “Não rastrear” ligado no navegador, nada sai.', 'They count, with no name or account, which step people stop at and which mistake confuses most, to improve the missions. With “Do Not Track” on in your browser, nothing is sent.')),
    h('hr'), apagar);
  dlg.addEventListener('cancel', e => { e.preventDefault(); fechar(); });
  document.body.append(dlg); dlg.showModal();
}

const rodape = () => h('footer', { class: 'rodape' }, h('div', { class: 'wrap rodape-int' },
  h('p', {}, h('strong', {}, 'Beaver.flow'), L(' faz parte da ', ' is part of '), h('a', { href: '/code-fauna/' }, 'Code Fauna'), '. Different worlds. Different languages. One journey.'),
  h('p', { class: 'pequeno' }, h('a', { href: 'ementa/' }, L('Ementa do curso', 'Course syllabus')), ' · ', h('a', { href: 'aulas/' }, L('Aulas', 'Lessons')), ' · ',
    h('a', { href: '/code-fauna/privacidade/' + L('', '#en') }, L('Privacidade', 'Privacy')), ' · ', h('a', { href: '/code-fauna/termos/' + L('', '#en') }, L('Termos de uso', 'Terms of use')), ' · ',
    h('a', { href: 'https://github.com/YUCAVALCANTE/beaver-flow' }, L('Código no GitHub', 'Code on GitHub'))),
  h('p', { class: 'pequeno' }, L('Código sob AGPL-3.0 e conteúdo sob CC BY-NC-SA 4.0.', 'Code under AGPL-3.0 and content under CC BY-NC-SA 4.0.'))));

// ---------- placar (troncos) ----------
function placar() {
  const total = xpTotal(), nv = nivelJornada(total), seq = sequencia();
  const cano = h('span', { class: 'cano-nivel', role: 'progressbar', 'aria-label': L('Até o próximo nível', 'To the next level'), 'aria-valuemin': '0', 'aria-valuemax': '100', 'aria-valuenow': String(nv.pct) }, h('i', { style: { width: `${nv.pct}%` } }));
  return h('ul', { class: 'placar', 'aria-label': L('Seu placar', 'Your scoreboard') },
    h('li', { class: 'tora' }, h('b', {}, num(total)), h('span', {}, 'XP')),
    h('li', { class: 'tora tora-nivel' }, h('b', {}, `${L('Nível', 'Level')} ${nv.n}`), h('span', {}, nv.nome), cano, nv.prox ? h('small', {}, L(`faltam ${nv.falta} XP`, `${nv.falta} XP to go`)) : null),
    h('li', { class: 'tora' }, h('b', {}, String(seq)), h('span', {}, seq === 1 ? L('dia seguido', 'day streak') : L('dias seguidos', 'day streak'))));
}

// ---------- início: o diorama vivo e o cartão da jornada ----------
function telaInicio() {
  const prox = proximaMissao(C);
  const def = prox ? C.missoes[prox] : null;
  const m = prox ? mundoDe(C, prox) : null;
  const reg = prox ? E.estado().missoes[prox] : null;
  const andamento = reg && (reg.passo > 0 || Object.keys(reg.etapas || {}).length);
  const novo = !temProgresso();
  const cena = h('div', { class: 'cena-jogo', 'aria-hidden': 'true', arte: window.ARTE.montarCena({ bronze: 'Bronze', silver: 'Silver', gold: 'Gold' }) });
  const castor = castorFalante('castor-heroi');
  const pac = window.ARTE.animarPacotes(cena);
  if (!document.documentElement.classList.contains('sem-movimento')) pac.seguir();
  pararCena = () => pac.parar();

  const devidas = itensDevidos(C).length, disp = itensDisponiveis(C).length;
  const cartao = h('div', { class: 'placa-jornada' },
    h('p', { class: 'placa-sobre' }, novo ? L('Engenharia de dados, do zero', 'Data engineering, from scratch') : L('Sua jornada rio abaixo', 'Your journey downriver')),
    h('h1', { id: 'titulo', tabindex: '-1' }, 'Beaver', h('span', { class: 'ponto-flow' }, '.flow')),
    h('p', { class: 'slogan' }, 'Build the flow.'),
    novo ? h('p', { class: 'lead' }, L('A comunidade do rio precisa saber quanta água cada bairro usa, e os números chegam de todo lado. Com o castor Beaver, você constrói o caminho dessa informação: canais, reservatórios e estações que continuam de pé quando algo falha. Não precisa saber programar.', 'The river community needs to know how much water each neighbourhood uses, and the numbers come from everywhere. With Beaver the beaver, you build the path for that information: channels, reservoirs and stations that keep standing when something fails. No programming needed.')) : null,
    prox ? h('div', { class: 'proxima' },
      h('span', { class: 'proxima-ilha', arte: ilhaSVG(m.n) }),
      h('span', {}, h('small', {}, andamento ? L('Continuar de onde parou', 'Continue where you left off') : m.projeto ? L('Projeto final', 'Final project') : [`${L('Mundo', 'World')} ${dois(m.n)} · `, nomeDoMundo(m.nome)]), h('b', {}, tx(def.titulo)), h('span', { class: 'proxima-resumo' }, tx(def.resumo))))
      : h('p', { class: 'lead' }, L('Você completou o rio inteiro. O certificado está pronto, a revisão mantém tudo fresco e a Grande Represa está aberta logo abaixo.', 'You completed the whole river. Your certificate is ready, review keeps it all fresh and the Great Dam is open just below.')),
    h('div', { class: 'acoes' },
      prox ? h('a', { class: 'btn b-principal grande', href: `#/missao/${prox}` }, novo ? L('Começar a jornada', 'Start the journey') : andamento ? L('Continuar', 'Continue') : L('Próxima missão', 'Next mission'))
        : h('a', { class: 'btn b-principal grande', href: '#/certificado' }, L('Ver o certificado', 'See the certificate')),
      h('a', { class: 'btn alt', href: '#/mapa' }, L('Ver o mapa do rio', 'See the river map')),
      novo || !E.estado().antesVisto ? h('a', { class: 'btn alt', href: '#/diagnostico' }, L('Já sei um pouco', 'I know a bit')) : null),
    placar());

  const meta = E.estado().meta?.porSemana || 0, feitos = E.diasNaSemana();
  const blocoRevisao = h('section', { class: 'margem-bloco revisao-bloco', 'aria-labelledby': 'rv-t' },
    h('span', { class: 'balde', 'aria-hidden': 'true', arte: '<svg viewBox="0 0 80 70"><path d="M12,18 L20,64 H60 L68,18 Z" fill="#B98A57"/><path d="M12,18 L20,64 H28 L22,18 Z" fill="#946B3F"/><path d="M16,34 H64 M18,50 H62" stroke="#6E4E2C" stroke-width="3"/><ellipse cx="40" cy="18" rx="28" ry="7" fill="#77B3C7" stroke="#6E4E2C" stroke-width="3"/><path d="M14,18 C14,-4 66,-4 66,18" fill="none" stroke="#5E4227" stroke-width="3"/></svg>' }),
    h('div', {}, h('h2', { id: 'rv-t' }, L('Revisão do dia', 'Today\'s review')),
      h('p', {}, devidas ? L(`${devidas} ${devidas === 1 ? 'pergunta volta' : 'perguntas voltam'} hoje, para a ideia não escorrer.`, `${devidas} ${devidas === 1 ? 'question comes' : 'questions come'} back today, so the idea doesn't drain away.`)
        : disp ? L('Nada devido hoje. Dá para treinar à vontade.', 'Nothing due today. Feel free to practise.') : L('As perguntas das missões concluídas voltam aqui em dias espaçados.', 'Questions from completed missions come back here on spaced days.')),
      h('p', { class: 'meta' }, meta ? L(`Meta: ${Math.min(feitos, meta)} de ${meta} dias nesta semana`, `Goal: ${Math.min(feitos, meta)} of ${meta} days this week`) : L('Sem meta semanal.', 'No weekly goal.'), ' ',
        h('label', { class: 'so-leitor', for: 'meta-sel' }, L('Meta de dias por semana', 'Days per week goal')),
        h('select', { id: 'meta-sel', class: 'meta-sel', onchange: e => { E.definirMeta(Number(e.target.value)); rota(); } },
          [0, 2, 3, 4, 5, 7].map(n => h('option', { value: String(n), selected: n === meta }, n ? L(`${n} dias`, `${n} days`) : L('sem meta', 'no goal'))))),
      disp ? h('a', { class: 'btn alt', href: '#/revisao' }, devidas ? L('Revisar agora', 'Review now') : L('Treinar', 'Practise')) : null));

  limpar(raiz).append(
    h('main', { id: 'principal', tabindex: '-1', class: 'inicio' },
      h('section', { class: 'heroi-jogo' }, cartao, h('div', { class: 'diorama' }, cena, castor)),
      h('div', { class: 'wrap' }, convite(C)),
      h('div', { class: 'wrap faixa-baixo' }, blocoRevisao,
        h('section', { class: 'margem-bloco', 'aria-labelledby': 'cq-t' }, h('h2', { id: 'cq-t' }, L('Rodelas de conquista', 'Achievement rings')), secaoConquistas(C, E.estado())))),
    rodape());
}

// ---------- o mapa: o rio passando pelas 11 ilhas ----------
function telaMapa() {
  const st = E.estado();
  const lista = h('ol', { class: 'ilhas' });
  let lado = 0;
  for (const ato of C.atos) {
    const mundos = C.mundos.filter(m => m.ato === ato.id);
    lista.append(h('li', { class: 'ato-arco' }, h('span', { class: 'arco' }, h('small', {}, `${L('Ato', 'Act')} ${ROMANO[C.atos.indexOf(ato)]}`), h('b', {}, tx(ato.nome)))));
    for (const m of mundos) {
      const aberto = mundoAberto(C, m), feito = mundoFeito(C, m), iniciado = mundoIniciado(C, m);
      const estado = feito ? 'feito' : aberto ? (iniciado ? 'andamento' : 'aberto') : 'travado';
      const rotEstado = { feito: L('Concluído', 'Completed'), andamento: L('Em andamento', 'In progress'), aberto: L('Aberto', 'Open'), travado: L('Travado', 'Locked') }[estado];
      const pedras = h('ul', { class: 'pedras', 'aria-label': L(`Missões do mundo ${m.n}`, `World ${m.n} missions`) }, m.missoes.map(id => {
        const r = st.missoes[id], ok = r?.concluida, lib = desbloqueada(C, id);
        const conteudo = [h('span', { class: 'pedra-marca', 'aria-hidden': 'true' }, ok ? icone('certo') : lib ? '' : icone('cadeado')), h('span', { class: 'pedra-txt' }, tx(C.missoes[id].titulo)),
          h('span', { class: 'so-leitor' }, ok ? L(' (concluída)', ' (completed)') : lib ? '' : L(' (travada)', ' (locked)'))];
        return h('li', {}, lib ? h('a', { class: `pedra${ok ? ' ok' : ''}${id === proximaMissao(C) ? ' atual' : ''}`, href: `#/missao/${id}` }, conteudo)
          : h('span', { class: 'pedra travada' }, conteudo));
      }));
      const aqui = m.missoes.includes(proximaMissao(C));
      lista.append(h('li', { class: `ilha ${lado++ % 2 ? 'dir' : 'esq'} ${estado}${m.projeto ? ' projeto' : ''}`, 'data-n': String(m.n) },
        h('div', { class: 'ilha-arte', 'aria-hidden': 'true', arte: ilhaSVG(m.n) }),
        estado === 'travado' ? h('span', { class: 'neblina', 'aria-hidden': 'true' }) : null,
        aqui ? h('span', { class: 'marco-anda', 'aria-hidden': 'true' }, castorVivo()) : null, // quem anda pelo rio até a ilha da vez
        h('div', { class: 'ilha-placa' },
          h('h2', {}, h('span', { class: 'ilha-num' }, m.projeto ? icone('estrela') : dois(m.n)), h('span', {}, m.projeto ? L('Projeto final', 'Final project') : nomeDoMundo(m.nome))),
          h('p', { class: 'ilha-comp' }, tx(m.competencia)),
          h('p', { class: `ilha-estado e-${estado}` }, rotEstado),
          pedras)));
    }
  }
  const rio = h('div', { class: 'rio-fundo', 'aria-hidden': 'true' });
  const mapa = h('div', { class: 'mapa-rio' }, rio, lista);
  const feitas = C.ordem.filter(id => st.missoes[id]?.concluida).length;
  limpar(raiz).append(h('main', { id: 'principal', tabindex: '-1', class: 'pagina-mapa' },
    h('header', { class: 'mapa-cab wrap' },
      h('div', {}, h('p', { class: 'placa-sobre' }, L('Mapa do rio', 'River map')), h('h1', { tabindex: '-1' }, L('Da nascente ao delta', 'From source to delta')),
        h('p', { class: 'lead' }, L(`${feitas} de ${C.ordem.length} missões concluídas. Cada ilha é um mundo; as pedras são as missões. As ilhas abrem em ordem, ou de uma vez pelo “Já sei um pouco”.`, `${feitas} of ${C.ordem.length} missions completed. Each island is a world; the stepping stones are the missions. Islands open in order, or all at once through “I know a bit”.`))),
      placar()),
    mapa,
    h('div', { class: 'wrap' }, convite(C)),
    h('div', { class: 'wrap mapa-pe' }, h('a', { class: 'btn alt', href: '#/diagnostico' }, L('Já sei um pouco', 'I know a bit')), h('a', { class: 'btn alt', href: '#/certificado' }, L('Certificado', 'Certificate')), h('a', { class: 'btn alt', href: 'ementa/' }, L('Ementa completa', 'Full syllabus')))),
    rodape());
  desenharRio(mapa, rio);
  const ro = new ResizeObserver(() => desenharRio(mapa, rio));
  ro.observe(mapa);
  pararCena = () => ro.disconnect();
  const atual = lista.querySelector('.pedra.atual');
  if (atual) requestAnimationFrame(() => atual.closest('.ilha').scrollIntoView({ block: 'center', behavior: 'instant' }));
  andarNoMapa(raiz.querySelector('.marco-anda'), [...raiz.querySelectorAll('.ilha[data-n]')].map(el => ({ id: el.dataset.n, el: el.querySelector('.ilha-arte') })), atual?.closest('.ilha').dataset.n);
}

// ---------- rotas ----------
function rota() {
  pararCena?.(); pararCena = null; encerrar();
  document.querySelectorAll('dialog[open]').forEach(d => { d.close(); d.remove(); });
  const [, tela, arg] = location.hash.match(/^#\/([\w-]+)?\/?([\w-]+)?/) || [];
  const foco = tela === 'missao' || tela === 'revisao' || tela === 'diagnostico' || tela === 'avancada';
  document.body.classList.toggle('modo-foco', foco);
  document.getElementById('topo').hidden = foco;
  marcarMenu();
  if (tela === 'missao' && C.missoes[arg]) {
    if (!desbloqueada(C, arg)) { aindaFechada(); location.replace('#/mapa'); return; }
    document.title = `${tx(C.missoes[arg].titulo)} · Beaver.flow`;
    return abrirMissao(C, raiz, arg);
  }
  if (tela === 'avancada') return abrirAvancada(C, raiz, arg);
  if (tela === 'revisao') { document.title = `${L('Revisão', 'Review')} · Beaver.flow`; return telaRevisao(C, raiz); }
  if (tela === 'diagnostico') { document.title = `${L('Já sei um pouco', 'I know a bit')} · Beaver.flow`; return telaDiagnostico(C, raiz); }
  if (tela === 'certificado') {
    document.title = `${L('Certificado', 'Certificate')} · Beaver.flow`;
    limpar(raiz); const box = h('main', { id: 'principal', tabindex: '-1', class: 'pagina-cert-fundo' }); raiz.append(box, rodape());
    telaCertificado(C, box); return;
  }
  if (tela === 'represa') { document.title = `${L('A Grande Represa', 'The Great Dam')} · Beaver.flow`; pararCena = telaRepresa(C, raiz, rodape); }
  else if (tela === 'mapa') { document.title = `${L('Mapa do rio', 'River map')} · Beaver.flow`; telaMapa(); }
  else { document.title = L('Beaver.flow · Engenharia de dados grátis, jogando', 'Beaver.flow · Free data engineering, by playing'); telaInicio(); }
  requestAnimationFrame(() => (raiz.querySelector('h1[tabindex]') || raiz.querySelector('main'))?.focus({ preventScroll: true }));
  if (tela !== 'mapa') window.scrollTo(0, 0);
}

async function iniciar() {
  E.carregar();
  setLang(idiomaInicial());
  aplicarAjustes();
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', aplicarAjustes);
  try { C = await carregarConteudo(); }
  catch {
    raiz.replaceChildren(h('p', { class: 'erro-carga' }, L('Não deu para carregar o jogo. Confira a conexão e atualize a página.', 'Could not load the game. Check your connection and reload the page.')));
    return;
  }
  document.body.classList.remove('carregando');
  montarTopo();
  addEventListener('hashchange', rota);
  rota();
  iniciarMetricas();
  const aoMudarConta = () => { montarTopo(); if (!document.body.classList.contains('modo-foco')) rota(); };
  // Chegou progresso da conta ou de outra aba: a tela não é refeita por baixo de quem está respondendo, escrevendo ou navegando nela.
  let quem = usuario()?.id;
  const semAtrapalhar = () => {
    const trocou = quem !== usuario()?.id, foco = document.activeElement, campos = 'input, textarea, select, [contenteditable="true"]';
    quem = usuario()?.id;
    const ocupada = raiz.contains(foco) && (trocou ? foco.matches(campos) : foco !== raiz && !foco.matches('h1'));
    if (ocupada || (!trocou && (!telaDeConsulta() || raiz.querySelector('input[type="text"], textarea, [contenteditable="true"]')))) { montarTopo(); return; }
    const y = scrollY; aoMudarConta(); if (!trocou) scrollTo(0, y);
  };
  E.quandoVierDeFora(() => { aplicarAjustes(); semAtrapalhar(); });
  iniciarConta(semAtrapalhar);
}
iniciar();
