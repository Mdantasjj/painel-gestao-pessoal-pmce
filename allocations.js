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
          !['planned', 'confirmed'].includes(batch.status) ||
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
    const batches = data.batches.slice(0, index + 1).filter((batch) => batch.status === 'confirmed');
    const received = new Map();
    batches.forEach((batch) => batch.records.forEach((record) => {
      received.set(record.unitId, (received.get(record.unitId) || 0) + record.received);
    }));
    const ready = batches.length > 0;
    const units = data.baseline.units.map((unit) => {
      const allocated = ready ? received.get(unit.id) || 0 : null;
      return { ...unit, before: unit.need, received: allocated,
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
    const before = data.baseline.totalNeed;
    const after = ready ? sum(units, 'after') : null;
    return { ready, units, regions: groups, before,
      received: ready ? sum(units, 'received') : null, after,
      surplus: ready ? sum(units, 'surplus') : null,
      reduction: ready ? before - after : null,
      percent: ready ? before ? (before - after) * 100 / before : 0 : null };
  }
  const format = (value) => value == null ? '—' : value.toLocaleString('pt-BR');
  function mount(document, data) {
    const section = document && document.querySelector('#allocationComparison');
    if (!section) return;
    const status = section.querySelector('#allocationStatus');
    try { validateData(data); } catch {
      status.textContent = 'Comparação indisponível';
      section.querySelector('#allocationMessage').textContent = 'A base de comparação precisa ser conferida.';
      return;
    }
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
    data.batches.filter((batch) => batch.status === 'confirmed').forEach((batch) => {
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
      status.textContent = comparison.ready ? 'Alocação confirmada' : 'Aguardando dados de alocação';
      status.classList.toggle('is-ready', comparison.ready);
      section.querySelector('#allocationMessage').textContent = comparison.ready
        ? 'Resultado acumulado até o lote selecionado. O reforço é abatido na própria unidade.'
        : 'A necessidade anterior está preservada. Os resultados após a inclusão serão exibidos quando a nova alocação for conferida.';
      value('#allocationBefore', comparison.before);
      value('#allocationReceived', comparison.received);
      value('#allocationAfter', comparison.after);
      section.querySelector('#allocationPercent').textContent = comparison.percent == null ? '—'
        : comparison.percent.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
      const extra = section.querySelector('#allocationSurplus');
      extra.hidden = !comparison.surplus;
      extra.textContent = comparison.surplus
        ? format(comparison.surplus) + ' PMs recebidos além da necessidade das respectivas unidades; sem abatimento em outras unidades.' : '';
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
        row.append(label, chart, delta);
        graph.append(row);
      });
      tbody.replaceChildren();
      comparison.units.forEach((unit) => {
        const row = document.createElement('tr');
        const heading = element('th', '', unit.name);
        heading.scope = 'row';
        row.append(heading);
        [regions.find((r) => r.id === unit.region).name, format(unit.before), format(unit.received), format(unit.after)].forEach((cell) => row.append(element('td', '', cell)));
        tbody.append(row);
      });
      section.querySelector('#allocationTableSummary').textContent = 'Total: ' + format(comparison.before) +
        ' PMs antes · ' + format(comparison.received) + ' recebidos · ' + format(comparison.after) + ' após a alocação.';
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
  return { validateData, compare, mount };
});

