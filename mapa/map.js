const CRPM_COLORS = {
  '1º CRPM': '#42a5f5',
  '2º CRPM': '#ff7043',
  '3º CRPM': '#7e57c2',
  '4º CRPM': '#ef5350',
  '5º CRPM': '#26a69a',
  '6º CRPM': '#ec407a',
  '7º CRPM': '#66bb6a',
  '8º CRPM': '#ffca28'
};

const NEED_COLORS = {
  zero: '#8fba9f',
  low: '#4c9a70',
  medium: '#23734f',
  high: '#0b4932'
};

const map = L.map('map', {
  zoomControl: false,
  attributionControl: false,
  preferCanvas: true,
  minZoom: 6,
  maxZoom: 16,
  zoomSnap: .25
});

L.control.zoom({ position: 'topleft', zoomInTitle: 'Aproximar', zoomOutTitle: 'Afastar' }).addTo(map);
map.createPane('crpmBordersPane');
map.getPane('crpmBordersPane').style.zIndex = 425;
map.getPane('crpmBordersPane').style.pointerEvents = 'none';
map.createPane('crpmLabelsPane');
map.getPane('crpmLabelsPane').style.zIndex = 440;
map.getPane('crpmLabelsPane').style.pointerEvents = 'none';
map.createPane('aisBordersPane');
map.getPane('aisBordersPane').style.zIndex = 435;
map.getPane('aisBordersPane').style.pointerEvents = 'none';
map.createPane('cancellationsPane');
map.getPane('cancellationsPane').style.zIndex = 410;
map.createPane('totalOccurrencesPane');
map.getPane('totalOccurrencesPane').style.zIndex = 412;
map.getPane('totalOccurrencesPane').style.pointerEvents = 'none';
map.createPane('averageTimesPane');
map.getPane('averageTimesPane').style.zIndex = 415;
map.getPane('averageTimesPane').style.pointerEvents = 'none';
map.createPane('informationPane');
map.getPane('informationPane').style.zIndex = 445;
map.createPane('communitiesPane');
map.getPane('communitiesPane').style.zIndex = 450;

const state = {
  regions: null,
  regionLabels: null,
  aisRegions: null,
  cancellations: null,
  cancellationData: null,
  totalOccurrences: null,
  totalOccurrenceData: null,
  averageTimes: null,
  averageTimeData: null,
  activeThematicLayer: null,
  activeTerritorialLayer: 'toggleRegions',
  focusMode: false,
  referenceSnapshot: null,
  layerUpdateCallbacks: new Map(),
  initialBounds: null,
  clearSearch: null,
  communities: null,
  informationLayer: null,
  municipalities: null,
  neighborhoods: null,
  battalions: null,
  municipalityFeatures: new Map(),
  neighborhoodFeatures: new Map(),
  battalionMarkers: new Map(),
  searchItems: [],
  filterElements: new Set(),
  filterMarkers: new Set()
};

function normalize(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLocaleLowerCase('pt-BR')
    .replace(/[^a-z0-9]/g, '');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}

function formatNumber(value) {
  return Number(value || 0).toLocaleString('pt-BR');
}

function formatPopulation(value) {
  return Number.isFinite(Number(value)) ? formatNumber(value) : 'Não disponível';
}

function formatIndex(value) {
  return Number.isFinite(Number(value))
    ? Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 3, maximumFractionDigits: 3 })
    : 'Não disponível';
}

function formatMinutes(value) {
  return Number.isFinite(Number(value))
    ? `${Number(value).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} min`
    : 'Não disponível';
}

function aisReferences(properties) {
  if (properties.municipio === 'Fortaleza') return ['AIS 05', 'AIS 06', 'AIS 08', 'AIS 16', 'AIS 17', 'AIS 18', 'AIS 19', 'AIS 20', 'AIS 21', 'AIS 22'];
  if (properties.municipio === 'Caucaia') return ['AIS 12', 'AIS 26'];
  return properties.ais ? [String(properties.ais).replace(/AIS\s*(\d{1,2})/i, (_, number) => `AIS ${String(number).padStart(2, '0')}`)] : [];
}

function aisIdentification(properties) {
  const references = aisReferences(properties);
  return references.length ? `<span class="ais-identification">${references.map(escapeHtml).join(' · ')}</span>` : '';
}

function averageTimeDetails(properties) {
  const references = aisReferences(properties);
  if (references.length > 1) {
    const summaries = references.map((reference) => {
      const metrics = state.averageTimeData?.por_ais?.[normalize(reference)];
      return metrics ? `${reference}: ${formatMinutes(metrics.resposta_min)}` : null;
    }).filter(Boolean);
    if (!summaries.length) return '';
    return `<span class="average-time-primary">Resposta estimada por AIS</span>
      <span class="average-time-secondary">${summaries.map(escapeHtml).join(' · ')}</span>`;
  }
  const metrics = state.averageTimeData?.por_ais?.[normalize(references[0])];
  if (!metrics) return '';
  const stateAverage = state.averageTimeData.tempo_estadual.resposta_min;
  const difference = metrics.resposta_min - stateAverage;
  const comparison = Math.abs(difference) <= .15 ? 'próximo da média estadual'
    : difference < 0 ? 'abaixo da média estadual' : 'acima da média estadual';
  return `<span class="average-time-primary">Resposta estimada da AIS: <b>${formatMinutes(metrics.resposta_min)}</b></span>
    <span class="average-time-comparison">${comparison} de ${formatMinutes(stateAverage)}</span>
    <span class="average-time-secondary">Despacho ${formatMinutes(metrics.despacho_min)} · deslocamento ${formatMinutes(metrics.deslocamento_min)} · resolução ${formatMinutes(metrics.resolucao_min)}</span>
    <span class="average-time-source">Base ponderada: ${formatNumber(metrics.ocorrencias)} ocorrências · valores agregados e arredondados</span>`;
}

