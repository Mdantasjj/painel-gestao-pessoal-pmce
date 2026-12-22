const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const readJson = (relative) => JSON.parse(fs.readFileSync(path.join(root, relative), 'utf8'));
const municipalities = readJson('mapa/data/municipios-ceara-2026.geojson');
const neighborhoods = readJson('mapa/data/bairros-fortaleza.geojson');
const battalions = readJson('mapa/data/batalhoes-situacao.geojson');
const regions = readJson('mapa/data/crpm-regioes.geojson');
const aisRegions = readJson('mapa/data/ais-regioes.geojson');
const cancellations = readJson('mapa/data/cancelamentos-2026.json');
const totalOccurrences = readJson('mapa/data/ocorrencias-atendidas-2026.json');
const averageTimes = readJson('mapa/data/tempos-medios-2026.json');
const communities = readJson('mapa/data/favelas-comunidades-urbanas-ceara-2022.geojson');
const sum = (field) => battalions.features.reduce((total, feature) => total + Number(feature.properties[field] || 0), 0);

assert.equal(municipalities.features.length, 184, 'A malha deve conter os 184 municípios do Ceará');
assert.equal(neighborhoods.features.length, 121, 'A camada deve conter os 121 bairros oficiais de Fortaleza');
assert.equal(battalions.features.length, 34, 'O mapa deve conter os 34 BPMs territoriais');
assert.equal(regions.features.length, 8, 'O mapa deve conter as oito divisões de CRPM');
assert.equal(aisRegions.features.length, 33, 'A camada AIS deve conter as 33 regiões com geometria disponível');
assert.equal(cancellations.total_registros, 23816, 'Total de cancelamentos divergente');
assert.equal(cancellations.ocorrencias_unicas, 23491, 'Total de ocorrências canceladas únicas divergente');
assert.equal(Object.keys(cancellations.por_ais).length, 34, 'Cobertura AIS dos cancelamentos divergente');
assert.equal(Object.values(cancellations.por_ais).reduce((total, value) => total + value, 0), 23816, 'Soma dos cancelamentos por AIS divergente');
assert.equal(Object.keys(cancellations.por_municipio).length, 120, 'Cobertura municipal dos cancelamentos divergente');
assert.equal(totalOccurrences.total_geral, 497094, 'Total de ocorrências atendidas divergente');
assert.equal(Object.keys(totalOccurrences.por_ais).length, 34, 'Cobertura AIS das ocorrências atendidas divergente');
assert.equal(Object.values(totalOccurrences.por_ais).reduce((total, value) => total + value, 0), 497094, 'Soma das ocorrências atendidas por AIS divergente');
assert.deepEqual(totalOccurrences.ais_sem_geometria, ['AIS 12'], 'Registro territorial sem geometria divergente');
assert.equal(totalOccurrences.auditoria.divergencias, 0, 'A auditoria das ocorrências atendidas encontrou divergências');
assert.equal(averageTimes.total_ocorrencias_analisadas, 37814, 'Total analisado dos tempos médios divergente');
assert.equal(averageTimes.quantidade_ais, 34, 'Cobertura AIS dos tempos médios divergente');
assert.equal(communities.features.length, 702, 'Total de Favelas e Comunidades Urbanas do Ceará divergente');
assert.equal(communities.metadata.fortaleza, 503, 'Total de comunidades de Fortaleza divergente');
assert.equal(communities.metadata.municipios, 30, 'Cobertura municipal das comunidades divergente');
assert.equal(new Set(communities.features.map(feature => feature.properties.codigo_fcu)).size, 702, 'Códigos de comunidades duplicados');
assert(communities.features.every(feature => feature.properties.ais && feature.properties.bpm && feature.properties.crpm), 'Comunidade sem relação territorial');
assert(communities.features.filter(feature => feature.properties.municipio === 'Fortaleza').every(feature => feature.properties.bairro_referencia), 'Comunidade de Fortaleza sem bairro de referência');
assert.equal(Object.keys(averageTimes.por_ais).length, 34, 'Agregados AIS dos tempos médios divergentes');
assert(averageTimes.tempo_estadual.resposta_min > 0 && averageTimes.tempo_estadual.resposta_min < 60, 'Tempo médio estadual inválido');
assert.equal(new Set(municipalities.features.map(feature => feature.properties.codigo_ibge)).size, 184, 'Códigos IBGE municipais duplicados');
assert.equal(new Set(battalions.features.map(feature => feature.properties.batalhao)).size, 34, 'Batalhões duplicados');
assert.equal(sum('efetivo'), 10013, 'Total do efetivo dos BPMs divergente');
assert.equal(sum('exoneracoes'), 83, 'Total de exonerações divergente');
assert.equal(sum('demissoes'), 196, 'Total de demissões divergente');
assert.equal(sum('requeridas'), 430, 'Total de requeridas divergente');
assert.equal(sum('movimentacoes'), 1341, 'Saldo das movimentações divergente');
assert.equal(sum('perdas'), 321, 'Necessidade situacional divergente');
assert.equal(sum('reestruturacao'), 317, 'Reestruturação divergente');
assert.equal(sum('entradas'), 1854);
assert.equal(sum('saidas'), 513);
assert.equal(sum('saldo_acumulado'), 1037);
assert.equal(sum('necessidade_pesquisada'), 1471);
assert.equal(sum('acrescimo_pedidos'), 14);
assert.equal(sum('necessidade'), 197, 'Necessidade consolidada ajustada dos 34 BPMs divergente');

