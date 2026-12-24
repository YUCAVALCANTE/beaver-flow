// Beaver.flow: progresso e ajustes no localStorage, com versão. Junta o progresso local com o da conta.
import { IDS_AVANCADAS } from '../../conteudo/avancado/indice.js';
const CHAVE = 'beaver-flow:v1';
const RASCUNHOS = 'beaver-flow:rascunhos'; // o que a pessoa escreveu nos exercícios de código (fica só no aparelho)
const VERSAO = 1;

const novo = () => ({
  v: VERSAO,
  ajustes: { idioma: null, textoMaior: false, contraste: false, animacoes: null, metricas: true, som: true },
  missoes: {}, avancado: {}, licoes: {}, dias: [], meta: { porSemana: 0 }, revisao: {}, revisoes: [], antesVisto: false, liberado: 0,
});

let E = novo(), disponivel = true, aoSalvar = () => {};
export function quandoSalvar(fn) { aoSalvar = fn; }

export function carregar() {
  try {
    const bruto = localStorage.getItem(CHAVE);
    if (bruto) {
      const j = JSON.parse(bruto);
      if (j && j.v === VERSAO) E = { ...novo(), ...j, ajustes: { ...novo().ajustes, ...j.ajustes } };
    }
  } catch { disponivel = false; }
  return E;
}

export function salvar() {
  try { localStorage.setItem(CHAVE, JSON.stringify(E)); } catch { disponivel = false; }
  aoSalvar();
}
export const armazenamentoOk = () => disponivel;
export const estado = () => E;

// Dia local (número de dias desde 1970 no fuso da pessoa)
export const hoje = () => Math.floor((Date.now() - new Date().getTimezoneOffset() * 60000) / 86400000);

// Só o que vai para a nuvem (ajustes ficam no aparelho)
export function progresso() {
  const { missoes, avancado, licoes, dias, meta, revisao, revisoes, antesVisto, liberado } = E;
  return { v: VERSAO, missoes, avancado, licoes, dias, meta, revisao, revisoes, antesVisto, liberado };
}

function juntarMissoes(aqui, la) {
  for (const [id, m] of Object.entries(la || {})) {
    const l = aqui[id];
    if (!l) { aqui[id] = m; continue; }
    l.etapas = { ...m.etapas, ...l.etapas };
    l.transf = l.transf || m.transf || null;
    l.concluida = l.concluida || m.concluida;
    l.concluidaEm = Math.min(l.concluidaEm || Infinity, m.concluidaEm || Infinity);
    if (!isFinite(l.concluidaEm)) delete l.concluidaEm;
    l.previsoes = { ...m.previsoes, ...l.previsoes };
    l.erros = [...(m.erros || []), ...(l.erros || [])].slice(-10);
    l.passo = Math.max(l.passo || 0, m.passo || 0);
  }
}

// Junta o progresso da conta com o deste aparelho sem perder nada dos dois lados.
export function juntarProgresso(nuvem) {
  if (!nuvem || nuvem.v !== VERSAO) return;
  juntarMissoes(E.missoes, nuvem.missoes);
  juntarMissoes(E.avancado, nuvem.avancado);
  E.licoes = { ...nuvem.licoes, ...E.licoes };
  E.dias = [...new Set([...(nuvem.dias || []), ...E.dias])].sort((a, b) => a - b).slice(-400);
  if (!E.meta?.porSemana && nuvem.meta?.porSemana) E.meta = nuvem.meta;
  for (const [id, r] of Object.entries(nuvem.revisao || {})) {
    const l = E.revisao[id];
    if (!l || r.t > l.t) E.revisao[id] = r;
  }
  E.revisoes = [...new Set([...(nuvem.revisoes || []), ...(E.revisoes || [])])].sort((a, b) => a - b).slice(-400);
  E.antesVisto = E.antesVisto || nuvem.antesVisto;
  E.liberado = Math.max(E.liberado || 0, nuvem.liberado || 0);
  salvar();
}