function totalOccurrenceValue(reference) {
  return Number(state.totalOccurrenceData?.por_ais?.[normalize(reference)] || 0);
}

function totalOccurrenceDetails(properties) {
  const references = aisReferences(properties);
  if (!references.length || !state.totalOccurrenceData) return '';
  if (references.length > 1) {
    const values = references.map((reference) => ({ reference, total: totalOccurrenceValue(reference) }));
    const total = values.reduce((sum, item) => sum + item.total, 0);
    const breakdown = values.length <= 3
      ? values.map((item) => `${item.reference}: ${formatNumber(item.total)}`).join(' · ')
      : `${values.length} AIS agregadas; selecione uma AIS no filtro para ver o valor individual`;
    return `<span class="total-occurrence-primary">Ocorrências atendidas nas AIS: <b>${formatNumber(total)}</b></span>
      <span class="total-occurrence-secondary">${escapeHtml(breakdown)} · jan–set/2026</span>`;
  }
  const total = totalOccurrenceValue(references[0]);
  return `<span class="total-occurrence-primary">Ocorrências atendidas na ${escapeHtml(references[0])}: <b>${formatNumber(total)}</b></span>
    <span class="total-occurrence-secondary">jan–set/2026 · total agregado da AIS</span>`;
}

function activeMetricDetails(properties) {
  if (state.activeThematicLayer === 'toggleTotalOccurrences') return totalOccurrenceDetails(properties);
  if (state.activeThematicLayer === 'toggleCancellations') return cancellationDetails(properties);
  if (state.activeThematicLayer === 'toggleAverageTimes') return averageTimeDetails(properties);
  return '';
}

function aisMetricDetails(reference) {
  const key = normalize(reference);
  if (state.activeThematicLayer === 'toggleTotalOccurrences') {
    return `<span>Ocorrências atendidas: <b>${formatNumber(totalOccurrenceValue(reference))}</b> · jan–set/2026</span>`;
  }
  if (state.activeThematicLayer === 'toggleCancellations') {
    const total = Number(state.cancellationData?.por_ais?.[key] || 0);
    return `<span>Cancelamentos registrados: <b>${formatNumber(total)}</b> · jan–set/2026</span>`;
  }
  if (state.activeThematicLayer === 'toggleAverageTimes') {
    const metrics = state.averageTimeData?.por_ais?.[key];
    return metrics ? `<span>Resposta estimada: <b>${formatMinutes(metrics.resposta_min)}</b> · ${formatNumber(metrics.ocorrencias)} registros ponderados</span>` : '';
  }
  return '<span>Selecione um indicador para consultar o valor analítico.</span>';
}

function signed(value) {
  const number = Number(value || 0);
  return `${number > 0 ? '+' : ''}${formatNumber(number)}`;
}

function needLevel(value) {
  const number = Number(value || 0);
  if (number === 0) return 'zero';
  if (number < 40) return 'low';
  if (number < 80) return 'medium';
  return 'high';
}

function aisRegionStyle(feature) {
  const number = Number(String(feature.properties.ais).match(/\d+/)?.[0] || 0);
  const color = `hsl(${Math.round((number * 137.508) % 360)} 68% 43%)`;
  return {
    color,
    weight: state.activeThematicLayer ? 1.35 : 1.6,
    opacity: .96,
    fill: true,
    fillColor: color,
    fillOpacity: state.activeThematicLayer ? 0 : .62,
    lineCap: 'round',
    lineJoin: 'round'
  };
}

function municipalityStyle(feature) {
  return {
    color: '#ffffff',
    weight: .85,
    opacity: .96,
    fillColor: CRPM_COLORS[feature.properties.crpm] || '#d8e7de',
    fillOpacity: state.activeThematicLayer ? 0 : .72
  };
}

function neighborhoodStyle(feature) {
  return {
    color: '#ffffff',
    weight: .8,
    opacity: .8,
    fillColor: CRPM_COLORS[feature.properties.crpm] || '#cce4d6',
    fillOpacity: state.activeThematicLayer ? 0 : .72
  };
}

function synchronizeReferenceStyles() {
  state.municipalities?.setStyle(municipalityStyle);
  state.neighborhoods?.setStyle(neighborhoodStyle);
  state.aisRegions?.setStyle(aisRegionStyle);
  state.communities?.setStyle(communityStyle);
}

function municipalityTooltip(properties) {
  let territorialReference = `${properties.bpm} · ${properties.crpm}`;
  if (properties.municipio === 'Fortaleza') territorialReference = '10 BPMs territoriais · 1º e 5º CRPM';
  if (properties.municipio === 'Caucaia') territorialReference = '12º BPM e 26º BPM · 2º CRPM';
  return `<strong>${escapeHtml(properties.municipio)}</strong>
    ${aisIdentification(properties)}
    <span>${escapeHtml(territorialReference)} · ${formatNumber(properties.area_km2)} km²</span>
    ${activeMetricDetails(properties)}
    <span>População estimada (IBGE, 2026): <b>${formatPopulation(properties.populacao_estimada_2026)}</b></span>
    <span>IDHM (2010): <b>${formatIndex(properties.idhm_2010)}</b></span>
    <span class="tooltip-context-note">Informações contextuais do território</span>`;
}

function neighborhoodTooltip(properties) {
  return `<strong>${escapeHtml(properties.bairro)}</strong>
    ${aisIdentification(properties)}
    <span>${escapeHtml(properties.bpm)} · ${escapeHtml(properties.crpm)}</span>
    ${activeMetricDetails(properties)}
    <span>População (Censo, 2010): <b>${formatPopulation(properties.populacao_2010)}</b></span>
    <span>IDH-B (2010): <b>${formatIndex(properties.idhb_2010)}</b></span>
    <span class="tooltip-context-note">Informações contextuais do bairro</span>`;
}

