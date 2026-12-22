const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

const root = __filename === '[stdin]' ? process.cwd() : path.resolve(__dirname, '..');
const source = fs.readFileSync(path.join(root, 'presentation.js'), 'utf8');
const first = source.indexOf('const battalionCompanyStrengths =');
const last = source.indexOf('const metricModal =');
assert(first >= 0 && last > first, 'Dashboard data block not found');

const sandbox = { document: { querySelector: () => null } };
vm.runInNewContext(
  source.slice(first, last) +
    ';globalThis.audit = { details: metricDetails, records: getBattalionTableRecords(), sortLabels: battalionSortLabels, workforceStudies: workforceProjectStudies, mariaProjects: mariaDaPenhaProjects };',
  sandbox
);
const { details, records, sortLabels, workforceStudies, mariaProjects } = sandbox.audit;
const battalionRecords = records.filter(record => record.unitType !== 'specialized');
const specializedRecords = records.filter(record => record.unitType === 'specialized');
const number = text => Number(String(text).replaceAll('.', ''));
const total = (items, getter) => items.reduce((sum, item) => sum + getter(item), 0);

const expectedStrength = {
  '1º BPM': 294, '2º BPM': 587, '3º BPM': 406, '4º BPM': 240,
  '5º BPM': 385, '6º BPM': 340, '7º BPM': 312, '8º BPM': 321,
  '9º BPM': 325, '10º BPM': 195, '11º BPM': 413, '12º BPM': 362,
  '13º BPM': 154, '14º BPM': 357, '15º BPM': 249, '16º BPM': 403,
  '17º BPM': 381, '18º BPM': 384, '19º BPM': 455, '20º BPM': 400,
  '21º BPM': 360, '22º BPM': 254, '23º BPM': 326, '24º BPM': 324,
  '25º BPM': 217, '26º BPM': 286, '27º BPM': 212, '28º BPM': 173,
  '29º BPM': 240, '30º BPM': 187, '31º BPM': 161, '32º BPM': 222,
  '33º BPM': 125, '34º BPM': 191
};
const expectedRegionalStrength = {
  '1º CRPM': 2250, '2º CRPM': 974, '3º CRPM': 1103, '4º CRPM': 1474,
  '5º CRPM': 1433, '6º CRPM': 1147, '7º CRPM': 893, '8º CRPM': 967
};
assert.equal(Object.keys(details.battalions.battalionTotals).length, 34);
for (const [name, expected] of Object.entries(expectedStrength)) {
  assert.equal(details.battalions.battalionTotals[name], expected, `BPM strength mismatch: ${name}`);
}
for (const [name, expected] of Object.entries(expectedRegionalStrength)) {
  assert.equal(details.battalions.crpmTotals[name], expected, `CRPM strength mismatch: ${name}`);
}
assert.equal(total(Object.values(details.battalions.battalionTotals), value => value), 10241);
assert.equal(total(Object.values(details.battalions.crpmTotals), value => value), 10241);
for (const [region, expected] of Object.entries(details.battalions.crpmTotals)) {
  const actual = total(
    Object.entries(details.battalions.battalionTotals)
      .filter(([unit]) => details.battalions.crpmByUnit[unit] === region),
    ([, value]) => value
  );
  assert.equal(actual, expected, `Regional total mismatch: ${region}`);
}

const expectedRestructuring = {
  '26º BPM': [286, 325, 39],
  '27º BPM': [212, 276, 24],
  '28º BPM': [173, 276, 63],
  '29º BPM': [240, 298, 28],
  '30º BPM': [187, 242, 35],
  '31º BPM': [161, 242, 51],
  '32º BPM': [222, 246, 44],
  '33º BPM': [125, 246, 71],
  '34º BPM': [191, 246, 55]
};
const expectedRestructuringAdjustments = {
  '27º BPM': -40, '28º BPM': -40, '29º BPM': -30, '30º BPM': -20,
  '31º BPM': -30, '32º BPM': 20, '33º BPM': -50
};
const restructuring = details.restructuring;
assert.equal(restructuring.units.length, 9);
for (const [name, current, reference, additional, region, average, losses, baseAdditional, manualAdjustment] of restructuring.units) {
  assert.deepEqual([current, reference, additional], expectedRestructuring[name], name);
  assert.equal(average, details.battalions.crpmTotals[region] / restructuring.regionalCounts[region]);
  assert.equal(reference, Math.ceil(average), `Reference mismatch: ${name}`);
  assert.equal(baseAdditional, Math.max(0, reference - current), `Base need mismatch: ${name}`);
  assert.equal(manualAdjustment, expectedRestructuringAdjustments[name] ?? 0, `Manual restructuring adjustment mismatch: ${name}`);
  assert.equal(additional, baseAdditional + manualAdjustment, `Adjusted need mismatch: ${name}`);
  assert.equal(losses, records.find(record => record.name === name).losses, `Restructuring losses mismatch: ${name}`);
  const row = restructuring.tableRows.find((item) => item[1] === name);
  assert(row, `Table row missing: ${name}`);
  assert.equal(number(row[5]), losses, `Table losses mismatch: ${name}`);
  assert.equal(number(row[6]), -additional, `Table need display mismatch: ${name}`);
}
assert.equal(total(restructuring.units, ([, current]) => current), 1797);
assert.equal(total(restructuring.units, ([, , , additional]) => additional), 410);
assert.equal(restructuring.totalNumber, 410);
assert.equal(total(restructuring.units, ([, current, , additional]) => current + additional), 2207);
assert.equal(total([...restructuring.units].sort((a, b) => b[3] - a[3]).slice(0, 5), ([, , , additional]) => additional), 284);