for (const feature of municipalities.features) {
  const properties = feature.properties;
  assert(properties.municipio && properties.codigo_ibge && properties.ais && properties.bpm && properties.crpm, `Município incompleto: ${properties.municipio}`);
  assert(['Polygon', 'MultiPolygon'].includes(feature.geometry.type), `Geometria municipal inválida: ${properties.municipio}`);
  assert(Number.isInteger(properties.populacao_estimada_2026) && properties.populacao_estimada_2026 > 0, `População 2026 inválida: ${properties.municipio}`);
  assert(properties.idhm_2010 > 0 && properties.idhm_2010 < 1, `IDHM 2010 inválido: ${properties.municipio}`);
}

for (const feature of battalions.features) {
  const properties = feature.properties;
  assert.equal(feature.geometry.type, 'Point', `Marcador inválido: ${properties.batalhao}`);
  assert.equal(properties.movimentacoes, properties.entradas - properties.saidas);
  assert.equal(properties.necessidade, Math.max(0, properties.necessidade_pesquisada + properties.acrescimo_pedidos - properties.movimentacoes), `Necessidade divergente: ${properties.batalhao}`);
  assert(Number.isInteger(properties.efetivo) && Number.isInteger(properties.necessidade), `Efetivo fracionário: ${properties.batalhao}`);
}

for (const feature of neighborhoods.features) {
  const properties = feature.properties;
  assert(properties.bairro && properties.ais && properties.bpm && properties.crpm, `Bairro incompleto: ${properties.bairro}`);
  assert(['1º CRPM', '5º CRPM'].includes(properties.crpm), `CRPM inválido em Fortaleza: ${properties.bairro}`);
}

const neighborhoodsWithPopulation = neighborhoods.features.filter(feature => Number.isInteger(feature.properties.populacao_2010));
const neighborhoodsWithIdhb = neighborhoods.features.filter(feature => Number.isFinite(feature.properties.idhb_2010));
assert.equal(neighborhoodsWithPopulation.length, 116, 'Cobertura da população de bairros de Fortaleza divergente');
assert.equal(neighborhoodsWithIdhb.length, 116, 'Cobertura do IDH-B de Fortaleza divergente');
assert(neighborhoodsWithPopulation.every(feature => feature.properties.populacao_2010 > 0), 'População de bairro inválida');
assert(neighborhoodsWithIdhb.every(feature => feature.properties.idhb_2010 > 0 && feature.properties.idhb_2010 < 1), 'IDH-B de bairro inválido');