function addCrpmRegions(data) {
  state.regionLabels = L.layerGroup();
  state.regions = L.geoJSON(data, {
    pane: 'crpmBordersPane',
    interactive: false,
    style: {
      color: '#203d32',
      weight: 1.8,
      opacity: .88,
      fill: false,
      lineCap: 'round',
      lineJoin: 'round'
    },
    onEachFeature(feature, layer) {
      const properties = feature.properties;
      state.searchItems.push({
        label: `${properties.crpm} · ${properties.quantidade_batalhoes} BPMs`,
        type: 'crpm',
        target: layer,
        properties
      });
      const [longitude, latitude] = properties.label_coordinates;
      L.marker([latitude, longitude], {
        pane: 'crpmLabelsPane',
        interactive: false,
        icon: L.divIcon({
          className: 'crpm-label-marker',
          html: `<span style="--crpm-color:${CRPM_COLORS[properties.crpm]};--crpm-text:${properties.crpm === '8º CRPM' ? '#443600' : '#fff'}">${escapeHtml(properties.crpm)}</span>`,
          iconSize: [72, 22],
          iconAnchor: [36, 11]
        })
      }).addTo(state.regionLabels);
    }
  }).addTo(map);
  state.regionLabels.addTo(map);
}

function addAisRegions(data) {
  state.aisRegions = L.geoJSON(data, {
    pane: 'aisBordersPane',
    style: aisRegionStyle,
    onEachFeature(feature, layer) {
      const properties = feature.properties;
      const scope = properties.bairros_fortaleza
        ? `${properties.bairros_fortaleza} bairros de Fortaleza`
        : `${properties.municipios} municípios`;
      state.searchItems.push({ label: `${properties.ais} · ${scope}`, type: 'ais', target: layer, properties });
      layer.bindTooltip(() => `<strong>${escapeHtml(properties.ais)}</strong><span>${escapeHtml(scope)}</span>${aisMetricDetails(properties.ais)}`, { className: 'ais-tooltip', sticky: true, direction: 'top' });
    }
  });
}

function cancellationColor(total) {
  if (!total) return '#edf2ee';
  if (total <= 4) return '#ede7f6';
  if (total <= 21) return '#b39ddb';
  if (total <= 113) return '#7e57c2';
  return '#4527a0';
}

function cancellationLevel(total) {
  if (!total) return 'sem registro localizado';
  if (total <= 4) return 'faixa territorial baixa';
  if (total <= 21) return 'faixa territorial moderada';
  if (total <= 113) return 'faixa territorial elevada';
  return 'faixa territorial muito elevada';
}

function cancellationTotal(properties) {
  if (!state.cancellationData) return 0;
  const isNeighborhood = Boolean(properties.bairro);
  const key = normalize(isNeighborhood ? properties.bairro : properties.municipio);
  return Number((isNeighborhood ? state.cancellationData.por_bairro_fortaleza[key] : state.cancellationData.por_municipio[key]) || 0);
}

function cancellationDetails(properties) {
  const total = cancellationTotal(properties);
  return `<span class="cancellation-count">Cancelamentos localizados: <b>${formatNumber(total)}</b></span>
    <span class="cancellation-level">${cancellationLevel(total)} · jan–set/2026</span>`;
}

function addCancellations(municipalities, neighborhoods, data) {
  state.cancellationData = data;
  const features = [
    ...municipalities.features.filter((feature) => feature.properties.municipio !== 'Fortaleza'),
    ...neighborhoods.features
  ];
  state.cancellations = L.geoJSON({ type: 'FeatureCollection', features }, {
    pane: 'cancellationsPane',
    interactive: false,
    style(feature) {
      const isNeighborhood = Boolean(feature.properties.bairro);
      const key = normalize(isNeighborhood ? feature.properties.bairro : feature.properties.municipio);
      const total = Number((isNeighborhood ? data.por_bairro_fortaleza[key] : data.por_municipio[key]) || 0);
      return { color: '#fff', weight: .75, opacity: .92, fillColor: cancellationColor(total), fillOpacity: total ? .92 : .12 };
    }
  });
}

function averageTimeColor(minutes) {
  if (!Number.isFinite(Number(minutes))) return '#e8edf0';
  if (minutes <= 1.57) return '#1a9850';
  if (minutes <= 1.70) return '#91cf60';
  if (minutes <= 1.98) return '#fdae61';
  return '#d73027';
}

function addAverageTimes(aisRegions, data) {
  state.averageTimeData = data;
  state.averageTimes = L.geoJSON(aisRegions, {
    pane: 'averageTimesPane',
    interactive: false,
    style(feature) {
      const metrics = data.por_ais[normalize(feature.properties.ais)];
      const color = averageTimeColor(metrics?.resposta_min);
      return {
        color: '#fff',
        weight: 1.1,
        opacity: .95,
        fill: true,
        fillColor: color,
        fillOpacity: metrics ? .9 : .12,
        lineCap: 'round',
        lineJoin: 'round'
      };
    }
  });
}

function totalOccurrenceColor(total) {
  if (!Number.isFinite(Number(total))) return '#edf2ee';
  if (total <= 4791) return '#e0f3db';
  if (total <= 14245.5) return '#a8ddb5';
  if (total <= 21303.25) return '#43a2ca';
  return '#0868ac';
}

function addTotalOccurrences(aisRegions, data) {
  state.totalOccurrenceData = data;
  state.totalOccurrences = L.geoJSON(aisRegions, {
    pane: 'totalOccurrencesPane',
    interactive: false,
    style(feature) {
      const total = data.por_ais[normalize(feature.properties.ais)];
      return {
        color: '#fff',
        weight: 1.1,
        opacity: .95,
        fill: true,
        fillColor: totalOccurrenceColor(total),
        fillOpacity: Number.isFinite(Number(total)) ? .9 : .12,
        lineCap: 'round',
        lineJoin: 'round'
      };
    }
  });
}

function communityColor(properties) {
  return properties.municipio === 'Fortaleza' ? '#f59e0b' : '#00a896';
}

