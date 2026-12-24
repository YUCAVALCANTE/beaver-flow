// Beaver.flow: as tabelas do nível avançado têm nomes em português nos dois idiomas, como numa base de verdade.
// Em inglês, "See the tables" mostra embaixo de cada uma o que os nomes querem dizer.
const G = {
  apagada: 'deleted (0 or 1)', arquivo: 'file', arquivos: 'files', ate: 'to', atualizado_em: 'updated at', bacias: 'basins', bairro: 'neighbourhood', bairros: 'neighbourhoods',
  bronze_casas: 'raw houses', bronze_eventos: 'raw events', bronze_leituras: 'raw readings', casa: 'house', casas: 'houses', cdc_casas: 'change log of the houses', chegou_em: 'arrived at',
  coluna: 'column', colunas_usadas: 'columns in use', consulta: 'query', consumo: 'usage', contas: 'bills', controle: 'load control', corpo: 'body', data: 'date', de: 'from', defeito: 'defect (0 or 1)',
  dias: 'days', dim_casa: 'house dimension', dim_casas: 'house dimension', esperado: 'expected', eventos: 'events', fato_consumo: 'usage fact', fila: 'queue', filtro: 'filter',
  foto_cadastro: 'snapshot of the house list', foto_casas: 'snapshot of the houses', gb_lidos: 'GB read', gold_consumo: 'usage in Gold', gold_diario: 'daily usage in Gold', historico: 'history',
  id_bacia: 'basin id', id_casa: 'house id', id_conta: 'bill id', id_evento: 'event id', id_leitura: 'reading id', lado_dim: 'dimension side', lado_fato: 'fact side', leitor: 'reader', leituras: 'readings',
  limites: 'limits', linha: 'row number', linhas: 'rows', litros: 'litres', lote: 'batch', lsn: 'log sequence number', maior_casa: 'highest house', marca: 'mark', media: 'average', media_bacia: 'average per basin',
  medido_em: 'measured at', menor_casa: 'lowest house', motivo: 'reason', n: 'count', nivel_diario: 'daily level', nivel_m3: 'level in m3', nome: 'name', op: 'operation', origem_leituras: 'readings at the source',
  painel: 'dashboard', parcial: 'partial', particao: 'partition', pedacos: 'pieces', pedido: 'request', pesadas: 'heavy ones', por_nome: 'by name', posicao: 'position', progresso: 'progress', quarentena: 'quarantine',
  recebido_em: 'received at', reservatorio: 'reservoir', saida_m3: 'outflow in m3', sal: 'salt', silver_casas: 'clean houses', silver_leituras: 'clean readings', soma: 'sum', soma3: '3-day sum', tabela: 'table',
  tolerancia: 'tolerance', valido_ate: 'valid until', valido_de: 'valid from', valor: 'amount', versao: 'version', vistos: 'already seen', volume_diario: 'daily volume',
};
export const glossario = nomes => [...new Set(nomes)].filter(n => G[n]).map(n => `${n} = ${G[n]}`).join(' · ');