const neighborhoodsPerCrpm = neighborhoods.features.reduce((counts, feature) => {
  counts[feature.properties.crpm] = (counts[feature.properties.crpm] || 0) + 1;
  return counts;
}, {});
assert.deepEqual(neighborhoodsPerCrpm, { '1º CRPM': 72, '5º CRPM': 49 }, 'Divisão dos bairros de Fortaleza divergente');
assert.deepEqual(
  regions.features.map(feature => feature.properties.crpm).sort(),
  ['1º CRPM', '2º CRPM', '3º CRPM', '4º CRPM', '5º CRPM', '6º CRPM', '7º CRPM', '8º CRPM'],
  'Relação de CRPMs divergente'
);
assert.equal(regions.features.reduce((total, feature) => total + feature.properties.quantidade_batalhoes, 0), 34, 'BPMs dos CRPMs divergentes');
assert.equal(regions.features.reduce((total, feature) => total + feature.properties.municipios_integrais, 0), 183, 'Municípios integrais dos CRPMs divergentes');
assert.equal(regions.features.reduce((total, feature) => total + feature.properties.bairros_fortaleza, 0), 121, 'Bairros dos CRPMs divergentes');
for (const feature of regions.features) {
  assert(['Polygon', 'MultiPolygon'].includes(feature.geometry.type), `Geometria regional inválida: ${feature.properties.crpm}`);
  assert.equal(feature.properties.label_coordinates.length, 2, `Rótulo regional inválido: ${feature.properties.crpm}`);
  const polygons = feature.geometry.type === 'Polygon' ? [feature.geometry.coordinates] : feature.geometry.coordinates;
  assert.equal(polygons.reduce((total, polygon) => total + Math.max(0, polygon.length - 1), 0), 0, `Microfrestas internas no contorno: ${feature.properties.crpm}`);
}

assert.equal(new Set(aisRegions.features.map(feature => feature.properties.ais)).size, 33, 'AIS duplicadas na camada territorial');
assert(!aisRegions.features.some(feature => feature.properties.ais === 'AIS 12'), 'A AIS 12 não deve receber polígono inventado');
for (const feature of aisRegions.features) {
  assert(['Polygon', 'MultiPolygon'].includes(feature.geometry.type), `Geometria AIS inválida: ${feature.properties.ais}`);
  assert.equal(feature.properties.label_coordinates.length, 2, `Rótulo AIS inválido: ${feature.properties.ais}`);
}