function communityStyle(feature) {
  const color = communityColor(feature.properties);
  return {
    color: state.activeThematicLayer ? '#805a19' : '#5f3700',
    weight: state.activeThematicLayer ? 1.25 : 1,
    opacity: .95,
    fill: true,
    fillColor: color,
    fillOpacity: state.activeThematicLayer ? .16 : .76
  };
}

function communityCancellationTotal(properties) {
  if (!state.cancellationData) return 0;
  const neighborhoodReference = properties.municipio === 'Fortaleza' && properties.bairro_referencia;
  const key = normalize(neighborhoodReference ? properties.bairro_referencia : properties.municipio);
  return Number((neighborhoodReference
    ? state.cancellationData.por_bairro_fortaleza[key]
    : state.cancellationData.por_municipio[key]) || 0);
}

function communityActiveMetricDetails(properties) {
  if (state.activeThematicLayer === 'toggleTotalOccurrences') {
    return `<span class="community-operational">Ocorrências atendidas na ${escapeHtml(properties.ais)}: <b>${formatNumber(totalOccurrenceValue(properties.ais))}</b> · jan–set/2026</span>`;
  }
  if (state.activeThematicLayer === 'toggleCancellations') {
    return `<span class="community-operational">Cancelamentos no território de referência: <b>${formatNumber(communityCancellationTotal(properties))}</b> · jan–set/2026</span>`;
  }
  if (state.activeThematicLayer === 'toggleAverageTimes') {
    const metrics = state.averageTimeData?.por_ais?.[normalize(properties.ais)];
    return `<span class="community-operational">Resposta estimada da ${escapeHtml(properties.ais)}: <b>${metrics ? formatMinutes(metrics.resposta_min) : 'Não disponível'}</b></span>`;
  }
  return '';
}

function communityTooltip(properties) {
  const territory = properties.bairro_referencia
    ? `${properties.bairro_referencia} · ${properties.municipio}`
    : properties.municipio;
  const populationYear = properties.referencia_socioeconomica === 'bairro' ? 'Censo 2010' : 'IBGE 2026';
  const indexName = properties.referencia_socioeconomica === 'bairro' ? 'IDH-B 2010' : 'IDHM 2010';
  return `<strong>${escapeHtml(properties.comunidade)}</strong>
    <span class="community-classification">Favela e Comunidade Urbana · Censo 2022</span>
    <span>${escapeHtml(territory)}</span>
    <span>${escapeHtml(properties.ais)} · ${escapeHtml(properties.bpm)} · ${escapeHtml(properties.crpm)}</span>
    ${communityActiveMetricDetails(properties)}
    <span>População do território de referência (${populationYear}): <b>${formatPopulation(properties.populacao_referencia)}</b></span>
    <span>${indexName} do território de referência: <b>${formatIndex(properties.idh_referencia)}</b></span>
    <span class="community-method">Relação territorial agregada; não representa ocorrências individualizadas dentro da comunidade.</span>`;
}

function addCommunities(data) {
  state.communities = L.geoJSON(data, {
    pane: 'communitiesPane',
    style: communityStyle,
    onEachFeature(feature, layer) {
      const properties = feature.properties;
      const reference = properties.bairro_referencia
        ? `${properties.bairro_referencia} · ${properties.municipio}`
        : properties.municipio;
      state.searchItems.push({
        label: `${properties.comunidade} · ${reference}`,
        type: 'comunidade',
        target: layer,
        properties
      });
      layer.bindTooltip(communityTooltip(properties), {
        className: 'community-tooltip',
        sticky: true,
        direction: 'top',
        opacity: 1
      });
      layer.on('click', () => {
        map.fitBounds(layer.getBounds(), { padding: [35, 35], maxZoom: 15 });
        layer.openTooltip();
      });
    }
  });
}

function addInformationLayer(municipalities, neighborhoods) {
  const features = [
    ...municipalities.features.filter((feature) => feature.properties.municipio !== 'Fortaleza'),
    ...neighborhoods.features
  ];
  state.informationLayer = L.geoJSON({ type: 'FeatureCollection', features }, {
    pane: 'informationPane',
    style: { stroke: false, fill: true, fillColor: '#000', fillOpacity: .001 },
    onEachFeature(feature, layer) {
      const properties = feature.properties;
      const isNeighborhood = Boolean(properties.bairro);
      layer.bindTooltip(() => isNeighborhood ? neighborhoodTooltip(properties) : municipalityTooltip(properties), {
        className: 'territorial-information-tooltip',
        sticky: true,
        direction: 'top',
        opacity: 1
      });
      layer.on('click', () => {
        map.fitBounds(layer.getBounds(), { padding: [30, 30], maxZoom: isNeighborhood ? 14 : 11 });
        layer.openTooltip();
      });
    }
  }).addTo(map);
}