assert.equal(records.length, 53);
assert.equal(battalionRecords.length, 34);
assert.equal(specializedRecords.length, 19);
for (const [field, expected] of Object.entries({
  requiredPromotions2025: 320,
  requiredPromotions2026: 110,
  requiredPromotions: 430,
  movementBalance: -304,
  exonerations: 72,
  dismissals: 192,
  grossLosses: 694,
  losses: 1172,
  situation: -998,
  calculatedDeficit: 1172,
  restructuringNeed: 410,
  needAdjustment: -111,
  totalNeed: 1471
})) {
  assert.equal(total(battalionRecords, record => record[field]), expected, field);
}
for (const record of battalionRecords) {
  assert.equal(record.grossLosses, record.exonerations + record.dismissals + record.requiredPromotions, `Gross losses mismatch: ${record.name}`);
  const expectedPreviousLosses = record.name === '13º BPM' ? 48 : 0;
  assert.equal(record.losses, Math.max(0, record.grossLosses - record.movementBalance) + expectedPreviousLosses, `Losses mismatch: ${record.name}`);
  const expected = expectedRestructuring[record.name]?.[2] ?? null;
  assert.equal(record.restructuringNeed, expected, `Integrated restructuring mismatch: ${record.name}`);
  assert.equal(record.totalNeed, Math.max(0, record.calculatedDeficit + (expected ?? 0) + record.needAdjustment), `Consolidated need mismatch: ${record.name}`);
}
const expectedNeedAdjustments = {
  '1º BPM': -20, '2º BPM': -50, '3º BPM': -30, '4º BPM': -10,
  '7º BPM': 24, '10º BPM': -40, '11º BPM': -30, '12º BPM': -10,
  '15º BPM': 30, '19º BPM': 35, '25º BPM': 30, '26º BPM': -10,
  '29º BPM': -10, '34º BPM': -20
};
for (const record of battalionRecords) {
  assert.equal(record.needAdjustment, expectedNeedAdjustments[record.name] ?? 0, `Need adjustment mismatch: ${record.name}`);
}
const expectedAdjustedNeeds = {
  "1º BPM": 42,
  "2º BPM": 45,
  "3º BPM": 57,
  "4º BPM": 36,
  "7º BPM": 32,
  "10º BPM": 41,
  "11º BPM": 45,
  "12º BPM": 55,
  "15º BPM": 41,
  "19º BPM": 55,
  "25º BPM": 41,
  "26º BPM": 51,
  "29º BPM": 38,
  "34º BPM": 35
};
for (const [name, expected] of Object.entries(expectedAdjustedNeeds)) {
  assert.equal(battalionRecords.find(record => record.name === name).totalNeed, expected, `Adjusted need mismatch: ${name}`);
}
const unaffectedTableRow = details.battalions.tableRows.find(row => row[1] === '1º BPM');
const affectedTableRow = details.battalions.tableRows.find(row => row[1] === '26º BPM');
const battalionTotalRow = details.battalions.tableRows.find(row => row[1] === 'TOTAL DOS 34 BPMs');
assert(unaffectedTableRow[8].includes('<strong>—</strong>'), 'Unaffected BPM must show a hyphen');
assert(affectedTableRow[8].includes('<strong>39</strong>'), '26º BPM restructuring value missing');
assert(affectedTableRow[9].includes('<strong>51</strong>'), '26º BPM adjusted need mismatch');
assert(battalionTotalRow[7].includes('<strong>1.172</strong>'), 'Losses table total mismatch');
assert(battalionTotalRow[8].includes('<strong>410</strong>'), 'Restructuring table total mismatch');
assert(battalionTotalRow[9].includes('<strong>1.471</strong>'), 'Adjusted battalion table total mismatch');
const thirteenthBattalionRow = details.battalions.tableRows.find(row => row[1] === '13º BPM');
assert(thirteenthBattalionRow[7].includes('<strong>49</strong>'), '13º BPM previous losses adjustment missing');
assert(!thirteenthBattalionRow[7].includes('<strong>+48</strong>'), '13º BPM losses must not display a plus sign');
assert(thirteenthBattalionRow[7].includes('Perdas anteriores'), '13º BPM previous losses label missing');
assert(!thirteenthBattalionRow[7].includes('PERDAS ANTERIORES'), '13º BPM previous losses label must not be uppercase');
assert.equal(battalionRecords.filter(record => record.situation < 0).length, 28);
assert.equal(battalionRecords.filter(record => record.situation > 0).length, 6);
assert.equal(battalionRecords.filter(record => record.situation === 0).length, 0);

