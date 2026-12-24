// Beaver.flow: SQLite de verdade no navegador (sql.js, WebAssembly) dentro de um Web Worker, para um comando pesado
// nunca travar a tela. Passou do tempo, o worker é encerrado e o próximo pedido cria outro.
const ARQ = new URL('../vendor/sqljs/worker.sql-wasm.js', import.meta.url);
const LIMITE = 4000, LIMITE_ABRIR = 20000; // abrir inclui baixar o motor na primeira vez
let w = null, seq = 0;
const espera = new Map();

function falharTodos(msg) { for (const p of espera.values()) { clearTimeout(p.t); p.falha(new Error(msg)); } espera.clear(); }
export function encerrar() { w?.terminate(); w = null; falharTodos('encerrado'); }
function pedir(msg, limite) {
  if (!w) {
    w = new Worker(ARQ);
    w.onmessage = ({ data }) => { const p = espera.get(data.id); if (!p) return; espera.delete(data.id); clearTimeout(p.t); data.error ? p.falha(new Error(data.error)) : p.ok(data); };
    w.onerror = e => { e.preventDefault?.(); w?.terminate(); w = null; falharTodos('motor'); };
  }
  const id = ++seq;
  return new Promise((ok, falha) => {
    const t = setTimeout(() => { w?.terminate(); w = null; falharTodos('tempo'); }, limite);
    espera.set(id, { ok, falha, t });
    w.postMessage({ id, config: { useOldExtensionFunctions: false }, ...msg });
  });
}
// Abre um banco vazio (o anterior é descartado). Uma avaliação usa um banco por vez.
export async function abrir() {
  await pedir({ action: 'open' }, LIMITE_ABRIR).catch(e => { throw new Error(e.message === 'tempo' ? 'motor' : e.message); });
  return { exec: async sql => (await pedir({ action: 'exec', sql }, LIMITE)).results || [] };
}