function battalionTooltip(properties) {
  const locations = properties.localidades_referencia.join(' · ');
  const ais = `AIS ${String(properties.numero).padStart(2, '0')}`;
  const coverage = properties.quantidade_municipios === 1
    ? properties.municipios_cobertos[0]
    : `${properties.quantidade_municipios} municípios na base territorial`;
  return `
    <div class="tooltip-head">
      <span>${escapeHtml(properties.crpm)} · ${escapeHtml(ais)} · ANÁLISE SITUACIONAL · 10/12/2026</span>
      <strong>${escapeHtml(properties.batalhao)}</strong>
      <small>${escapeHtml(locations)} · ${escapeHtml(coverage)}</small>
    </div>
    <div class="tooltip-summary">
      <div><span>Efetivo ativo</span><strong>${formatNumber(properties.efetivo)}</strong></div>
      <div><span>Companhias</span><strong>${formatNumber(properties.companhias)}</strong></div>
      <div><span>Saldo do período</span><strong>${signed(properties.movimentacoes)}</strong></div>
    </div>
    <div class="tooltip-grid">
      <div><span>Exonerações</span><strong>${formatNumber(properties.exoneracoes)}</strong></div>
      <div><span>Demissões</span><strong>${formatNumber(properties.demissoes)}</strong></div>
      <div><span>Requeridas</span><strong>${formatNumber(properties.requeridas)}</strong></div>
      <div><span>Necessidade pesquisada</span><strong>${formatNumber(properties.necessidade_pesquisada)}</strong></div>
      <div><span>Perdas a recompor</span><strong>${formatNumber(properties.perdas)}</strong></div>
      <div><span>Reestruturação</span><strong>${properties.reestruturacao ? formatNumber(properties.reestruturacao) : '—'}</strong></div>
      <div><span>Requeridas 2025</span><strong>${formatNumber(properties.requeridas_2025)}</strong></div>
      <div><span>Requeridas 2026</span><strong>${formatNumber(properties.requeridas_2026)}</strong></div>
      <div><span>Acréscimo por pedidos</span><strong>${formatNumber(properties.acrescimo_pedidos)}</strong></div>
      <div><span>Entradas</span><strong>${formatNumber(properties.entradas)}</strong></div>
      <div><span>Saídas</span><strong>${formatNumber(properties.saidas)}</strong></div>
    </div>
    <div class="tooltip-need"><span>Necessidade projetada</span><strong>${formatNumber(properties.necessidade)} policiais</strong></div>
    <div class="tooltip-foot">Posição do marcador: ${escapeHtml(properties.ancora)} (${escapeHtml(properties.tipo_ancora)}). Promoção requerida representa impacto de recomposição, não baixa institucional confirmada.</div>`;
}

function createBattalionIcon(properties) {
  const level = needLevel(properties.necessidade);
  return L.divIcon({
    className: '',
    html: `<div class="battalion-marker" style="--marker-color:${NEED_COLORS[level]}"><span>${properties.numero}º</span></div>`,
    iconSize: [34, 34],
    iconAnchor: [17, 28],
    tooltipAnchor: [0, -25]
  });
}

function addMunicipalities(data) {
  state.municipalities = L.geoJSON(data, {
    style: municipalityStyle,
    onEachFeature(feature, layer) {
      state.municipalityFeatures.set(normalize(feature.properties.municipio), layer);
      state.searchItems.push({ label: feature.properties.municipio, type: 'municipio', target: layer });
      layer.bindTooltip(() => municipalityTooltip(feature.properties), { className: 'municipality-tooltip', sticky: true, direction: 'top' });
      layer.on({
        mouseover() { layer.setStyle({ color: '#0e5a3c', weight: 2, fillOpacity: state.activeThematicLayer ? 0 : 1 }); layer.bringToFront(); },
        mouseout() { state.municipalities.resetStyle(layer); },
        click() { map.fitBounds(layer.getBounds(), { padding: [30, 30], maxZoom: 11 }); }
      });
    }
  }).addTo(map);
  const bounds = state.municipalities.getBounds();
  map.fitBounds(bounds, { padding: [18, 18] });
  map.setMaxBounds(bounds.pad(.18));
}

function addNeighborhoods(data) {
  state.neighborhoods = L.geoJSON(data, {
    style: neighborhoodStyle,
    onEachFeature(feature, layer) {
      state.neighborhoodFeatures.set(normalize(feature.properties.bairro), layer);
      state.searchItems.push({ label: `${feature.properties.bairro} · Fortaleza`, type: 'bairro', target: layer });
      layer.bindTooltip(() => neighborhoodTooltip(feature.properties), { className: 'neighborhood-tooltip', sticky: true, direction: 'top' });
      layer.on({
        mouseover() { layer.setStyle({ color: '#0b4932', weight: 2, fillOpacity: state.activeThematicLayer ? 0 : .28 }); layer.bringToFront(); },
        mouseout() { state.neighborhoods.resetStyle(layer); },
        click() { map.fitBounds(layer.getBounds(), { padding: [35, 35], maxZoom: 14 }); }
      });
    }
  }).addTo(map);
}

function addBattalions(data) {
  state.battalions = L.markerClusterGroup({
    maxClusterRadius: 34,
    showCoverageOnHover: false,
    spiderfyOnMaxZoom: true,
    spiderfyDistanceMultiplier: 1.25,
    zoomToBoundsOnClick: true,
    chunkedLoading: true,
    iconCreateFunction(cluster) {
      const count = cluster.getChildCount();
      const size = count >= 10 ? 44 : 38;
      return L.divIcon({
        className: 'battalion-cluster',
        html: `<span>${count}</span>`,
        iconSize: [size, size]
      });
    }
  }).addTo(map);
  data.features.forEach((feature) => {
    const properties = feature.properties;
    const [longitude, latitude] = feature.geometry.coordinates;
    const marker = L.marker([latitude, longitude], {
      icon: createBattalionIcon(properties),
      riseOnHover: true,
      keyboard: true,
      title: properties.batalhao,
      alt: `${properties.batalhao} — ${properties.localidades_referencia.join(' e ')}`
    });
    marker.bindTooltip(battalionTooltip(properties), {
      className: 'battalion-tooltip',
      direction: 'top',
      opacity: 1,
      interactive: true
    });
    marker.filterProperties = properties;
    marker.on('click', () => {
      map.flyTo([latitude, longitude], Math.max(map.getZoom(), properties.sede === 'Fortaleza' ? 12 : 10), { duration: .55 });
      marker.openTooltip();
    });
    marker.addTo(state.battalions);
    state.battalionMarkers.set(normalize(properties.batalhao), marker);
    state.searchItems.push({ label: `${properties.batalhao} · ${properties.localidades_referencia.join(' · ')}`, type: 'batalhao', target: marker, properties });
  });
}