assert.equal(Object.keys(details.pog.companyStrengthByBattalion).length, 34);
assert.equal(Object.keys(details.pog.companyCitiesByBattalion).length, 34);
assert.equal(Object.keys(details.pog.territories).length, 34);
assert.equal(Object.keys(details.pog.companyCountByBattalion).length, 34);
assert.equal(total(Object.values(details.pog.companyCountByBattalion), value => value), 84);
assert.equal(total(Object.values(details.pog.companyStrengthByBattalion), values => total(values, value => value)), 10241);
for (let number = 1; number <= 34; number += 1) {
  const battalion = `${number}º BPM`;
  assert.equal(details.pog.companyCitiesByBattalion[battalion].length, details.pog.companyStrengthByBattalion[battalion].length, `Company/city mismatch: ${battalion}`);
}
assert.equal(total(Object.values(details.pog.companyCitiesByBattalion), cities => cities.filter(city => city == null).length), 1);
assert.equal(details.pog.companyCitiesByBattalion['2º BPM'][3], null);
assert.deepEqual(Array.from(details.pog.territories['2º BPM']), ['Juazeiro do Norte', 'Barbalha']);
assert.deepEqual(Array.from(details.pog.territories['3º BPM']), ['Sobral', 'Forquilha']);
assert.deepEqual(Array.from(details.pog.territories['5º BPM']), ['Centro', 'Carlito Pamplona']);
assert.deepEqual(Array.from(details.pog.territories['6º BPM']), ['Parangaba', 'Bairro de Fátima']);
assert.deepEqual(Array.from(details.pog.territories['8º BPM']), ['Aldeota', 'Vicente Pinzón']);
assert.deepEqual(Array.from(details.pog.territories['16º BPM']), ['Messejana', 'Jangurussu']);
assert.deepEqual(Array.from(details.pog.territories['17º BPM']), ['Conjunto Ceará', 'Bom Jardim']);
assert.deepEqual(Array.from(details.pog.territories['18º BPM']), ['Antônio Bezerra', 'Parquelândia']);
assert.deepEqual(Array.from(details.pog.territories['19º BPM']), ['Cambeba', 'Aerolândia']);
assert.deepEqual(Array.from(details.pog.territories['20º BPM']), ['Pirambu', 'Barra do Ceará']);
assert.deepEqual(Array.from(details.pog.territories['21º BPM']), ['Conjunto Esperança', 'Maraponga']);
assert.deepEqual(Array.from(details.pog.territories['22º BPM']), ['Papicu', 'Dionísio Torres']);
assert.deepEqual(Array.from(details.pog.territories['12º BPM']), ['Centro', 'Cumbuco']);
assert.deepEqual(Array.from(details.pog.territories['26º BPM']), ['Jurema', 'Nova Metrópole']);
assert.deepEqual(Array.from(details.pog.territories['27º BPM']), ['Tianguá', 'São Benedito']);
assert.deepEqual(Array.from(details.pog.territories['28º BPM']), ['Camocim', 'Granja']);
assert.deepEqual(Array.from(details.pog.territories['29º BPM']), ['Baturité', 'Guaramiranga']);
assert.deepEqual(Array.from(details.pog.territories['30º BPM']), ['Aracati', 'Beberibe']);
assert.deepEqual(Array.from(details.pog.territories['31º BPM']), ['Jaguaribe', 'Alto Santo']);
assert.deepEqual(Array.from(details.pog.territories['32º BPM']), ['Brejo Santo', 'Mauriti']);
assert.deepEqual(Array.from(details.pog.territories['33º BPM']), ['Campos Sales', 'Assaré']);
assert.deepEqual(Array.from(details.pog.territories['34º BPM']), ['Icó', 'Várzea Alegre']);
assert.deepEqual(Array.from(details.pog.territories['23º BPM']), ['Paraipaba', 'São Gonçalo do Amarante']);
assert.deepEqual(Array.from(details.pog.territories['25º BPM']), ['Horizonte', 'Pacajus']);

const csv = fs.readFileSync(path.join(root, 'data', 'saidas_batalhoes_2026.csv'), 'utf8').trim().split(/\r?\n/);
assert.equal(csv.length, 36);
for (const line of csv.slice(1, -1)) {
  const [name, ...values] = line.split(',');
  const record = battalionRecords.find(item => item.name === name);
  assert(record, `CSV BPM missing: ${name}`);
  assert.deepEqual(values.map(Number), [
    record.exonerations,
    record.dismissals,
    record.requiredPromotions2025,
    record.requiredPromotions2026,
    record.requiredPromotions,
    record.movementBalance,
    record.situation,
    record.calculatedDeficit,
    record.restructuringNeed ?? 0,
    record.needAdjustment,
    record.totalNeed
  ], `CSV mismatch: ${name}`);
}

