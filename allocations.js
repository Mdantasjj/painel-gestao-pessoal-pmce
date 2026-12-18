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
    keys(data, ['schemaVersion', 'baseline', 'batches', 'movements']);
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
    if (data.movements) {
      const m = data.movements;
      keys(m, ['start', 'bpgepStart', 'through', 'batchId', 'origins', 'units']);
      if (![m.start, m.bpgepStart, m.through].every(date) ||
          m.start > m.bpgepStart || m.bpgepStart > m.through ||
          !data.batches.some(b => b.id === m.batchId && b.date <= m.through) ||
          !Array.isArray(m.units) || !Array.isArray(m.origins)) throw new Error('Período de movimentações inválido.');
      const missing = new Set(units);
      for (const record of m.units) {
        keys(record, ['unitId', 'history', 'changes']);
        if (!missing.delete(record.unitId)) throw new Error('Unidade ausente ou repetida.');
        for (const list of [record.history, record.changes]) {
          const modes = new Set();
          if (!Array.isArray(list)) throw new Error('Movimentações inválidas.');
          for (const item of list) {
            keys(item, ['mode', 'entered', 'left', 'internal']);
            if (!text(item.mode) || modes.has(item.mode) || ![item.entered, item.left, item.internal].every(count))
              throw new Error('Modalidade inválida ou repetida.');
            modes.add(item.mode);
          }
        }
        for (const change of record.changes) {
          const full = record.history.find(h => h.mode === change.mode);
          if (!full || change.entered > full.entered || change.left > full.left || change.internal > full.internal)
            throw new Error('Recorte incompatível com o histórico.');
        }
      }
      if (missing.size) throw new Error('Movimentações incompletas.');
      const sources = new Set();
      for (const origin of m.origins) {
        keys(origin, ['origin', 'count']);
        const source = m.units.find(r => r.unitId === origin.origin);
        const departures = source?.changes.find(r => r.mode === 'TRANSFERÊNCIA')?.left || 0;
        if (!source || origin.origin === 'COTAM' || sources.has(origin.origin) ||
            !count(origin.count) || !origin.count || origin.count > departures) throw new Error('Origem inválida.');
        sources.add(origin.origin);
      }
      const incoming = m.units.find(r => r.unitId === 'COTAM')?.changes.find(r => r.mode === 'TRANSFERÊNCIA');
      if (sum(m.origins, 'count') !== incoming?.entered) throw new Error('Origens do COTAM não conciliadas.');
    }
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
    // O recorte é independente do histórico e exclui os 1.491 já presentes no lote.
    // A referência do painel é 10/11, mas o SAPM de movimentos fecha em 30/09 (BPGEP em 04/11).
    const transfers = new Map();
    const study = data.movements;
    if (study && batches.some(batch => batch.id === study.batchId)) {
      for (const record of study.units) {
        transfers.set(record.unitId, sum(record.changes, 'entered') - sum(record.changes, 'left'));
      }
    }
    const units = data.baseline.units.map((unit) => {
      const allocated = ready ? received.get(unit.id) || 0 : null;
      const transfer = transfers.get(unit.id) || 0;
      const gap = unit.need - transfer - allocated;
      return { ...unit, transfer, crpm: crpmByUnit[unit.id] ? crpmByUnit[unit.id] + 'º CRPM' : null, before: unit.need, received: allocated,
        after: ready ? Math.max(0, gap) : null,
        surplus: ready ? Math.min(allocated, Math.max(0, -gap)) : null };
    });
    const groups = regions.map((region) => {
      const members = units.filter((unit) => unit.region === region.id);
      return { ...region, transfer: sum(members, 'transfer'), before: sum(members, 'before'),
        received: ready ? sum(members, 'received') : null,
        after: ready ? sum(members, 'after') : null,
        surplus: ready ? sum(members, 'surplus') : null };
    });
    const crpms = Array.from({ length: 8 }, (_, index) => {
      const name = (index + 1) + 'º CRPM';
      const members = units.filter((unit) => unit.crpm === name);
      const before = sum(members, 'before');
      const after = ready ? sum(members, 'after') : null;
      return { name, before, after, transfer: sum(members, 'transfer'), received: ready ? sum(members, 'received') : null,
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
  function format(value, options) {
    if (value == null) return '—';
    if (value === 0) return '00';
    return value.toLocaleString('pt-BR', options);
  }
  function formatSigned(value, options) {
    if (value == null) return '—';
    const amount = format(Math.abs(value), options);
    return value > 0 ? '+' + amount : value < 0 ? '−' + amount : amount;
  }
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
      ? result.projected ? 'PMs · projeção após classificação e movimentações' : 'PMs · necessidade após alocação'
      : 'PMs · necessidade-base anterior à classificação';
    card.querySelector('.metric-before-reference strong').textContent = format(result.before) + ' PMs';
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
    try { validateData(data); } catch {
      const error = document.createElement('p');
      error.className = 'allocation-message';
      error.setAttribute('role', 'alert');
      error.textContent = 'Comparação indisponível. A base de comparação precisa ser conferida.';
      section.replaceChildren(error);
      return;
    }
    syncMainCard(document, data);
    const select = section.querySelector('#allocationBatch');
    const modes = section.querySelectorAll('[data-allocation-view]');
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
    function render() {
      const comparison = compare(data, select.value || undefined);
      value('#allocationBefore', comparison.before);
      value('#allocationReceived', comparison.received);
      value('#allocationAfter', comparison.after);
      section.querySelector('#allocationPercent').textContent = comparison.percent == null ? '—'
        : comparison.percent.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 }) + '%';
      const extra = section.querySelector('#allocationSurplus');
      extra.hidden = !comparison.surplus;
      extra.textContent = comparison.surplus
        ? 'Reforço estratégico de efetivo: ' + format(comparison.surplus) + ' PMs em ' +
          format(comparison.units.filter((unit) => unit.surplus > 0).length) + ' unidades. O total corresponde à soma da última coluna da tabela por unidade.' : '';
      const detail = section.querySelector('#cotamTransfers');
      const movementPanel = section.querySelector('#unitMovements');
      const study = data.movements;
      movementPanel.hidden = detail.hidden = !study || !comparison.ready;
      if (!detail.hidden) {
        const cotam = comparison.units.find(u => u.id === 'COTAM');
        const record = study.units.find(r => r.unitId === 'COTAM');
        const sent = sum(study.origins, 'count');
        section.querySelector('#cotamFlow').textContent = format(sent) + ' transferências recebidas em 27/11/2026';
        section.querySelector('#cotamImpact').textContent = 'De outubro a 10/12, foram ' +
          format(sum(record.changes, 'entered')) + ' entradas (108 transferências e 3 permutas) e ' +
          format(sum(record.changes, 'left')) + ' saídas (1 transferência e 4 permutas). Saldo de ' +
          formatSigned(cotam.transfer) + ' PMs. A necessidade pesquisada passou de ' + format(cotam.before) +
          ' para ' + format(cotam.after) + '.';
        const lists = section.querySelector('#cotamOrigins');
        lists.replaceChildren();
        for (const group of [...comparison.crpms.map(row => row.name), 'Especializadas']) {
          const members = study.origins.filter(item => {
            const unit = comparison.units.find(u => u.id === item.origin);
            return (unit.crpm || 'Especializadas') === group;
          }).sort((a, b) => a.origin.localeCompare(b.origin, 'pt-BR', {numeric: true}));
          if (!members.length) continue;
          const block = element('div', 'cotam-group');
          block.append(element('strong', '', group + ' · ' + format(sum(members, 'count'), {minimumIntegerDigits: 2}) + ' PMs'));
          members.forEach(item => {
            const line = element('div', 'cotam-line');
            line.append(element('span', '', item.origin), element('b', '', formatSigned(-item.count, {minimumIntegerDigits: 2})));
            block.append(line);
          });
          lists.append(block);
        }
        const picker = section.querySelector('#movementUnit');
        const period = section.querySelector('#movementPeriod');
        if (!picker.options.length) {
          study.units.forEach(item => picker.append(new Option(item.unitId, item.unitId)));
          picker.value = 'COTAM';
        }
        const updateMovement = () => {
          const unit = comparison.units.find(u => u.id === picker.value);
          const record = study.units.find(r => r.unitId === picker.value);
          const history = period.value === 'history';
          const list = history ? record.history : record.changes;
          const entered = sum(list, 'entered');
          const left = sum(list, 'left');
          const start = unit.id === 'BPGEP' ? study.bpgepStart : study.start;
          const labelDate = day => day.split('-').reverse().join('/');
          section.querySelector('#movementRange').textContent = history
            ? '05/02/2025 a ' + labelDate(study.through) + ' · Todos os registros distintos da planilha, incluindo as classificações. Histórico informativo.'
            : labelDate(start) + ' a ' + labelDate(study.through) + ' · O lote de 1.491 PMs é calculado à parte.';
          const body = section.querySelector('#movementRows');
          body.replaceChildren();
          const addRow = item => {
            const row = element('tr', '');
            const header = element('th', '', item.mode);
            header.scope = 'row';
            row.append(header);
            [item.entered, item.left, item.internal].forEach(n => row.append(element('td', '', format(n, {minimumIntegerDigits: 2}))));
            row.append(element('td', 'allocation-change--' + changeTone(item.entered - item.left), formatSigned(item.entered - item.left, { minimumIntegerDigits: 2 })));
            body.append(row);
          };
          list.forEach(addRow);
          addRow({mode:'Total', entered, left, internal:sum(list, 'internal')});
          section.querySelector('#movementResult').textContent = history
            ? 'Os movimentos internos não alteram o saldo. O histórico inclui os registros anteriores à base do estudo.'
            : 'Necessidade pesquisada de ' + format(unit.before) + ' PMs · Classificados no lote ' + format(unit.received) +
              ' · Saldo das demais movimentações ' + formatSigned(entered - left) + ' · Necessidade projetada ' + format(unit.after) + ' PMs.';
        };
        picker.onchange = period.onchange = updateMovement;
        updateMovement();
      }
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
          region.received == null ? 'Aguardando alocação' : formatSigned(region.received + region.transfer) + ' PMs');
        delta.classList.add('allocation-change--' + changeTone(region.received + region.transfer));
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
      const unitNumberOptions = { minimumIntegerDigits: 2 };
      [...comparison.units].sort((left, right) => {
        const kind = Number(left.kind === 'specialized') - Number(right.kind === 'specialized');
        return kind || left.name.localeCompare(right.name, 'pt-BR', { numeric: true });
      }).forEach((unit) => {
        const row = document.createElement('tr');
        const heading = element('th', '');
        if (study && comparison.ready) {
          const link = element('button', 'movement-link', unit.name);
          link.type = 'button';
          link.setAttribute('aria-label', 'Ver movimentações de ' + unit.name);
          link.onclick = () => {
            const picker = section.querySelector('#movementUnit');
            picker.value = unit.id;
            section.querySelector('#movementPeriod').value = 'changes';
            movementPanel.open = true;
            picker.onchange();
            picker.focus({preventScroll:true});
            movementPanel.scrollIntoView({block:'start'});
          };
          heading.append(link);
        } else heading.textContent = unit.name;
        heading.scope = 'row';
        row.append(heading);
        row.append(element('td', '', unit.crpm || 'Especializada'));
        row.append(element('td', '', format(unit.before, unitNumberOptions)));
        row.append(element('td', 'allocation-change--' + changeTone(unit.received), formatSigned(unit.received, unitNumberOptions)));
        row.append(element('td', '', format(unit.after, unitNumberOptions)));
        const difference = unit.after == null ? null : unit.after - unit.before;
        row.append(element('td', 'allocation-change--' + changeTone(difference, 'need'), formatSigned(difference, unitNumberOptions)));
        row.append(element('td', '', format(unit.surplus, unitNumberOptions)));
        tbody.append(row);
      });
      section.querySelector('#allocationTableSummary').textContent = 'Necessidade pesquisada: ' + format(comparison.before) +
        ' PMs · Efetivo classificado: ' + format(comparison.received) + ' PMs · Necessidade remanescente: ' +
        format(comparison.after) + ' PMs · Reforço estratégico de efetivo: ' + format(comparison.surplus) + ' PMs.';
      modes.forEach((mode) => mode.setAttribute('aria-pressed', String(mode.dataset.allocationView === view)));
    }
    modes.forEach((mode) => mode.addEventListener('click', () => { view = mode.dataset.allocationView; render(); }));
    select.addEventListener('change', render);
    function bindDetailsToggle(id, expandedText) {
      const button = section.querySelector(id);
      const panel = document.getElementById(button.getAttribute('aria-controls'));
      const collapsedText = button.textContent;
      button.addEventListener('click', () => {
        const expanded = panel.hidden;
        panel.hidden = !expanded;
        button.setAttribute('aria-expanded', String(expanded));
        button.textContent = expanded ? expandedText : collapsedText;
      });
    }
    bindDetailsToggle('#allocationCrpmToggle', 'Recolher comparação por CRPM ↑');
    bindDetailsToggle('#allocationUnitToggle', 'Recolher unidades ↑');
    render();
  }
  return { validateData, compare, mount, syncMainCard, changeTone };
});