export function limparProgresso() { const aj = E.ajustes; E = novo(); E.ajustes = aj; try { localStorage.removeItem(RASCUNHOS); } catch { /* sem armazenamento */ } salvar(); }

// As missões avançadas ficam numa chave à parte: "missoes" é o que a conta usa para conferir o certificado.
const ehAvancada = id => IDS_AVANCADAS.includes(id);
export function missao(id) {
  const onde = ehAvancada(id) ? E.avancado : E.missoes;
  return onde[id] || (onde[id] = { etapas: {}, transf: null, concluida: false, passo: 0, previsoes: {}, erros: [] });
}

export function registrarAtividade() {
  const d = hoje();
  if (E.dias[E.dias.length - 1] !== d) E.dias.push(d);
}

// Registra uma etapa resolvida. A primeira resolução vale; jogar de novo só melhora (tira a marca de exemplo).
export function registrarEtapa(id, indice, { pista = 0, demo = false, transf = false } = {}) {
  const m = missao(id);
  const novoReg = { pista, demo, em: Date.now() };
  if (transf) m.transf = !m.transf || (m.transf.demo && !demo) ? novoReg : m.transf;
  else { const a = m.etapas[indice]; m.etapas[indice] = !a || (a.demo && !demo) ? novoReg : a; }
  registrarAtividade();
  salvar();
}

export function registrarPrevisao(id, indice, n) { missao(id).previsoes[indice] = n; salvar(); }
export function registrarErro(id, texto) {
  const m = missao(id);
  m.erros = [...(m.erros || []), String(texto).slice(0, 200)].slice(-10);
  salvar();
}
export function salvarPasso(id, passo) { missao(id).passo = passo; E[ehAvancada(id) ? 'ultimaAv' : 'ultima'] = id; salvar(); }
export function concluirMissao(id) {
  const m = missao(id);
  if (!m.concluida) { m.concluida = true; m.concluidaEm = Date.now(); }
  m.passo = 0;
  salvar();
}
export function marcarLicao(id) { E.licoes[id] = true; salvar(); }
export function marcarAntes() { E.antesVisto = true; salvar(); }
// Teste "Já sei um pouco": libera os mundos até n (nunca diminui).
export function liberar(n) { E.liberado = Math.max(E.liberado || 0, n); E.antesVisto = true; salvar(); }
export function ajustar(chave, valor) { E.ajustes[chave] = valor; salvar(); }

// ---------- revisão espaçada e meta semanal ----------
// Caixas de Leitner: acertar de primeira empurra a pergunta para a próxima caixa; errar volta para a primeira.
export function responderRevisao(item, acertou) {
  const r = E.revisao[item];
  const b = acertou ? Math.min((r?.b ?? 0) + 1, 5) : 0;
  E.revisao[item] = { b, t: hoje() };
  salvar();
}
export function concluirRevisao() {
  const d = hoje();
  if (!E.revisoes) E.revisoes = [];
  if (!E.revisoes.includes(d)) E.revisoes.push(d);
  registrarAtividade();
  salvar();
}
export function definirMeta(n) { E.meta = { ...(E.meta || {}), porSemana: n }; salvar(); }
// Dias com atividade na semana atual (de segunda a domingo). O dia 0 (1/1/1970) foi uma quinta-feira.
export function inicioDaSemana(d = hoje()) { return d - ((d + 3) % 7); }
export function diasNaSemana(d = hoje()) {
  const ini = inicioDaSemana(d);
  return E.dias.filter(x => x >= ini && x <= d).length;
}

// ---------- rascunhos de código ----------
const lerRascunhos = () => { try { return JSON.parse(localStorage.getItem(RASCUNHOS)) || {}; } catch { return {}; } };
export const rascunho = chave => lerRascunhos()[chave] || {};
export function guardarRascunho(chave, codigos) {
  const r = lerRascunhos();
  if (codigos) r[chave] = codigos; else delete r[chave];
  try { localStorage.setItem(RASCUNHOS, JSON.stringify(r)); } catch { /* sem espaço: o texto segue na tela */ }
}