assert.equal(number(details.exits.total), 16 + 64 + 284 + 113 + 552 + 215);
assert.equal(number(details.exits.stats[0][1]), 64 + 113);
assert.equal(number(details.exits.stats[1][1]), 16 + 284);
assert.equal(details.exits.stats.length, 4, 'Os cards anuais de exonerações e demissões devem permanecer consolidados');
assert(!details.exits.stats.some(([label]) => label.includes('Impactos atribuídos')), 'Card de impacto atribuído ainda presente');
assert.equal(number(details.exits.tableRows[1][4]), 397);
assert.equal(number(details.exits.tableRows[3][4]), 1244);
assert.equal(number(details.exits.tableRows[4][4]), 710);
assert.equal(details.exits.unitScope.tableRows.length, 5, 'Unit-scope loss table must contain four groups and a total');
assert.equal(details.exits.unitScope.unitLists.length, 2, 'Operational and administrative unit lists must remain separated');
assert(details.exits.unitScope.unitLists[0][1].includes('COPAC'), 'COPAC missing from the operational loss scope');
assert(details.exits.unitScope.unitLists[0][1].includes('BPGEP'), 'BPGEP must be restored to the operational loss scope');
assert(details.exits.unitScope.unitLists[1][1].includes('COGEIC'), 'Administrative units missing from the loss scope');
assert.deepEqual(
  Array.from(details.exits.unitScope.summary, row => number(row[1])),
  [941, 223, 80],
  'Operational, administrative and unassigned loss scopes mismatch'
);
assert.deepEqual(
  Array.from(details.exits.unitScope.tableRows[4].slice(2), number),
  [177, 300, 767],
  'Visible unit-scope component totals mismatch'
);
assert.equal(number(details.pog.total), 554 + 110 + 50);
assert.equal(number(details.pog.total) + number(details.raio.total) + number(details.copac.total), 1986);
assert.equal(number(details.battalions.total), 1644);

assert.deepEqual(Object.keys(sortLabels), ['unit', 'battalionStrength', 'movementBalance', 'restructuringNeed', 'totalNeed']);
assert.equal(sortLabels.unit, 'UNIDADE, ORDEM ALFANUMÉRICA');
assert.equal(sortLabels.restructuringNeed, 'REESTRUTURAÇÃO - DEC. 36.491/2025');
assert.equal(sortLabels.totalNeed, 'NECESSIDADE FINAL DE EFETIVO');
assert.deepEqual(Array.from(mariaProjects, project => project.name), ['OPÇÃO 1', 'OPÇÃO 2']);
assert(!source.includes('1O2D') && !source.includes('1O3D'), 'Nomenclaturas antigas ainda presentes no painel');
const mariaStudy = workforceStudies.find(study => study.key === 'mariaPenhaPog');
assert.equal(mariaStudy.value, '21 ou 60');
assert.equal(mariaStudy.meta, '7 ou 20 municípios');
assert.deepEqual(
  Array.from(mariaStudy.scenarios, scenario => Array.from(scenario)),
  [
    ['21', 'policiais para 7 municípios'],
    ['60', 'policiais para 20 municípios']
  ]
);
assert.deepEqual(
  Array.from(mariaStudy.stats.at(-1), value => value),
  ['Efetivo da opção', '21 ou 60', 'Somente os policiais desta opção; fora do total dos três eixos']
);
const mariaDetailStart = source.indexOf('function buildMariaDaPenhaProjectDetail(');
const mariaDetailEnd = source.indexOf('\nfunction renderMariaDaPenhaStudy()', mariaDetailStart);
assert(mariaDetailStart >= 0 && mariaDetailEnd > mariaDetailStart, 'Maria da Penha detail renderer not found');
const mariaDetailSandbox = { mariaDaPenhaProjects: mariaProjects };
vm.runInNewContext(
  source.slice(mariaDetailStart, mariaDetailEnd) +
    ';globalThis.renderMariaDetail = buildMariaDaPenhaProjectDetail;',
  mariaDetailSandbox
);
const mariaOptionOneDetail = mariaDetailSandbox.renderMariaDetail('opcao1');
const mariaOptionTwoDetail = mariaDetailSandbox.renderMariaDetail('opcao2');
assert(mariaOptionOneDetail.includes('<span>Efetivo da opção</span><strong>21</strong>'));
assert(mariaOptionTwoDetail.includes('<span>Efetivo da opção</span><strong>60</strong>'));
assert(!mariaOptionOneDetail.includes('2.007') && !mariaOptionOneDetail.includes('1.986 +'));
assert(!mariaOptionTwoDetail.includes('2.046') && !mariaOptionTwoDetail.includes('1.986 +'));

