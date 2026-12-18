const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');
const root = __filename === '[stdin]' ? process.cwd() : path.resolve(__dirname, '..');
function load(name) {
  const sandbox = { module: { exports: {} } };
  vm.runInNewContext(fs.readFileSync(path.join(root, name), 'utf8'), sandbox);
  return sandbox.module.exports;
}
const publishedData = load('allocation-data.js');
const data = Object.freeze({ ...publishedData, cotam: undefined, batches: Object.freeze([]) });
const { compare, validateData } = load('allocations.js');
const { changeTone } = load('allocations.js');
assert.equal(changeTone(10, 'strength'), 'gain');
assert.equal(changeTone(-10, 'strength'), 'loss');
assert.equal(changeTone(-10, 'need'), 'gain');
assert.equal(changeTone(10, 'need'), 'loss');
assert.equal(changeTone(0, 'need'), 'neutral');
assert.equal(changeTone(null, 'strength'), 'neutral');
const clone = () => JSON.parse(JSON.stringify(data));
const waiting = compare(data);
assert.equal(data.baseline.units.length, 53);
assert.equal(waiting.before, 1644);
assert.equal(waiting.after, null);
assert.equal(waiting.received, null);
assert.equal(waiting.percent, null);
assert.equal(waiting.ready, false);
assert.equal(Object.isFrozen(data.baseline.units[0]), true);
assert.deepEqual(Array.from(waiting.regions, r => r.before), [424, 302, 295, 450, 173]);
assert.equal(waiting.regions.reduce((s,r)=>s+r.before,0),1644);
// Frozen snapshot must match the deployed accounting before any new allocation.
const source = fs.readFileSync(path.join(root, 'presentation.js'),'utf8');
const sandbox = { document: { querySelector: () => null } };
vm.runInNewContext(source.slice(source.indexOf('const battalionCompanyStrengths ='), source.indexOf('const metricModal =')) +
  ';globalThis.records = getBattalionTableRecords();', sandbox);
