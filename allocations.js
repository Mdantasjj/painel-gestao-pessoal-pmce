/* Comparação agregada por unidade; não recebe dados pessoais. */
(function (root, factory) {
  const api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else {
    root.PersonnelAllocationComparison = api;
    api.mount(root.document, root.PERSONNEL_ALLOCATION_DATA);
  }
})(globalThis, function () {
  'use strict';
  const regions = [
    { id: 'capital', name: 'CAPITAL', commands: '1º e 5º CRPM' },
    { id: 'metropolitana', name: 'METROPOLITANA', commands: '2º e 6º CRPM' },
    { id: 'norte', name: 'NORTE', commands: '3º e 7º CRPM' },
    { id: 'sul', name: 'SUL', commands: '4º e 8º CRPM' },
    { id: 'specialized', name: 'ESPECIALIZADAS', commands: 'Unidades sem vínculo territorial na base' }
  ];
  const count = (value) => Number.isSafeInteger(value) && value >= 0;
  const crpmByUnit = {
    '1º BPM': 8, '2º BPM': 4, '3º BPM': 3, '4º BPM': 7,
    '5º BPM': 1, '6º BPM': 1, '7º BPM': 3, '8º BPM': 5,
    '9º BPM': 8, '10º BPM': 4, '11º BPM': 7, '12º BPM': 2,
    '13º BPM': 4, '14º BPM': 6, '15º BPM': 6, '16º BPM': 5,
    '17º BPM': 1, '18º BPM': 1, '19º BPM': 5, '20º BPM': 1,
    '21º BPM': 1, '22º BPM': 5, '23º BPM': 2, '24º BPM': 6,
    '25º BPM': 6, '26º BPM': 2, '27º BPM': 3, '28º BPM': 3,
    '29º BPM': 7, '30º BPM': 8, '31º BPM': 8, '32º BPM': 4,
    '33º BPM': 4, '34º BPM': 4
  };
  const text = (value) => typeof value === 'string' && value.trim().length > 0;
  const sum = (items, key) => items.reduce((total, item) => total + item[key], 0);
  function keys(object, allowed) {
    if (!object || typeof object !== 'object' || Array.isArray(object) ||
        Object.keys(object).some((key) => !allowed.includes(key))) throw new Error('Formato de dados inválido.');
  }
  function date(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) &&
      !Number.isNaN(Date.parse(value + 'T00:00:00Z')) &&
      new Date(value + 'T00:00:00Z').toISOString().slice(0, 10) === value;
  }
  function validateData(data) {
    keys(data, ['schemaVersion', 'baseline', 'batches']);
    if (data.schemaVersion !== 1 || !Array.isArray(data.batches)) throw new Error('Versão de dados inválida.');
    const base = data.baseline;
    keys(base, ['id', 'referenceDate', 'totalNeed', 'units']);
    if (!text(base.id) || !date(base.referenceDate) || !count(base.totalNeed) ||
        !Array.isArray(base.units) || !base.units.length) throw new Error('Referência anterior inválida.');
    const units = new Set();
    base.units.forEach((unit) => {
      keys(unit, ['id', 'name', 'kind', 'region', 'need']);
      if (!text(unit.id) || !text(unit.name) || !count(unit.need) || units.has(unit.id) ||
          !['territorial', 'specialized'].includes(unit.kind) ||
          !regions.some((region) => region.id === unit.region) ||
          (unit.kind === 'specialized') !== (unit.region === 'specialized')) throw new Error('Unidade de referência inválida.');
      units.add(unit.id);
    });
    if (sum(base.units, 'need') !== base.totalNeed) throw new Error('Referência anterior não conciliada.');
    const batches = new Set();
    let previousDate = base.referenceDate;
    data.batches.forEach((batch) => {
      keys(batch, ['id', 'label', 'date', 'baselineId', 'status', 'records']);
      if (!text(batch.id) || !text(batch.label) || batches.has(batch.id) ||
          batch.baselineId !== base.id || !date(batch.date) || batch.date < previousDate ||
          !['planned', 'classified', 'confirmed'].includes(batch.status) ||
          !Array.isArray(batch.records) || !batch.records.length) throw new Error('Lote inválido.');
      batches.add(batch.id);
      previousDate = batch.date;
      const records = new Set();
      batch.records.forEach((record) => {
        keys(record, ['unitId', 'received']);
        if (!units.has(record.unitId) || records.has(record.unitId) || !count(record.received))
          throw new Error('Alocação sem unidade válida ou duplicada.');
        records.add(record.unitId);
      });
    });
    return data;
  }
  // Cada lote confirmado é incremental e cada policial deve constar em um único lote.
  // Quantidades planejadas não reduzem a necessidade.
  function compare(data, throughId) {
    validateData(data);
    const index = throughId == null ? data.batches.length - 1 : data.batches.findIndex((batch) => batch.id === throughId);
    if (throughId != null && index < 0) throw new Error('Lote não encontrado.');
    const batches = data.batches.slice(0, index + 1).filter((batch) => batch.status !== 'planned');
    const received = new Map();
    batches.forEach((batch) => batch.records.forEach((record) => {
      received.set(record.unitId, (received.get(record.unitId) || 0) + record.received);
    }));
    const ready = batches.length > 0;
    const units = data.baseline.units.map((unit) => {
      const allocated = ready ? received.get(unit.id) || 0 : null;
      return { ...unit, crpm: crpmByUnit[unit.id] ? crpmByUnit[unit.id] + 'º CRPM' : null, before: unit.need, received: allocated,
        after: ready ? Math.max(0, unit.need - allocated) : null,
        surplus: ready ? Math.max(0, allocated - unit.need) : null };
    });
    const groups = regions.map((region) => {
      const members = units.filter((unit) => unit.region === region.id);
      return { ...region, before: sum(members, 'before'),
        received: ready ? sum(members, 'received') : null,
        after: ready ? sum(members, 'after') : null,
        surplus: ready ? sum(members, 'surplus') : null };
    });
    const crpms = Array.from({ length: 8 }, (_, index) => {
      const name = (index + 1) + 'º CRPM';
      const members = units.filter((unit) => unit.crpm === name);
      const before = sum(members, 'before');
      const after = ready ? sum(members, 'after') : null;
      return { name, before, after, received: ready ? sum(members, 'received') : null,
        reduction: ready ? before - after : null, surplus: ready ? sum(members, 'surplus') : null };
    });
    const before = data.baseline.totalNeed;
    const after = ready ? sum(units, 'after') : null;
    return { ready, projected: batches.some((batch) => batch.status === 'classified'), units, crpms, regions: groups, before,
      received: ready ? sum(units, 'received') : null, after,
      surplus: ready ? sum(units, 'surplus') : null,
      reduction: ready ? before - after : null,
      percent: ready ? before ? (before - after) * 100 / before : 0 : null };
  }
  const format = (value) => value == null ? '—' : value.toLocaleString('pt-BR');
  const formatSigned = (value) => value == null ? '—' : value > 0 ? '+' + format(value) : value < 0 ? '−' + format(-value) : '0';
  function changeTone(value, metric = 'strength') {
    if (value == null || value === 0) return 'neutral';
    return (metric === 'need' ? value < 0 : value > 0) ? 'gain' : 'loss';
  }
  function syncMainCard(document, data) {
    const result = compare(data);
    const card = document.querySelector('.metric-card[data-allocation-summary]');
    if (!card) return result;
    card.querySelector('.metric-main strong').textContent = format(result.ready ? result.after : result.before);
    card.querySelector('.metric-main small').textContent = result.ready
      ? result.projected ? 'PMs · necessidade projetada após classificação' : 'PMs · necessidade após alocação'
      : 'PMs · necessidade-base anterior à classificação';
    card.querySelector('.metric-before-reference strong').textContent = format(result.before) + ' PMs';
    const badge = card.querySelector('.metric-change-reference');
    badge.hidden = !result.ready;
    if (result.ready) {
      const difference = result.after - result.before;
      badge.className = 'metric-change-reference allocation-change allocation-change--' + changeTone(difference, 'need');
      badge.textContent = difference === 0 ? 'Sem alteração na necessidade'
        : formatSigned(difference) + ' PMs de necessidade · ' +
          formatSigned(Number((difference * 100 / Math.max(1, result.before)).toFixed(1))) + '%';
    }
    const territorial = result.units.filter((unit) => unit.kind === 'territorial');
    const specialized = result.units.filter((unit) => unit.kind === 'specialized');
    card.querySelector('.metric-foot span').textContent = result.ready
      ? format(sum(territorial, 'after')) + ' BPMs + ' + format(sum(specialized, 'after')) + ' especializadas' +
        (result.projected ? ' · apresentação a confirmar' : '')
      : 'Base preservada · aguardando alocação';
    card.setAttribute('aria-label', result.ready
      ? 'Detalhar a necessidade ' + (result.projected ? 'projetada' : 'após alocação') + ' de ' + format(result.after) +
        ' PMs, com referência anterior de ' + format(result.before) + ' PMs'
      : 'Detalhar a necessidade-base de ' + format(result.before) + ' PMs');
    return result;
  }
  function mount(document, data) {
    const section = document && document.querySelector('#allocationComparison');
    if (!section) return;
    const status = section.querySelector('#allocationStatus');
    try { validateData(data); } catch {
      status.textContent = 'Comparação indisponível';
      section.querySelector('#allocationMessage').textContent = 'A base de comparação precisa ser conferida.';
      return;
    }
    syncMainCard(document, data);
    const select = section.querySelector('#allocationBatch');
    const modes = section.querySelectorAll('[data-allocation-view]');
    const details = section.querySelector('#allocationUnitDetails');
    const button = section.querySelector('#allocationUnitToggle');
    const tbody = section.querySelector('#allocationUnitRows');
    const graph = section.querySelector('#allocationRegionRows');
    let view = 'compare';
    function element(tag, className, value) {
      const node = document.createElement(tag);
      if (className) node.className = className;
      if (value !== undefined) node.textContent = value;
      return node;
    }
    function value(id, number, suffix) {
      section.querySelector(id).textContent = number == null ? '—' : format(number) + (suffix || '');
    }
    const option = element('option', '', 'Aguardando primeiro lote');
    option.value = '';
    select.append(option);
    data.batches.filter((batch) => batch.status !== 'planned').forEach((batch) => {
      const option = element('option', '', batch.label + ' · ' + batch.date.split('-').reverse().join('/'));
      option.value = batch.id;
      select.append(option);
    });
    select.disabled = select.options.length === 1;
    if (!select.disabled) {
      option.remove();
      select.value = select.options[select.options.length - 1].value;
    }
    const refDate = data.baseline.referenceDate.split('-').reverse().join('/');
    section.querySelector('#allocationReference').textContent = 'Base anterior: ' + refDate;
    function render() {
      const comparison = compare(data, select.value || undefined);
      status.textContent = comparison.ready
        ? comparison.projected ? 'Classificação registrada · impacto projetado' : 'Alocação confirmada'
        : 'Aguardando dados de alocação';
      status.classList.toggle('is-ready', comparison.ready && !comparison.projected);
      section.querySelector('#allocationMessage').textContent = comparison.ready
        ? comparison.projected
          ? 'Lote selecionado: ' + select.selectedOptions[0].textContent + '. A simulação considera todos os classificados disponíveis nos destinos. A apresentação efetiva ainda precisa ser confirmada. O lote é descontado uma única vez da necessidade-base, sem soma ao relatório de ativos de dezembro.'
          : 'Resultado acumulado até o lote selecionado. O reforço é abatido na própria unidade.'
        : 'A necessidade anterior está preservada. Os resultados após a inclusão serão exibidos quando a nova alocação for conferida.';
      value('#allocationBefore', comparison.before);
      value('#allocationReceived', comparison.received);
      value('#allocationAfter', comparison.after);
      section.querySelector('#allocationPercent').textContent = comparison.percent == null ? '—'
        : comparison.percent.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
      const extra = section.querySelector('#allocationSurplus');
      extra.hidden = !comparison.surplus;
      extra.textContent = comparison.surplus
        ? format(comparison.surplus) + ' PMs destinados acima da necessidade-base das respectivas unidades, sem abatimento em outras unidades. Esse valor não indica disponibilidade para transferência.' : '';
      const scale = Math.max(1, ...comparison.regions.map((region) => region.before));
      graph.replaceChildren();
      comparison.regions.forEach((region) => {
        const row = element('div', 'allocation-region');
        const label = element('div', 'allocation-region-label');
        label.append(element('strong', '', region.name), element('span', '', region.commands));
        const chart = element('div', 'allocation-bars');
        ['before', 'after'].forEach((key) => {
          if (view === 'before' && key === 'after' || view === 'after' && key === 'before') return;
          const barRow = element('div', 'allocation-bar-row');
          const period = key === 'before' ? 'Antes' : 'Depois';
          barRow.append(element('span', 'allocation-period', period));
          const track = element('div', 'allocation-bar-track');
          if (region[key] != null) {
            const fill = element('span', 'allocation-bar allocation-bar--' + key);
            fill.style.width = (region[key] * 100 / scale) + '%';
            track.append(fill);
          } else track.classList.add('is-pending');
          barRow.append(track, element('strong', '', format(region[key])));
          barRow.setAttribute('aria-label', period + ': ' + (region[key] == null ? 'aguardando dados' : format(region[key]) + ' PMs'));
          chart.append(barRow);
        });
        const delta = element('span', 'allocation-region-received',
          region.received == null ? 'Aguardando alocação' : '+' + format(region.received) + ' PMs');
        delta.classList.add('allocation-change--' + changeTone(region.received));
        row.append(label, chart, delta);
        graph.append(row);
      });
      tbody.replaceChildren();
      const crpmBody = section.querySelector('#allocationCrpmRows');
      crpmBody.replaceChildren();
      comparison.crpms.forEach((crpm) => {
        const row = document.createElement('tr');
        const heading = element('th', '', crpm.name);
        heading.scope = 'row';
        row.append(heading);
        row.append(element('td', '', format(crpm.before)));
        row.append(element('td', 'allocation-change--' + changeTone(crpm.received), formatSigned(crpm.received)));
        row.append(element('td', '', format(crpm.reduction)));
        row.append(element('td', '', format(crpm.after)));
        const difference = crpm.after == null ? null : crpm.after - crpm.before;
        row.append(element('td', 'allocation-change--' + changeTone(difference, 'need'), formatSigned(difference)));
        row.append(element('td', '', format(crpm.surplus)));
        crpmBody.append(row);
      });
      [...comparison.units].sort((left, right) => {
        const kind = Number(left.kind === 'specialized') - Number(right.kind === 'specialized');
        return kind || left.name.localeCompare(right.name, 'pt-BR', { numeric: true });
      }).forEach((unit) => {
        const row = document.createElement('tr');
        const heading = element('th', '', unit.name);
        heading.scope = 'row';
        row.append(heading);
        row.append(element('td', '', unit.crpm || 'Especializada'));
        row.append(element('td', '', format(unit.before)));
        row.append(element('td', 'allocation-change--' + changeTone(unit.received), formatSigned(unit.received)));
        row.append(element('td', '', format(unit.after)));
        const difference = unit.after == null ? null : unit.after - unit.before;
        row.append(element('td', 'allocation-change--' + changeTone(difference, 'need'), formatSigned(difference)));
        row.append(element('td', '', format(unit.surplus)));
        tbody.append(row);
      });
      section.querySelector('#allocationTableSummary').textContent = 'Total: ' + format(comparison.before) +
        ' PMs antes · ' + format(comparison.received) + ' classificados/alocados · ' + format(comparison.after) + ' de necessidade projetada · ' + format(comparison.surplus) + ' acima da necessidade-base nas respectivas unidades.';
      modes.forEach((mode) => mode.setAttribute('aria-pressed', String(mode.dataset.allocationView === view)));
    }
    modes.forEach((mode) => mode.addEventListener('click', () => { view = mode.dataset.allocationView; render(); }));
    select.addEventListener('change', render);
    button.addEventListener('click', () => {
      details.hidden = !details.hidden;
      button.setAttribute('aria-expanded', String(!details.hidden));
      button.textContent = details.hidden ? 'Ver por unidade →' : 'Recolher unidades ↑';
    });
    render();
  }
  return { validateData, compare, mount, syncMainCard, changeTone };
});