assert.deepEqual(
  Array.from(details.battalions.administrativeExits['15º BPM']),
  [2, 2],
  '15º BPM must retain the reconciled nature and the additional source process'
);
const expectedSpecializedMovement = {
  'RAIO - 1º BPM': -3, 'RAIO - 2º BPM': -3, 'RAIO - 3º BPM': 0,
  'RAIO - 4º BPM': -3, 'RAIO - 5º BPM': 0, 'RAIO - 6º BPM': 3,
  'RAIO - 7º BPM': -1, 'RAIO - 8º BPM': -1, 'RAIO - 9º BPM': 0,
  BEPI: 2, BOPE: 2, BPCHOQUE: 33, BPMA: -27, BPRE: 10,
  BPTUR: 0, COTAM: -10, COPAC: -5, RPMONT: -8
};
for (const [name, expected] of Object.entries(expectedSpecializedMovement)) {
  const unit = details.battalions.specializedUnits.find(item => item.name === name);
  assert(unit, `Specialized unit missing: ${name}`);
  assert.equal(unit.movementBalance, expected, `Official movement balance mismatch: ${name}`);
}
const copac = details.battalions.specializedUnits.find(item => item.name === 'COPAC');
assert(details.battalions.specializedUnits.some(item => item.name === 'BPGEP'), 'BPGEP must be restored to the specialized-unit table');
const raioTableRows = details.battalions.tableRows.filter(row => row[1].includes('RAIO'));
assert.equal(raioTableRows.length, 1, 'The nine BPRAIO units must occupy a single table row');
assert.equal(raioTableRows[0][1], 'BPRAIO (9 unidades)');
assert(raioTableRows[0][2].includes('<strong>3.141</strong>'), 'Consolidated BPRAIO strength mismatch');
assert(raioTableRows[0][3].includes('<strong>5</strong>'), 'Consolidated BPRAIO exonerations mismatch');
assert(raioTableRows[0][4].includes('<strong>17</strong>'), 'Consolidated BPRAIO dismissals mismatch');
assert(raioTableRows[0][5].includes('<strong>17</strong>'), 'Consolidated BPRAIO required promotions mismatch');
assert(raioTableRows[0][5].includes('2025: 13') && raioTableRows[0][5].includes('2026: 4'), 'Consolidated BPRAIO promotion years mismatch');
assert(raioTableRows[0][6].includes('<strong>-8</strong>'), 'Consolidated BPRAIO movement balance mismatch');
assert(raioTableRows[0][7].includes('<strong>49</strong>'), 'Consolidated BPRAIO losses mismatch');
assert(raioTableRows[0][9].includes('<strong>49</strong>'), 'Consolidated BPRAIO need mismatch');
const raioRecords = specializedRecords.filter(record => record.name.startsWith('RAIO -'));
const raioTotal = field => total(raioRecords, record => record[field] ?? 0);
assert.equal(raioRecords.length, 9);
assert.deepEqual(
  Array.from(raioRecords, record => record.losses),
  [8, 12, 3, 11, 13, 0, 1, 1, 0],
  'BPRAIO losses must be calculated by unit before consolidation'
);
assert.deepEqual(
  {
    strength: raioTotal('battalionStrength'),
    exonerations: raioTotal('exonerations'),
    dismissals: raioTotal('dismissals'),
    required2025: raioTotal('requiredPromotions2025'),
    required2026: raioTotal('requiredPromotions2026'),
    movementBalance: raioTotal('movementBalance'),
    losses: raioTotal('losses'),
    totalNeed: raioTotal('totalNeed')
  },
  { strength: 3141, exonerations: 5, dismissals: 17, required2025: 13, required2026: 4, movementBalance: -8, losses: 49, totalNeed: 49 }
);
assert.equal(copac.required2025, 5, 'COPAC 2025 required promotions mismatch');
assert.equal(copac.required2026, 2, 'COPAC 2026 required promotions mismatch');
assert.equal(total(specializedRecords, record => record.battalionStrength), 6832);
assert.equal(total(specializedRecords, record => record.exonerations), 17);
assert.equal(total(specializedRecords, record => record.dismissals), 55);
assert.equal(total(specializedRecords, record => record.requiredPromotions), 154);
assert.equal(total(specializedRecords, record => record.movementBalance ?? 0), 66);
assert.equal(total(specializedRecords, record => record.losses ?? 0), 183);
assert.equal(total(specializedRecords, record => record.needAdjustment), -10);
assert.equal(total(specializedRecords, record => record.totalNeed), 173);
assert.equal(specializedRecords.find(record => record.name === 'BPMA').needAdjustment, -10);
assert.equal(specializedRecords.find(record => record.name === 'BPMA').totalNeed, 30);
assert.equal(total(records, record => record.exonerations), 89);
assert.equal(total(records, record => record.dismissals), 247);
assert.equal(total(records, record => record.requiredPromotions), 584);

const pogUnits = details.pog.units;
assert.equal(pogUnits.length, 34);
assert.equal(total(pogUnits, ([, origin]) => origin), 6766);
assert.equal(total(pogUnits, ([, , destination]) => destination), 6462);
for (const [name, origin, destination, balance] of pogUnits) {
  assert.equal(destination - origin, balance, `POG movement mismatch: ${name}`);
}
assert.equal(total(pogUnits, ([, , , balance]) => Math.max(0, -balance)), 554);
assert.deepEqual(Array.from(pogUnits.find(([name]) => name === '12º BPM').slice(1)), [325, 285, -40]);
assert.deepEqual(Array.from(pogUnits.find(([name]) => name === '26º BPM').slice(1)), [533, 524, -9]);
assert.equal(
  total(pogUnits.filter(([name]) => name === '12º BPM' || name === '26º BPM'), ([, , , balance]) => balance),
  -49,
  '12º/26º BPM combined movement balance must be preserved after removing the 302-person structural transfer'
);

const raioLevels = details.raio.levels;
assert.equal(total(raioLevels, level => level.bases), 20);
assert.equal(total(raioLevels, level => level.cities), 31);
assert.equal(total(raioLevels, level => level.total), 912);
assert.equal(total(raioLevels, level => level.officers), 20);
assert.equal(total(raioLevels, level => level.enlisted), 892);
for (const level of raioLevels) {
  assert.equal(level.rows.length, level.bases, `RAIO bases mismatch: ${level.name}`);
  assert.equal(level.officers + level.enlisted, level.total, `RAIO officers/enlisted mismatch: ${level.name}`);
  assert.equal(level.administrative + level.guard + level.operational, level.enlisted, `RAIO functions mismatch: ${level.name}`);
  assert.equal(total(level.rows, row => number(row[7])), level.total, `RAIO table mismatch: ${level.name}`);
}