function configureLayerControls() {
  const thematicLayers = {
    toggleTotalOccurrences: 'totalOccurrences',
    toggleCancellations: 'cancellations',
    toggleAverageTimes: 'averageTimes'
  };
  const territorialLayers = {
    toggleRegions: 'regions',
    toggleAis: 'aisRegions'
  };
  const referenceMinimumZoom = { municipalities: 8, neighborhoods: 10.5, communities: 10.5 };
  const referenceIds = ['toggleBattalions', 'toggleMunicipalities', 'toggleNeighborhoods', 'toggleCommunities'];
  const restoreReferences = () => {
    state.focusMode = false;
    referenceIds.forEach((id) => {
      const control = document.querySelector(`#${id}`);
      control.checked = Boolean(state.referenceSnapshot?.[id]);
      state.layerUpdateCallbacks.get(id)?.();
    });
    state.referenceSnapshot = null;
    const button = document.querySelector('#focusActiveLayer');
    button.classList.remove('is-active');
    button.textContent = 'Somente camada ativa';
  };
  const controls = [
    ['toggleRegions', 'regions'],
    ['toggleAis', 'aisRegions'],
    ['toggleTotalOccurrences', 'totalOccurrences'],
    ['toggleCancellations', 'cancellations'],
    ['toggleAverageTimes', 'averageTimes'],
    ['toggleCommunities', 'communities'],
    ['toggleMunicipalities', 'municipalities'],
    ['toggleNeighborhoods', 'neighborhoods'],
    ['toggleBattalions', 'battalions']
  ];
  const updateThematicInformation = (activeId) => {
    const cancellationActive = activeId === 'toggleCancellations';
    const totalOccurrencesActive = activeId === 'toggleTotalOccurrences';
    const averageTimeActive = activeId === 'toggleAverageTimes';
    document.querySelector('#cancellationLegend').hidden = !cancellationActive;
    document.querySelector('#totalOccurrencesLegend').hidden = !totalOccurrencesActive;
    document.querySelector('#averageTimeLegend').hidden = !averageTimeActive;
    document.querySelector('#noIndicatorLegend').hidden = Boolean(activeId);
    const referenceDetails = document.querySelector('#referenceLegendDetails');
    if (activeId && referenceDetails) referenceDetails.open = false;
  };
  const updateReferenceInformation = () => {
    document.querySelector('#communitiesLegend').hidden = !document.querySelector('#toggleCommunities').checked;
    document.querySelector('#crpmLegend').hidden = state.activeTerritorialLayer !== 'toggleRegions';
  };
  const updateActiveLayerCard = () => {
    const title = document.querySelector('#activeLayerTitle');
    const description = document.querySelector('#activeLayerDescription');
    const division = state.activeTerritorialLayer === 'toggleAis' ? 'AIS' : 'CRPM';
    const metadata = {
      toggleTotalOccurrences: ['Ocorrências atendidas', 'Volume absoluto por AIS · jan–set/2026 · total estadual: 497.094.'],
      toggleCancellations: ['Ocorrências canceladas', 'Quantidade localizada por município e bairro · jan–set/2026.'],
      toggleAverageTimes: ['Tempo estimado de resposta', 'Minutos por AIS · base agregada e ponderada · jan–set/2026.']
    }[state.activeThematicLayer];
    title.textContent = metadata?.[0] || 'Nenhum indicador temático';
    description.textContent = metadata?.[1] || `Divisão por ${division} · selecione um indicador para colorir o mapa.`;
    const focusButton = document.querySelector('#focusActiveLayer');
    if (!state.activeThematicLayer && state.focusMode) restoreReferences();
    focusButton.disabled = !state.activeThematicLayer;
  };
  const layerShouldBeVisible = (control, key) => {
    if (!control.checked) return false;
    const minimumZoom = referenceMinimumZoom[key];
    return minimumZoom === undefined || map.getZoom() >= minimumZoom;
  };
  const updateZoomHint = (id, key) => {
    const control = document.querySelector(`#${id}`);
    const label = control?.closest?.('label');
    if (!label || referenceMinimumZoom[key] === undefined) return;
    label.classList.toggle('is-zoom-hidden', control.checked && map.getZoom() < referenceMinimumZoom[key]);
  };
  controls.forEach(([id, key]) => {
    const control = document.querySelector(`#${id}`);
    const updateLayer = () => {
      const layer = state[key];
      if (!layer) return;
      if (control.checked && thematicLayers[id]) {
        Object.entries(thematicLayers).forEach(([otherId, otherKey]) => {
          if (otherId === id) return;
          const otherControl = document.querySelector(`#${otherId}`);
          if (otherControl) otherControl.checked = false;
          if (state[otherKey]) map.removeLayer(state[otherKey]);
        });
        document.querySelector('#toggleNoThematic').checked = false;
        state.activeThematicLayer = id;
        updateThematicInformation(id);
      } else if (!control.checked && thematicLayers[id]) {
        if (state.activeThematicLayer === id) state.activeThematicLayer = null;
        updateThematicInformation(state.activeThematicLayer);
      }
      if (control.checked && territorialLayers[id]) {
        Object.entries(territorialLayers).forEach(([otherId, otherKey]) => {
          if (otherId === id) return;
          const otherControl = document.querySelector(`#${otherId}`);
          if (otherControl) otherControl.checked = false;
          if (state[otherKey]) map.removeLayer(state[otherKey]);
          if (otherKey === 'regions' && state.regionLabels) map.removeLayer(state.regionLabels);
        });
        state.activeTerritorialLayer = id;
      }
      if (layerShouldBeVisible(control, key)) {
        layer.addTo(map);
        if (key === 'regions' && state.regionLabels) state.regionLabels.addTo(map);
      } else {
        map.removeLayer(layer);
        if (key === 'regions' && state.regionLabels) map.removeLayer(state.regionLabels);
      }
      synchronizeReferenceStyles();
      updateZoomHint(id, key);
      updateReferenceInformation();
      updateActiveLayerCard();
      if (state.battalions && map.hasLayer(state.battalions)) state.battalions.bringToFront?.();
    };
    state.layerUpdateCallbacks.set(id, updateLayer);
    control.addEventListener('change', updateLayer);
    updateLayer();
  });

  const noThematic = document.querySelector('#toggleNoThematic');
  noThematic.addEventListener('change', () => {
    if (!noThematic.checked) return;
    Object.entries(thematicLayers).forEach(([id, key]) => {
      document.querySelector(`#${id}`).checked = false;
      if (state[key]) map.removeLayer(state[key]);
    });
    state.activeThematicLayer = null;
    updateThematicInformation(null);
    synchronizeReferenceStyles();
    updateActiveLayerCard();
  });

  map.on('zoomend', () => {
    ['toggleMunicipalities', 'toggleNeighborhoods', 'toggleCommunities'].forEach((id) => state.layerUpdateCallbacks.get(id)?.());
  });

  document.querySelector('#clearMapSelection').addEventListener('click', () => state.clearSearch?.());
  document.querySelector('#resetMapView').addEventListener('click', () => {
    state.clearSearch?.();
    if (state.initialBounds) map.fitBounds(state.initialBounds, { padding: [18, 18] });
  });
  document.querySelector('#focusActiveLayer').addEventListener('click', (event) => {
    if (!state.activeThematicLayer) return;
    state.focusMode = !state.focusMode;
    if (state.focusMode) {
      state.referenceSnapshot = Object.fromEntries(referenceIds.map((id) => [id, document.querySelector(`#${id}`).checked]));
      referenceIds.forEach((id) => {
        const control = document.querySelector(`#${id}`);
        control.checked = false;
        state.layerUpdateCallbacks.get(id)?.();
      });
    } else {
      restoreReferences();
    }
    event.currentTarget.classList.toggle('is-active', state.focusMode);
    event.currentTarget.textContent = state.focusMode ? 'Restaurar referências' : 'Somente camada ativa';
  });
  updateThematicInformation(null);
  updateReferenceInformation();
  updateActiveLayerCard();
}