const html = fs.readFileSync(path.join(root, 'mapa/index.html'), 'utf8');
const dashboardHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
const css = fs.readFileSync(path.join(root, 'mapa/map.css'), 'utf8');
const script = fs.readFileSync(path.join(root, 'mapa/map.js'), 'utf8');
assert(html.includes('map.js') && html.includes('vendor/leaflet.js'), 'Dependências da página do mapa ausentes');
assert(html.includes('vendor/leaflet.markercluster.js'), 'Agrupamento dos batalhões ausente');
assert(html.includes('toggleRegions') && html.includes('Cores dos CRPMs'), 'Controles e legenda dos CRPMs ausentes');
assert(html.includes('name="territorialLayer"') && html.includes('name="thematicLayer"') && html.includes('toggleNoThematic'), 'Seleção exclusiva de divisão e indicador ausente');
assert(html.includes('activeLayerCard') && html.includes('clearMapSelection') && html.includes('resetMapView') && html.includes('focusActiveLayer'), 'Resumo e ações de leitura do mapa ausentes');
assert(html.includes('referenceLegendDetails') && script.includes('referenceMinimumZoom'), 'Legendas recolhíveis ou visibilidade progressiva por zoom ausentes');
assert(html.includes('<select id="mapSearchInput"') && script.includes("input.addEventListener('change', search)"), 'Filtro de seleção direta ausente');
assert(html.includes('class="map-controls"') && css.includes('.map-controls .map-search') && css.includes('.map-controls .map-legend'), 'Controles e legendas nao estao agrupados em uma unica lateral');
assert(css.includes('--map-panel-width: 272px;') && css.includes('.map-heading { top: 16px; left: 12px; width: var(--map-panel-width);') && css.includes('width: var(--map-panel-width);'), 'Titulo, filtro, camadas e legendas devem ter a mesma largura');
assert(css.includes('.map-controls { top: 82px; right: auto; left: 10px;') && css.includes('width: min(var(--map-panel-width), calc(100vw - 20px));'), 'Os paineis devem permanecer discretos e junto a lateral no celular');
assert(css.includes('.leaflet-top.leaflet-left { right: 0; left: auto; }'), 'O zoom deve evitar sobreposicao com os paineis laterais');
assert(script.includes('is-filter-selected') && css.includes('@keyframes filter-marker-pulse'), 'Destaque visual do filtro ausente');
assert(!css.includes('path.is-filter-muted { opacity:') && !css.includes('path.is-filter-muted { fill-opacity:'), 'O filtro nao deve apagar as cores das areas nao selecionadas');
assert(script.includes('marker.setOpacity(1);') && !script.includes('marker.setOpacity(marker === result.target ? 1 : .14)'), 'O filtro nao deve apagar as cores dos batalhoes');
assert(!html.includes('class="map-back"'), 'Botão de retorno ainda presente no mapa');
assert(script.includes("fetch('data/crpm-regioes.geojson')"), 'Camada geográfica dos CRPMs ausente');
assert(script.includes("fetch('data/ais-regioes.geojson')") && script.includes('toggleAis'), 'Camada geográfica das AIS ausente');
assert(html.includes('toggleCancellations') && script.includes("fetch('data/cancelamentos-2026.json')") && script.includes('addCancellations'), 'Camada de ocorrências canceladas ausente');
assert(html.includes('toggleTotalOccurrences') && html.includes('totalOccurrencesLegend') && script.includes("fetch('data/ocorrencias-atendidas-2026.json')") && script.includes('addTotalOccurrences'), 'Camada de total de ocorrências atendidas ausente');
assert(html.includes('toggleAverageTimes') && script.includes("fetch('data/tempos-medios-2026.json')") && script.includes('addAverageTimes'), 'Camada de tempos médios ausente');
assert(html.includes('toggleCommunities') && script.includes("fetch('data/favelas-comunidades-urbanas-ceara-2022.geojson')") && script.includes('addCommunities'), 'Camada de Favelas e Comunidades Urbanas ausente');
assert(script.includes('communityCancellationTotal') && script.includes('communityTooltip'), 'Relação das comunidades com os dados existentes ausente');
assert(script.includes('averageTimeDetails') && script.includes('formatMinutes'), 'Detalhes dos tempos médios não foram preservados nos tooltips territoriais');
assert(script.includes('aisIdentification(properties)') && script.includes("properties.municipio === 'Caucaia'") && script.includes("properties.municipio === 'Fortaleza'"), 'Identificação AIS territorial incompleta');
assert(script.includes("`AIS ${String(properties.numero).padStart(2, '0')}`"), 'Identificação AIS ausente nos batalhões');
assert(script.includes("createPane('informationPane')") && script.includes('addInformationLayer(municipalities, neighborhoods)') && script.includes('fillOpacity: .001'), 'Camada estável de informações territoriais ausente');
assert(script.includes("getPane('aisBordersPane').style.pointerEvents = 'none'") && script.includes('activeMetricDetails') && script.includes('aisMetricDetails'), 'Camadas sobrepostas não preservam os dados territoriais');
assert(script.includes('activeThematicLayer') && script.includes('synchronizeReferenceStyles()'), 'Isolamento visual das camadas temáticas ausente');
assert(script.includes('População estimada (IBGE, 2026)') && script.includes('IDHM (2010)'), 'Indicadores municipais socioeconômicos ausentes');
assert(script.includes('População (Censo, 2010)') && script.includes('IDH-B (2010)'), 'Indicadores por bairro ausentes');
assert(dashboardHtml.includes('id="icon-map"'), 'Ícone do mapa ausente no painel');
assert(dashboardHtml.includes('class="situational-map-button"') && dashboardHtml.includes('href="mapa/"'), 'Atalho do painel para o mapa ausente');
assert(dashboardHtml.includes('target="_blank"') && dashboardHtml.includes('ANÁLISE SITUACIONAL'), 'Atalho do mapa deve abrir o ambiente em nova aba');
assert(script.includes("weight: 1.8") && script.includes("lineJoin: 'round'"), 'Acabamento dos contornos dos CRPMs divergente');
const officialCrpmColors = {
  '1º CRPM': '#42a5f5', '2º CRPM': '#ff7043', '3º CRPM': '#7e57c2', '4º CRPM': '#ef5350',
  '5º CRPM': '#26a69a', '6º CRPM': '#ec407a', '7º CRPM': '#66bb6a', '8º CRPM': '#ffca28'
};
for (const [crpm, color] of Object.entries(officialCrpmColors)) {
  assert(script.includes(`'${crpm}': '${color}'`), `Cor oficial divergente: ${crpm}`);
  assert(html.includes(`--legend-color:${color}`), `Cor da legenda divergente: ${crpm}`);
}
assert(css.includes('*, *::before, *::after {') && css.includes('font-family: "Montserrat", "Segoe UI", Arial, sans-serif !important;'), 'Montserrat não aplicada globalmente ao mapa');

console.log('Validated Ceará map: 8 CRPMs, 184 municipalities, 121 Fortaleza neighborhoods and 34 BPMs.');