assert.equal(details.copac.tableRows.length, 12);
assert.equal(total(details.copac.tableRows, row => number(row[5])), 360);
assert.equal(total(details.copac.phases, phase => phase.total), 360);
assert.equal(total(details.copac.phases, phase => phase.bases), 12);
for (const phase of details.copac.phases) {
  assert.equal(phase.rows.length, phase.bases, `COPAC bases mismatch: ${phase.name}`);
  assert.equal(total(phase.rows, row => number(row[5])), phase.total, `COPAC table mismatch: ${phase.name}`);
}

const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'presentation.css'), 'utf8');
assert(css.includes('.detail-table th:nth-child(7) { overflow-wrap: normal; white-space: nowrap; }'), 'Movimentações heading must remain on one line');
assert(css.includes('*, *::before, *::after {') && css.includes('font-family: "Montserrat", "Segoe UI", Arial, sans-serif !important;'), 'Montserrat must be enforced across every dashboard element');
assert(css.includes('.project-study-card-total--scenarios { display: grid; grid-template-columns: 1fr;'), 'Maria da Penha scenarios must be stacked in the project card');
assert(html.includes('id="metricDetailBack"') && source.includes("metricDetailBack.addEventListener('click', closeMetricDetail)"), 'Botão de retorno ausente nos detalhamentos');
assert(!html.includes('id="metricDetailClose"') && !css.includes('.metric-dialog-close'), 'Botão fechar ainda presente nos detalhamentos');
assert(!html.includes('374 movimentações para especializadas'), 'Specialized-movement note must not be shown on the main card');
assert(!source.includes('Perdas dos BPMs para especializadas'), 'Specialized-movement stat must not be shown in the loss study');
assert(!source.includes('Movimentações dos BPMs para especializadas'), 'Specialized-movement breakdown must not be shown in the loss study');
for (const [key, expected] of Object.entries({ exits: 1244, pog: 1473, restructuring: 317, battalions: 346 })) {
  const match = html.match(new RegExp(`data-detail="${key}"[\\s\\S]*?<div class="metric-main"><strong>([\\d.]+)</strong>`));
  assert(match, `Card not found: ${key}`);
  assert.equal(number(match[1]), expected, `Card total mismatch: ${key}`);
}

console.log('Validated 34 BPMs, 8 CRPMs, 9 restructuring units, POG, RAIO, COPAC, all four cards and the BPM CSV.');

const exitControl = JSON.parse(fs.readFileSync(path.join(root, 'data', 'exoneracoes-demissoes-2026-controle.json'), 'utf8'));
assert.equal(exitControl.brutos.total, 409);
assert.equal(exitControl.nups_distintos + exitControl.ocorrencias_repetidas_mesmo_nup, exitControl.brutos.total);
assert.equal(exitControl.nups_distintos - exitControl.excluidos_BPGEP, exitControl.processos_considerados.total);
assert.equal(exitControl.processos_considerados.exoneracoes, 113);
assert.equal(exitControl.processos_considerados.demissoes, 284);
assert.equal(exitControl.total_registros_estudo, 80 + 397 + 767);
const additions = exitControl.conciliacao.novos_impactos_por_unidade;
assert.equal(exitControl.conciliacao.nups_distintos_legiveis, 396);
assert.equal(exitControl.nups_distintos, 397);
assert.equal(exitControl.ocorrencias_repetidas_mesmo_nup, 12);
assert.equal(exitControl.conciliacao.processos_anteriores + exitControl.conciliacao.processos_adicionados, 397);
for (const kind of ['exoneracoes', 'demissoes']) {
  assert.equal(total(exitControl.lancamentos_por_secao[kind], x => x), exitControl.brutos[kind]);
}
assert.equal(total(Object.values(additions), x => x.exoneracoes + x.demissoes), 20);
assert.equal(total(Object.values(exitControl.unidades), x => x.impactos_exoneracoes + x.impactos_demissoes), 356);
assert.equal(total(details.exits.unitScope.summary, row => number(row[1])), 1244);
assert.equal(total(details.exits.unitScope.tableRows.slice(0,4), row => number(row[2])+number(row[3])+number(row[4])),1244);
for (const r of records) {
  const c = exitControl.unidades[r.name];
  const increment = additions[r.name] || { exoneracoes: 0, demissoes: 0 };
  assert.equal(r.exonerations + increment.exoneracoes, c.impactos_exoneracoes, `Source exoneration control: ${r.name}`);
  assert.equal(r.dismissals + increment.demissoes, c.impactos_demissoes, `Source dismissal control: ${r.name}`);
  assert.equal(c.processos_exoneracoes - c.impactos_exoneracoes, r.name === '25º BPM' ? 1 : 0, `Person deduplication: ${r.name}`);
}
assert.equal(exitControl.unidades['25º BPM'].processos_exoneracoes, 6);
assert.equal(exitControl.unidades['25º BPM'].impactos_exoneracoes, 5);
const mapData = JSON.parse(fs.readFileSync(path.join(root, 'mapa', 'data', 'batalhoes-situacao.geojson'), 'utf8'));
for (const f of mapData.features) {
 const r = battalionRecords.find(x => x.name === f.properties.batalhao);
 assert.equal(f.properties.exoneracoes, exitControl.unidades[r.name].impactos_exoneracoes);
 assert.equal(f.properties.demissoes, exitControl.unidades[r.name].impactos_demissoes);
 assert.equal(f.properties.necessidade_pesquisada, r.totalNeed);
}