function configureSearch() {
  const form = document.querySelector('#mapSearch');
  const input = document.querySelector('#mapSearchInput');
  const feedback = document.querySelector('#mapSearchFeedback');
  const typeLabels = { crpm: 'CRPMs', ais: 'AIS', batalhao: 'Batalhões', municipio: 'Municípios', bairro: 'Bairros de Fortaleza', comunidade: 'Favelas e Comunidades Urbanas' };
  const typeOrder = ['crpm', 'ais', 'batalhao', 'municipio', 'bairro', 'comunidade'];
  state.searchItems.forEach((item, index) => { item.filterKey = `${item.type}:${index}`; });
  input.innerHTML = '<option value="">Selecione um CRPM, batalhão, município ou bairro</option>'
    + typeOrder.map((type) => {
      const options = state.searchItems
        .filter((item) => item.type === type)
        .sort((a, b) => a.label.localeCompare(b.label, 'pt-BR', { numeric: true }))
        .map((item) => `<option value="${item.filterKey}">${escapeHtml(item.label)}</option>`)
        .join('');
      return `<optgroup label="${typeLabels[type]}">${options}</optgroup>`;
    }).join('');
  let selectedLayer = null;
  let selectedGroup = null;
  let activeResult = null;
  const addFilterClass = (layer, className) => {
    const element = layer?.getElement?.();
    if (!element) return;
    element.classList.add(className);
    state.filterElements.add(element);
  };
  const clearFilterVisuals = () => {
    state.filterElements.forEach((element) => element.classList.remove('is-filter-selected', 'is-filter-related', 'is-filter-muted'));
    state.filterElements.clear();
    state.filterMarkers.forEach((marker) => marker.setOpacity?.(1));
    state.filterMarkers.clear();
  };
  const emphasizeResult = (result) => {
    if (result.type === 'crpm') {
      const selectedCrpm = result.properties.crpm;
      state.municipalities.eachLayer((layer) => addFilterClass(layer,
        layer.feature.properties.crpm === selectedCrpm ? 'is-filter-related' : 'is-filter-muted'));
      state.neighborhoods.eachLayer((layer) => addFilterClass(layer,
        layer.feature.properties.crpm === selectedCrpm ? 'is-filter-related' : 'is-filter-muted'));
      state.battalions.eachLayer((marker) => {
        marker.setOpacity(1);
        state.filterMarkers.add(marker);
      });
    } else if (result.type === 'ais') {
      const selectedAis = normalize(result.properties.ais);
      state.municipalities.eachLayer((layer) => addFilterClass(layer,
        normalize(layer.feature.properties.ais) === selectedAis ? 'is-filter-related' : 'is-filter-muted'));
      state.neighborhoods.eachLayer((layer) => addFilterClass(layer,
        normalize(layer.feature.properties.ais) === selectedAis ? 'is-filter-related' : 'is-filter-muted'));
    } else if (result.type === 'municipio') {
      state.municipalities.eachLayer((layer) => addFilterClass(layer, layer === result.target ? 'is-filter-selected' : 'is-filter-muted'));
    } else if (result.type === 'bairro') {
      state.neighborhoods.eachLayer((layer) => addFilterClass(layer, layer === result.target ? 'is-filter-selected' : 'is-filter-muted'));
    } else if (result.type === 'comunidade') {
      state.communities.eachLayer((layer) => addFilterClass(layer, layer === result.target ? 'is-filter-selected' : 'is-filter-muted'));
    } else if (result.type === 'batalhao') {
      const coveredMunicipalities = new Set((result.properties.municipios_cobertos || []).map(normalize));
      state.municipalities.eachLayer((layer) => addFilterClass(layer,
        coveredMunicipalities.has(normalize(layer.feature.properties.municipio)) ? 'is-filter-related' : 'is-filter-muted'));
      state.battalions.eachLayer((marker) => {
        marker.setOpacity(1);
        state.filterMarkers.add(marker);
      });
    }
    addFilterClass(result.target, 'is-filter-selected');
    result.target.bringToFront?.();
  };
  const clearSelection = () => {
    if (activeResult?.target?.closeTooltip) activeResult.target.closeTooltip();
    clearFilterVisuals();
    if (selectedLayer && selectedGroup) selectedGroup.resetStyle(selectedLayer);
    selectedLayer = null;
    selectedGroup = null;
    activeResult = null;
    feedback.classList.remove('is-visible');
    feedback.textContent = '';
  };
  state.clearSearch = () => {
    input.value = '';
    clearSelection();
  };
  const search = () => {
    const selectedKey = input.value;
    const query = normalize(selectedKey.split('·')[0]);
    clearSelection();
    if (!selectedKey) {
      map.fitBounds(state.municipalities.getBounds(), { padding: [18, 18] });
      return;
    }
    const keyed = state.searchItems.find((item) => item.filterKey === selectedKey);
    const exact = state.searchItems.find((item) => normalize(item.label.split('·')[0]) === query);
    const partial = state.searchItems.find((item) => normalize(item.label).includes(query));
    const result = keyed || exact || partial;
    if (!result) {
      feedback.textContent = 'Local não encontrado na base territorial.';
      feedback.classList.add('is-visible');
      return;
    }
    activeResult = result;
    const layerControls = {
      batalhao: 'toggleBattalions', crpm: 'toggleRegions', ais: 'toggleAis',
      municipio: 'toggleMunicipalities', bairro: 'toggleNeighborhoods', comunidade: 'toggleCommunities'
    };
    const control = document.querySelector(`#${layerControls[result.type]}`);
    control.checked = true;
    control.dispatchEvent(new Event('change'));
    feedback.textContent = `Filtro ativo · ${result.label}`;
    feedback.classList.add('is-visible');
    if (result.type === 'batalhao') {
      const position = result.target.getLatLng();
      map.setView(position, result.properties.sede === 'Fortaleza' ? 12 : 10, { animate: false });
      state.battalions.zoomToShowLayer(result.target, () => {
        if (activeResult === result) {
          emphasizeResult(result);
          result.target.openTooltip();
        }
      });
    } else {
      selectedLayer = result.target;
      selectedGroup = result.type === 'crpm' ? state.regions
        : result.type === 'ais' ? state.aisRegions
          : result.type === 'bairro' ? state.neighborhoods
            : result.type === 'comunidade' ? state.communities : state.municipalities;
      const aisNumber = Number(String(result.target.feature.properties.ais || '').match(/\d+/)?.[0] || 0);
      const aisFill = `hsl(${Math.round((aisNumber * 137.508) % 360)} 68% 43%)`;
      const highlightOpacity = result.type === 'ais' ? .62 : result.type === 'comunidade' ? .76 : state.activeThematicLayer ? 0 : .72;
      const highlightColor = result.type === 'ais' ? aisFill
        : result.type === 'comunidade' ? communityColor(result.target.feature.properties)
          : CRPM_COLORS[result.target.feature.properties.crpm] || '#8fba9f';
      result.target.setStyle({ color: '#0b4932', weight: 3, fill: true, fillOpacity: highlightOpacity,
        fillColor: highlightColor });
      emphasizeResult(result);
      map.fitBounds(result.target.getBounds(), { padding: [35, 35], maxZoom: result.type === 'comunidade' ? 15 : result.type === 'bairro' ? 14 : 11 });
      if (result.type !== 'crpm') result.target.openTooltip();
    }
  };
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    search();
  });
  input.addEventListener('change', search);
}

