// Usa os mesmos cálculos do painel, sem depender de um navegador ou de dados individuais.
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const root = path.resolve(__dirname, '..');

function currentStudy() {
  const source = fs.readFileSync(path.join(root, 'presentation.js'), 'utf8');
  const start = source.indexOf('const battalionCompanyStrengths =');
  const end = source.indexOf('const metricModal =');
  if (start < 0 || end < start) throw new Error('Bloco de cálculo ausente.');
  return vm.runInNewContext(source.slice(start, end) +
    ';({ records: getBattalionTableRecords(), details: metricDetails, studies: workforceProjectStudies })', {
    document: { querySelector: () => null },
    window: {
      PERSONNEL_ACTIVE_STRENGTH: require('../data/efetivo-20261210.js'),
      PERSONNEL_ALLOCATION_DATA: require('../allocation-data.js'),
      PersonnelAllocationComparison: require('../allocations.js')
    }
  });
}

function mapRows(records) {
  const rows = records.filter(r => r.unitType !== 'specialized');
  if (rows.length !== 34) throw new Error('Quantidade de batalhões incorreta.');
  return Object.fromEntries(rows.map(r => [r.name, {
    efetivo: r.battalionStrength, exoneracoes: r.exonerations, demissoes: r.dismissals,
    requeridas_2025: r.requiredPromotions2025, requeridas_2026: r.requiredPromotions2026,
    requeridas: r.requiredPromotions, movimentacoes: r.movementBalance,
    entradas: r.entries, saidas: r.outgoing, saldo_acumulado: r.accumulatedBalance,
    situacao: r.situation, perdas: r.losses, reestruturacao: r.restructuringNeed ?? 0,
    necessidade_pesquisada: r.before, acrescimo_pedidos: r.needDelta, necessidade: r.totalNeed
  }]));
}

module.exports = { currentStudy, mapRows };
if (require.main === module) {
  const rows = mapRows(currentStudy().records);
  if (process.argv.includes('--update-map')) {
    const file = path.join(root, 'mapa/data/batalhoes-situacao.geojson');
    const data = JSON.parse(fs.readFileSync(file, 'utf8'));
    const names = new Set(data.features.map(f => f.properties.batalhao));
    if (data.features.length !== 34 || names.size !== 34) throw new Error('Mapa inconsistente.');
    for (const { properties } of data.features) {
      const row = rows[properties.batalhao];
      if (!row) throw new Error('Batalhão ausente da análise.');
      delete properties.ajuste_necessidade;
      Object.assign(properties, row);
    }
    fs.writeFileSync(file, JSON.stringify(data));
  } else {
    process.stdout.write(JSON.stringify(rows));
  }
}