const bpgepRestored=records.find(r=>r.name==='BPGEP');
assert.deepEqual([bpgepRestored.battalionStrength,bpgepRestored.exonerations,bpgepRestored.dismissals,bpgepRestored.requiredPromotions2025,bpgepRestored.requiredPromotions2026,bpgepRestored.movementBalance,bpgepRestored.totalNeed],[582,0,2,48,12,77,0]);

const newBpgepSource = JSON.parse(fs.readFileSync(path.join(root, 'data', 'movimentacoes-bpgep-20261104-controle.json'), 'utf8'));
assert.equal(newBpgepSource.linhas.length, 6);
assert.equal(newBpgepSource.linhas.reduce((s,r)=>s+r['EFETIVO ATUAL'],0),582);
assert.equal(newBpgepSource.linhas.reduce((s,r)=>s+r['SALDO PERÍODO'],0),77);
assert.equal(newBpgepSource.efetivo_inicial_calculado+newBpgepSource.saldo_periodo,newBpgepSource.efetivo_atual);
assert.equal(newBpgepSource.totais['NOV/2026'],newBpgepSource.saldo_periodo);
assert.equal(bpgepRestored.totalNeed,Math.max(0,2+48+12-newBpgepSource.saldo_periodo));


// Every total shown in the situational table must use the current unit scope.
const completeSpecializedRow = details.battalions.tableRows.find(row => row[1] === 'TOTAL DAS UNIDADES ESPECIALIZADAS');
const completeTotalRow = details.battalions.tableRows.find(row => row[1] === 'TOTAL CONSOLIDADO');
assert(completeSpecializedRow[6].includes(`${specializedRecords.length} unidades apuradas`));
assert(completeTotalRow[2].includes(`${battalionRecords.length} BPMs + ${specializedRecords.length} especializadas`));
assert(completeTotalRow[2].includes('<strong>17.073</strong>'));
assert(completeTotalRow[9].includes('<strong>1.644</strong>'));

// The regional cards must reconcile to the same consolidated need.
const regionalSource = source.slice(source.indexOf('function getRegionalPersonnelNeeds()'), source.indexOf('function renderRegionalPersonnelNeeds()'));
vm.runInNewContext(regionalSource + ';globalThis.regions = getRegionalPersonnelNeeds();', sandbox);
assert.deepEqual(Array.from(sandbox.regions, row => row.totalNeed), [474, 337, 330, 503]);
assert.equal(total(sandbox.regions, row => row.territorialNeed), 1471);
assert.equal(total(sandbox.regions, row => row.specializedShare), 173);
assert.equal(total(sandbox.regions, row => row.totalNeed), number(details.battalions.total));

// The ticker uses the December snapshot; the historical need baseline stays frozen.
const ticker = html.match(/<section class="dashboard-ticker"[\s\S]*?<\/section>/)[0];
const tickerData = JSON.parse(fs.readFileSync(path.join(root, 'data/ticker-efetivo-20261210.json'), 'utf8'));
assert.equal(tickerData.referenceDate, '2026-12-10');
assert(ticker.includes('data-reference-date="2026-12-10"'));
assert.equal(tickerData.classifiedBatchAdded, 0);
assert.equal(tickerData.units.length, 34);
assert.deepEqual(tickerData.units.map(unit => unit.battalion).sort((a, b) => a - b), Array.from({length: 34}, (_, i) => i + 1));
const tickerSourceRows = tickerData.units.flatMap(unit => unit.sourceRows);
assert.equal(new Set(tickerSourceRows).size, tickerSourceRows.length, 'Each source row must be counted once');
assert.equal(tickerSourceRows.length, tickerData.sourceRowCount);
assert.equal(total(tickerData.units, unit => unit.strength), 10013);
assert.equal(tickerData.total, 10013);
assert(!ticker.includes('data-strength-region="total"'));
assert(!ticker.includes('10.013 PMs') && !ticker.includes('10/12/2026'));
assert.equal(ticker.split('data-strength-region=').length - 1, 8);
for (const unit of tickerData.units) {
  assert(Number.isInteger(unit.strength) && unit.strength >= 0);
  assert.equal(details.battalions.crpmByUnit[`${unit.battalion}º BPM`], `${unit.crpm}º CRPM`);
}
for (const command of tickerData.crpms) {
  assert.equal(command.strength, total(tickerData.units.filter(unit => unit.crpm === command.crpm), unit => unit.strength));
}
for (const [i, commands, expected] of [[0, [1, 5], 3315], [1, [2, 6], 2046], [2, [3, 7], 2100], [3, [4, 8], 2552]]) {
  const region = tickerData.regions[i];
  assert.deepEqual(region.crpms, commands);
  assert.equal(region.strength, expected);
  assert.equal(total(tickerData.units.filter(unit => commands.includes(unit.crpm)), unit => unit.strength), expected);
  const label = `${region.name} (${commands[0]}º E ${commands[1]}º CRPM) <strong>${expected.toLocaleString('pt-BR')} PMs</strong>`;
  assert.equal(ticker.split(label).length - 1, 2, 'Both copies of the animated ticker must match the snapshot');
}
assert.equal(total(tickerData.regions, region => region.strength), tickerData.total);
console.log('Validated all table totals, four regional need cards and territorial ticker.');


