// Beaver.flow: idioma. Todo texto do conteúdo vem como { pt, en }; os da interface usam L(pt, en).
let lang = 'pt';
export const getLang = () => lang;
export function setLang(l) { lang = l === 'en' ? 'en' : 'pt'; document.documentElement.lang = lang === 'en' ? 'en' : 'pt-BR'; }
export const tx = o => o == null ? '' : typeof o === 'string' ? o : (o[lang] ?? o.pt ?? '');
export const L = (pt, en) => lang === 'en' ? en : pt;
export const num = n => new Intl.NumberFormat(lang === 'en' ? 'en-GB' : 'pt-BR').format(n);
// Célula de tabela: texto nos dois idiomas é traduzido; número, texto simples e vazio passam como estão
export const cel = v => v && typeof v === 'object' ? tx(v) : v;