function addAttribution() {
  const attribution = document.createElement('div');
  attribution.className = 'map-attribution';
  attribution.innerHTML = 'Limites: <a href="https://www.ipece.ce.gov.br/limites-municipais/" target="_blank" rel="noopener">IPECE 2026</a> · Bairros: <a href="https://mapas.fortaleza.ce.gov.br/mapa/21/bairros-de-fortaleza" target="_blank" rel="noopener">IPLANFOR 2023</a> · FCU: <a href="https://ftp.ibge.gov.br/Censos/Censo_Demografico_2022/Favelas_e_comunidades_urbanas_Resultados_do_universo/arquivos_vetoriais/" target="_blank" rel="noopener">IBGE 2022</a> · Estudo: <a href="https://doi.org/10.4322/dilemas.v15n1.40294" target="_blank" rel="noopener">Dantas (2022)</a> · IDHM/IDH-B: 2010';
  document.body.append(attribution);
}

async function initialize() {
  try {
    const responses = await Promise.all([
      fetch('data/crpm-regioes.geojson'),
      fetch('data/ais-regioes.geojson'),
      fetch('data/ocorrencias-atendidas-2026.json'),
      fetch('data/cancelamentos-2026.json'),
      fetch('data/tempos-medios-2026.json'),
      fetch('data/municipios-ceara-2026.geojson'),
      fetch('data/bairros-fortaleza.geojson'),
      fetch('data/batalhoes-situacao.geojson?v=pedidos-20261222'),
      fetch('data/favelas-comunidades-urbanas-ceara-2022.geojson')
    ]);
    if (responses.some((response) => !response.ok)) throw new Error('Falha ao obter os dados geográficos.');
    const [regions, aisRegions, totalOccurrences, cancellations, averageTimes, municipalities, neighborhoods, battalions, communities] = await Promise.all(responses.map((response) => response.json()));
    addCrpmRegions(regions);
    addAisRegions(aisRegions);
    addTotalOccurrences(aisRegions, totalOccurrences);
    addAverageTimes(aisRegions, averageTimes);
    addMunicipalities(municipalities);
    addNeighborhoods(neighborhoods);
    addCancellations(municipalities, neighborhoods, cancellations);
    addCommunities(communities);
    addInformationLayer(municipalities, neighborhoods);
    addBattalions(battalions);
    state.initialBounds = state.municipalities.getBounds();
    configureLayerControls();
    configureSearch();
    addAttribution();
    document.querySelector('#mapLoading').hidden = true;
  } catch (error) {
    document.querySelector('#mapLoading').hidden = true;
    document.querySelector('#mapError').hidden = false;
    console.error(error);
  }
}

initialize();