// O bloco inicial acima confere a pesquisa histórica. Aqui conferimos a versão
// exibida no navegador, incluindo a origem independente do efetivo ativo.
{
  const { currentStudy, mapRows } = require('../tools/current_study.js');
  const snapshot = require('../data/efetivo-20261210.js');
  const census = JSON.parse(fs.readFileSync(path.join(root, 'data/ticker-efetivo-20261210.json'), 'utf8'));
  const allocation = require('../allocations.js').compare(require('../allocation-data.js'));
  const live = currentStudy();
  const rows = live.records;
  const sum = (key, list = rows) => list.reduce((n, row) => n + row[key], 0);
  assert.equal(snapshot.referenceDate, census.referenceDate);
  assert.equal(snapshot.sourceSha256, census.sourceSha256);
  assert.equal(snapshot.sourceRowCount, 261);
  assert.equal(rows.length, 53);
  assert.equal(new Set(rows.map(r => r.name)).size, 53);
  for (const row of rows) {
    const unit = allocation.units.find(unit => unit.name === row.name);
    const prior = records.find(r => r.name === row.name);
    assert.equal(row.battalionStrength, snapshot.units[row.name]);
    assert.equal(row.before, prior.totalNeed);
    assert.equal(row.entries, unit.entries);
    assert.equal(row.outgoing, unit.outgoing);
    assert.equal(row.movementBalance, unit.entries - unit.outgoing);
    assert.equal(row.accumulatedBalance, prior.movementBalance + unit.net);
    const control = exitControl.unidades[row.name];
    assert.equal(row.exonerations, control.impactos_exoneracoes);
    assert.equal(row.dismissals, control.impactos_demissoes);
    const updatedLoss = Math.max(0, row.grossLosses - prior.movementBalance) + (prior.manualLossAdjustment || 0);
    const revised = Math.max(0, updatedLoss + (prior.restructuringNeed || 0) + prior.needAdjustment);
    assert.equal(row.needDelta, revised - prior.totalNeed);
    assert.equal(row.totalNeed, Math.max(0, revised - unit.net));
  }
  assert.deepEqual(['battalionStrength', 'entries', 'outgoing', 'movementBalance', 'before', 'totalNeed'].map(k => sum(k)),
    [16689, 2047, 569, 1478, 1644, 346]);
  const cotam = rows.find(r => r.name === 'COTAM');
  assert.deepEqual([cotam.battalionStrength, cotam.entries, cotam.outgoing, cotam.movementBalance, cotam.before, cotam.totalNeed],
    [250, 111, 5, 106, 16, 0]);
  const { battalions, restructuring, pog } = live.details;
  assert.equal(battalions.total, '346');
  assert.equal(battalions.tableRows.length, 49);
  assert(battalions.tableRows.every(row => row.length === 10));
  const grouped = battalions.tableRows.find(row => row[1] === 'BPRAIO (9 unidades)');
  assert(grouped[2].includes('3.145') && grouped[6].includes('+40') && grouped[9].includes('>25<'));
  for (const group of allocation.crpms) {
    const members = rows.filter(r => r.crpm === group.name);
    assert.equal(sum('totalNeed', members), group.after);
    assert.equal(sum('battalionStrength', members), battalions.crpmTotals[group.name]);
  }
  const expectedMap = mapRows(rows);
  for (const f of mapData.features) {
    const actual = f.properties;
    for (const [key, value] of Object.entries(expectedMap[actual.batalhao])) {
      assert.equal(actual[key], value, actual.batalhao + ' / ' + key);
    }
    assert.equal(actual.efetivo, census.units.find(r => r.battalion === actual.numero).strength);
  }
  assert.equal(restructuring.totalNumber, 317);
  assert.equal(total(restructuring.units, row => row[1]), 1994);
  assert.equal(total(pog.units, row => row[1]), 7279);
  assert.equal(total(pog.units, row => row[2]), 8316);
  assert.equal(total(pog.units, row => Math.max(0, -row[3])), 41);
  assert.equal(number(pog.total), 201);
  assert.equal(number(pog.total) + number(live.details.raio.total) + number(live.details.copac.total), 1473);
  const panel = html + fs.readFileSync(path.join(root, 'allocations.js'), 'utf8');
  for (const removed of ['Movimentações por unidade', 'Entradas e saídas por modalidade', 'allocationSurplus',
    'allocation-reference-note', 'PMs do lote em', 'allocationTableSummary']) assert(!panel.includes(removed));
  console.log('Validated all 53 current units, the comparison, the active strength report and 34 map points.');
}

assert(!source.includes('64 processos agregados') && !source.includes('Classificação exclusiva deste estudo'));
assert(details.exits.stats.every(row => row.length === 2));
