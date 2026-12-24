// Beaver.flow: um dbt em miniatura, para rodar modelos de verdade no navegador. Entende o que as missões usam:
// config(materialized, unique_key), ref(), source(), this e o bloco is_incremental(). O resto dá erro explicado.
const erro = (pt, en) => { const e = new Error(pt); e.texto = { pt, en }; return e; };

export function compilar(nome, texto, conhecidos, fontes, { incremental = false } = {}) {
  let sql = String(texto).replace(/\{#[\s\S]*?#\}/g, ' ').replace(/--[^\n]*/g, ' ');
  const config = { materialized: 'view' }, deps = [];
  sql = sql.replace(/\{\{\s*config\s*\(([\s\S]*?)\)\s*\}\}/g, (_, args) => {
    for (const m of args.matchAll(/(\w+)\s*=\s*(?:'([^']*)'|"([^"]*)"|\[([^\]]*)\])/g))
      config[m[1]] = m[4] != null ? [...m[4].matchAll(/['"]([^'"]+)['"]/g)].map(x => x[1]) : (m[2] ?? m[3]);
    return ' ';
  });
  if (!['view', 'table', 'incremental'].includes(config.materialized)) throw erro(`${nome}: materialized='${config.materialized}' não existe aqui. Use view, table ou incremental.`, `${nome}: materialized='${config.materialized}' does not exist here. Use view, table or incremental.`);
  sql = sql.replace(/\{%-?\s*if\s+is_incremental\s*\(\s*\)\s*-?%\}([\s\S]*?)\{%-?\s*endif\s*-?%\}/g, (_, corpo) => {
    const [sim, nao = ''] = corpo.split(/\{%-?\s*else\s*-?%\}/);
    return incremental ? sim : nao;
  });
  sql = sql.replace(/\{\{\s*ref\s*\(\s*['"](\w+)['"]\s*\)\s*\}\}/g, (_, r) => {
    if (r === nome) throw erro(`${nome}: um modelo não pode dar ref() nele mesmo. Para ler o que já está gravado, use {{ this }} dentro de is_incremental().`, `${nome}: a model cannot ref() itself. To read what is already stored, use {{ this }} inside is_incremental().`);
    if (!conhecidos.includes(r)) throw erro(`${nome}: ref('${r}') aponta para um modelo que não existe. Os modelos são: ${conhecidos.join(', ')}.`, `${nome}: ref('${r}') points to a model that does not exist. The models are: ${conhecidos.join(', ')}.`);
    if (!deps.includes(r)) deps.push(r);
    return r;
  });
  sql = sql.replace(/\{\{\s*source\s*\(\s*['"](\w+)['"]\s*,\s*['"](\w+)['"]\s*\)\s*\}\}/g, (_, s, t) => {
    if (!fontes.includes(`${s}.${t}`)) throw erro(`${nome}: source('${s}', '${t}') não está declarada. As fontes são: ${fontes.join(', ')}.`, `${nome}: source('${s}', '${t}') is not declared. The sources are: ${fontes.join(', ')}.`);
    return `${s}_${t}`;
  });
  sql = sql.replace(/\{\{\s*this\s*\}\}/g, nome);
  const sobra = sql.match(/\{\{[^}]*\}?\}?|\{%[^%]*%?\}?/);
  if (sobra) throw erro(`${nome}: não entendi este trecho entre chaves: ${sobra[0].trim()}. Confira se cada {{ }} e cada {% if is_incremental() %} ... {% endif %} está completo.`, `${nome}: I could not understand this piece in braces: ${sobra[0].trim()}. Check that every {{ }} and every {% if is_incremental() %} ... {% endif %} is complete.`);
  sql = sql.trim().replace(/;\s*$/, '');
  if (/;/.test(sql.replace(/'[^']*'/g, ''))) throw erro(`${nome}: um modelo é um único SELECT, sem ponto e vírgula no meio.`, `${nome}: a model is a single SELECT, with no semicolon in the middle.`);
  if (!/^(select|with)\b/i.test(sql)) throw erro(`${nome}: um modelo é um SELECT (ou WITH ... SELECT). Quem cria a tabela é o dbt.`, `${nome}: a model is a SELECT (or WITH ... SELECT). dbt creates the table.`);
  // nome de modelo escrito direto: funciona por sorte, porque o dbt não vê a dependência
  const diretos = conhecidos.filter(c => c !== nome && !deps.includes(c) && new RegExp(`\\b(from|join)\\s+${c}\\b`, 'i').test(sql));
  return { nome, sql, config, deps, diretos };
}

// A ordem sai dos ref(). Sem dependência declarada, nada garante a ordem: aqui quem não declarou roda primeiro.
export function ordenarModelos(modelos) {
  const feito = [], resta = [...modelos].sort((a, b) => a.deps.length - b.deps.length || b.diretos.length - a.diretos.length);
  while (resta.length) {
    const i = resta.findIndex(m => m.deps.every(d => feito.some(f => f.nome === d)));
    if (i < 0) throw erro(`Há um ciclo: ${resta.map(m => m.nome).join(' e ')} dependem um do outro.`, `There is a cycle: ${resta.map(m => m.nome).join(' and ')} depend on each other.`);
    feito.push(resta.splice(i, 1)[0]);
  }
  return feito;
}

const existe = async (db, nome) => (await db.exec(`SELECT type FROM sqlite_master WHERE name = '${nome}'`))[0]?.values[0]?.[0] || null;

export async function rodarDbt(db, passo, codigos, { cheia = false } = {}) {
  const textos = { ...(passo.prontos || {}), ...codigos }, nomes = Object.keys(textos), fontes = passo.fontes || [];
  const plano = ordenarModelos(nomes.map(n => compilar(n, textos[n], nomes, fontes)));
  for (const m of plano) {
    const antes = await existe(db, m.nome), inc = m.config.materialized === 'incremental' && antes === 'table' && !cheia;
    const { sql } = compilar(m.nome, textos[m.nome], nomes, fontes, { incremental: inc });
    try {
      if (inc) {
        await db.exec(`DROP TABLE IF EXISTS temp.novas; CREATE TEMP TABLE novas AS ${sql}`);
        const cols = async t => (await db.exec(`SELECT name FROM pragma_table_info('${t}')`))[0].values.map(v => v[0]);
        const alvo = await cols(m.nome), vindas = await cols('novas');
        const falta = alvo.filter(c => !vindas.includes(c));
        if (falta.length || vindas.length !== alvo.length) throw erro(`${m.nome}: as colunas do modelo mudaram entre uma rodada e outra (${falta.join(', ') || 'há colunas a mais'}). Num incremental isso pede --full-refresh ou uma regra para esquema novo.`, `${m.nome}: the model's columns changed between runs (${falta.join(', ') || 'there are extra columns'}). An incremental model then needs --full-refresh or a rule for schema changes.`);
        if (m.config.unique_key) {
          const ks = [].concat(m.config.unique_key), k = ks.join(', ');
          for (const x of ks) if (!alvo.includes(x)) throw erro(`${m.nome}: unique_key='${x}' não é uma coluna do modelo.`, `${m.nome}: unique_key='${x}' is not a column of the model.`);
          const rep = await db.exec(`SELECT ${k} FROM novas GROUP BY ${k} HAVING COUNT(*) > 1`);
          if (rep.length) throw erro(`${m.nome}: a unique_key (${k}) aparece mais de uma vez nas linhas novas (${rep[0].values[0].join(', ')}). Muitos bancos param o MERGE aqui: deixe uma linha por chave antes.`, `${m.nome}: the unique_key (${k}) appears more than once in the new rows (${rep[0].values[0].join(', ')}). Many databases stop the MERGE here: leave one row per key first.`);
          await db.exec(`DELETE FROM ${m.nome} WHERE (${k}) IN (SELECT ${k} FROM novas)`);
        }
        await db.exec(`INSERT INTO ${m.nome} (${alvo.join(', ')}) SELECT ${alvo.join(', ')} FROM novas; DROP TABLE temp.novas`);
      } else {
        if (antes) await db.exec(`DROP ${antes} ${m.nome}`);
        await db.exec(`CREATE ${m.config.materialized === 'view' ? 'VIEW' : 'TABLE'} ${m.nome} AS ${sql}`);
        await db.exec(`SELECT * FROM ${m.nome} LIMIT 1`); // a view só mostra o erro quando é lida
      }
    } catch (e) {
      if (m.diretos.length && /no such table/i.test(e.message)) throw erro(`${m.nome} rodou antes de ${m.diretos[0]} existir. Você escreveu o nome da tabela direto, e assim o dbt não sabe que um depende do outro. Use {{ ref('${m.diretos[0]}') }}.`, `${m.nome} ran before ${m.diretos[0]} existed. You wrote the table name directly, so dbt does not know one depends on the other. Use {{ ref('${m.diretos[0]}') }}.`);
      throw e;
    }
  }
  return plano;
}