for(const unit of data.baseline.units) {
  assert.equal(unit.need, sandbox.records.find(r=>r.name===unit.id).totalNeed, unit.id);
}
function batch(id, records, status = 'confirmed', date = '2026-12-11') {
  return {id,label:id,date,baselineId:data.baseline.id,status,records};
}
const eligible = data.baseline.units.find(u=>u.kind==='territorial' && u.need>10);
const other = data.baseline.units.find(u=>u.kind==='territorial' && u.need>10 && u.id!==eligible.id);
const specialized = data.baseline.units.find(u=>u.kind==='specialized' && u.need>0);
let fixture=clone();
fixture.batches=[batch('lote-1',[{unitId:eligible.id,received:5}]),batch('lote-2',[{unitId:eligible.id,received:7}])];
assert.equal(compare(fixture,'lote-1').after,1639);
assert.equal(compare(fixture,'lote-2').after,1632);
assert.equal(compare(fixture).received,12);
assert.equal(compare(fixture).percent,12*100/1644);
assert.equal(data.batches.length,0);
fixture=clone();
fixture.batches=[batch('planejamento',[{unitId:eligible.id,received:100}],'planned')];
assert.equal(compare(fixture).after,null);
// Surplus stays in the receiving unit, never covering another unit.
fixture.batches=[batch('reforco',[{unitId:eligible.id,received:eligible.need+100},{unitId:other.id,received:2},{unitId:specialized.id,received:1}])];
let result=compare(fixture);
assert.equal(result.after,1644-eligible.need-3);
assert.equal(result.surplus,100);
assert.equal(result.regions.reduce((s,r)=>s+r.after,0),result.after);
assert.equal(result.units.find(u=>u.id===eligible.id).after,0);
assert.equal(result.units.find(u=>u.id===other.id).after,other.need-2);
assert.equal(result.regions.find(r=>r.id==='specialized').after,172);
// Confirmed zero differs from no data.
fixture=clone();
fixture.batches=[batch('zero',[{unitId:eligible.id,received:0}])];
assert.equal(compare(fixture).ready,true);
assert.equal(compare(fixture).percent,0);
assert.equal(compare(fixture).after,1644);
const invalid = [
  [{unitId:eligible.id,received:-1}],
  [{unitId:eligible.id,received:1.5}],
  [{unitId:eligible.id,received:'5'}],
  [{unitId:'unidade inexistente',received:5}],
  [{unitId:eligible.id,received:5},{unitId:eligible.id,received:5}],
  [{unitId:eligible.id,received:5,nome:'campo proibido'}]
];
for(const records of invalid) {
 fixture=clone();fixture.batches=[batch('invalido',records)];assert.throws(()=>compare(fixture));
}
fixture=clone();fixture.batches=[batch('duplicado',[{unitId:eligible.id,received:1}]),batch('duplicado',[{unitId:other.id,received:1}])];assert.throws(()=>compare(fixture));
fixture=clone();fixture.batches=[batch('data',[{unitId:eligible.id,received:1}],'confirmed','2026-02-30')];assert.throws(()=>compare(fixture));
fixture=clone();fixture.batches=[batch('outra-base',[{unitId:eligible.id,received:1}])];fixture.batches[0].baselineId='outra';assert.throws(()=>compare(fixture));
fixture=clone();fixture.baseline.totalNeed=1;assert.throws(()=>validateData(fixture));
assert.throws(()=>compare(data,'inexistente'));
const html=fs.readFileSync(path.join(root,'index.html'),'utf8');
assert(html.indexOf('id="allocationComparison"')>html.indexOf('id="dashboardTicker"'));
assert(html.indexOf('src="allocation-data.js')<html.indexOf('src="allocations.js'));
assert(!html.includes('30,4%'));
assert.equal(data.batches.length,0,'Empty fixture must stay separate from published lots');
const actual = compare(publishedData);
assert.equal(publishedData.batches.length, 1);
assert.equal(publishedData.batches[0].status, 'classified');
assert.equal(publishedData.batches[0].id, 'classificacao-bcg224-20261204');
assert.equal(publishedData.batches[0].records.length, 34);
assert.equal(actual.projected, true);
assert.equal(actual.before, 1644);
assert.equal(actual.received, 1491);
const original = compare({ ...publishedData, cotam: undefined });
assert.equal(original.after, 489);
assert.equal(original.surplus, 336);
assert.equal(actual.after, 484);
const flow = publishedData.cotam;
assert.equal(flow.incoming.length, 24);
assert.equal(flow.incoming.reduce((n, u) => n + u.count, 0), 108);
assert.equal(flow.history.reduce((n, y) => n + y.entries - y.exits, 0), 110);
assert.equal(actual.units.reduce((n, u) => n + u.transfer, 0), -1);
assert.deepEqual(Array.from(actual.crpms, r => r.transfer), [-47,-19,-2,0,-25,-9,-2,-2]);
for (const entry of flow.incoming) {
  const u = actual.units.find(unit => unit.id === entry.origin);
  assert.equal(u.transfer, -entry.count);
  assert.equal(u.after, Math.max(0, u.before + entry.count - u.received));
}
const cotam = actual.units.find(unit => unit.id === 'COTAM');
assert.deepEqual([cotam.before, cotam.received, cotam.transfer, cotam.after, cotam.surplus], [16, 0, 107, 0, 0]);
for (const incoming of [[...flow.incoming, flow.incoming[0]], [{origin:'COTAM', count:1}], [{origin:'COPAC', count:-1}]]) {
  assert.throws(() => compare({...publishedData, cotam: {...flow, incoming}}));
}
assert.throws(() => compare({...publishedData, cotam: {...flow, incomingDate: '2026-11-10'}}));
assert.equal(compare({...publishedData, batches: [...publishedData.batches, batch('novo', [{unitId:'COTAM', received:0}])]}).after, 484);
assert.equal(actual.reduction, 1160);
assert.equal(actual.surplus, 239);
assert.deepEqual(Array.from(actual.regions, r => r.after), [0, 5, 60, 260, 159]);
assert.deepEqual(Array.from(actual.crpms, r => r.received), [372, 197, 152, 134, 284, 206, 88, 58]);
assert.deepEqual(Array.from(actual.crpms, r => r.after), [0, 0, 27, 151, 0, 5, 33, 109]);
const actualTerritorial = actual.units.filter(r => r.kind === 'territorial');
assert.equal(actualTerritorial.reduce((s,r) => s+r.after, 0), 325);
assert.equal(actualTerritorial.filter(r => r.after === 0).length, 16);
assert.equal(actualTerritorial.filter(r => r.surplus > 0).length, 16);
for (const unit of actualTerritorial) {
  assert.equal(unit.crpm, sandbox.records.find(r => r.name === unit.id).crpm);
  assert.equal(unit.after, Math.max(0, unit.before-unit.received-unit.transfer));
}
assert.equal(actual.units.filter(r => r.kind === 'specialized').reduce((s,r) => s+r.received,0), 0);
assert.equal(actual.units.filter(r => r.kind === 'specialized').reduce((s,r) => s+r.after,0), 159);
fixture=clone();
fixture.batches=[batch('classificado',[{unitId:eligible.id,received:5}],'classified')];
assert.equal(compare(fixture).projected,true);
assert.equal(compare(fixture).after,1639);
fixture.batches[0].status='confirmed';
assert.equal(compare(fixture).projected,false);
assert.equal(compare(fixture).after,1639);
assert(html.includes('metric-before-reference'));
assert(html.includes('<strong>1.644 PMs</strong>'));
const mainCard = html.match(/data-detail="battalions"[\s\S]*?<div class="metric-main"><strong>([\d.]+)<\/strong>/);
assert.equal(Number(mainCard[1].replaceAll('.', '')), actual.after);
assert(!html.includes('Saldo com o COTAM'));
for (const header of html.matchAll(/<thead><tr>(.*?)<\/tr><\/thead>/g)) {
  assert.equal((header[1].match(/<th scope="col">/g) || []).length, 7);
}
for (const title of ['Necessidade pesquisada', 'Efetivo classificado', 'Necessidade remanescente', 'Variação da necessidade', 'Reforço estratégico de efetivo']) {
  assert.equal(html.split('<th scope="col">' + title + '</th>').length - 1, 2, title);
}
assert(html.includes('REDUÇÃO DA NECESSIDADE'));
console.log('Validated frozen baseline, 53 units, territorial regions and specialized subtotal, pending state, cumulative confirmed lots, planned lots, zero allocations, surplus isolation and invalid inputs.');

