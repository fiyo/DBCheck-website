(() => {
  'use strict';

  // 隐私设计：只使用出生年份与年份插值，不存储/展示精确出生月日或精确已过天数
  const CFG = window.LIFE_SITE || {};
  const EVENTS = Array.isArray(window.LIFE_EVENTS) ? window.LIFE_EVENTS : [];
  const TOTAL = Number(CFG.totalDays) || 30000;
  const BIRTH_YEAR = Number(CFG.birthYear);
  const HORIZON = Number(CFG.horizonYears) || TOTAL / 365.2425;
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const $ = id => document.getElementById(id);
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const escapeHtml = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  function yearFraction(d) {
    const y = d.getFullYear();
    const start = new Date(y, 0, 1);
    const next = new Date(y + 1, 0, 1);
    return y + (d - start) / (next - start);
  }

  function svgEl(tag, attrs = {}) {
    const el = document.createElementNS(SVG_NS, tag);
    for (const [k, v] of Object.entries(attrs)) el.setAttribute(k, String(v));
    return el;
  }

  const now = new Date();
  const nowFrac = yearFraction(now);
  const ratio = Number.isFinite(BIRTH_YEAR)
    ? clamp((nowFrac - BIRTH_YEAR) / HORIZON, 0, 1) : 0;
  const percent = (ratio * 100).toFixed(1);

  $('birth-year').textContent = Number.isFinite(BIRTH_YEAR) ? BIRTH_YEAR : '—';
  $('horizon').textContent = HORIZON.toFixed(0);
  $('current-year').textContent = now.getFullYear();
  $('end-year').textContent = Number.isFinite(BIRTH_YEAR) ? Math.round(BIRTH_YEAR + HORIZON) : '—';
  $('signature').textContent = CFG.signature || 'Jack Ge · 济南';
  if (CFG.icp) $('icp').textContent = CFG.icp;

  // 百分比滚动递增
  const numEl = $('percent-main');
  if (reduceMotion) {
    numEl.textContent = percent;
  } else {
    const dur = 1200;
    const start = performance.now();
    const tick = t => {
      const p = Math.min(1, (t - start) / dur);
      const eased = p === 1 ? 1 : 1 - Math.pow(2, -10 * p);
      numEl.textContent = (Number(percent) * eased).toFixed(1);
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  // 事件按年月规整：只记年份与可选月份，不存具体日期，不推算个人天数
  // 只有年份的事件默认落在当年 1 月，但 hasMonth=false，页面不显示「1 月」
  const items = EVENTS.map(e => {
    const y = Number(e.year);
    if (!Number.isInteger(y)) return null;
    const rawMonth = Number(e.month);
    const hasMonth = Number.isInteger(rawMonth) && rawMonth >= 1 && rawMonth <= 12;
    const month = hasMonth ? rawMonth : 1;
    return {
      year: y,
      month,
      hasMonth,
      when: hasMonth ? `${y} 年 ${month} 月` : `${y} 年`,
      yr: y + (month - 0.5) / 12,
      cellIndex: (y - BIRTH_YEAR) * 12 + (month - 1),
      text: e.text || e.title || '',
      kind: e.kind === 'place' ? 'place' : 'life'
    };
  }).filter(Boolean).sort((a, b) => a.year - b.year || a.month - b.month || (a.kind === 'life' ? -1 : 1));

  // 刻度尺按年份聚合，月格按月份聚合
  const groupedByYear = new Map();
  const cellEvents = new Map();
  for (const ev of items) {
    if (!groupedByYear.has(ev.year)) groupedByYear.set(ev.year, []);
    groupedByYear.get(ev.year).push(ev);
    if (ev.cellIndex >= 0 && !cellEvents.has(ev.cellIndex)) cellEvents.set(ev.cellIndex, []);
    if (ev.cellIndex >= 0) cellEvents.get(ev.cellIndex).push(ev);
  }
  const markers = [...groupedByYear.entries()].map(([year, evs]) => ({
    year,
    yr: year + 0.5,
    evs,
    kind: evs.some(e => e.kind === 'life') ? 'life' : 'place'
  }));
  const markerTip = m => `<b>${m.year} 年</b><small>${m.evs.map(e => escapeHtml(e.text)).join(' · ')}</small>`;
  const cellTip = evs => {
    const head = evs[0].hasMonth ? `${evs[0].year} 年 ${evs[0].month} 月` : `${evs[0].year} 年`;
    return `<b>${head}</b><small>${evs.map(e => escapeHtml(e.text)).join(' · ')}</small>`;
  };

  /* ---------------- SVG 刻度尺（按年映射） ---------------- */
  const svg = $('ruler');
  const W = 1200, H = 112, PAD = 20, Y = 62;
  const span = W - PAD * 2;
  const xOfYear = yr => PAD + clamp((yr - BIRTH_YEAR) / HORIZON, 0, 1) * span;

  svg.appendChild(svgEl('line', { x1: PAD, y1: Y, x2: W - PAD, y2: Y, class: 'ruler-track' }));

  const progressLen = Number.isFinite(BIRTH_YEAR) ? Math.max(0, xOfYear(nowFrac) - PAD) : 0;
  const progress = svgEl('line', {
    x1: PAD, y1: Y, x2: PAD + progressLen, y2: Y,
    class: 'ruler-progress',
    'stroke-dasharray': progressLen,
    'stroke-dashoffset': reduceMotion ? 0 : progressLen
  });
  svg.appendChild(progress);

  if (Number.isFinite(BIRTH_YEAR)) {
    const lastYear = Math.ceil(BIRTH_YEAR + HORIZON);
    for (let y = BIRTH_YEAR; y <= lastYear; y++) {
      const major = (y - BIRTH_YEAR) % 10 === 0;
      const x = xOfYear(y);
      svg.appendChild(svgEl('line', {
        x1: x, y1: Y - (major ? 11 : 5), x2: x, y2: Y + (major ? 11 : 5),
        class: major ? 'ruler-tick major' : 'ruler-tick'
      }));
      if (major && y > BIRTH_YEAR) {
        const label = svgEl('text', { x, y: Y + 30, class: 'ruler-label', 'text-anchor': 'middle' });
        label.textContent = y;
        svg.appendChild(label);
      }
    }
    const startLabel = svgEl('text', { x: PAD, y: Y + 30, class: 'ruler-label', 'text-anchor': 'start' });
    startLabel.textContent = BIRTH_YEAR;
    svg.appendChild(startLabel);

    const nx = xOfYear(nowFrac);
    svg.appendChild(svgEl('line', { x1: nx, y1: 20, x2: nx, y2: Y + 16, class: 'ruler-now-line' }));
    svg.appendChild(svgEl('circle', { cx: nx, cy: Y, r: 10, class: 'ruler-now-halo' }));
    svg.appendChild(svgEl('circle', { cx: nx, cy: Y, r: 4, class: 'ruler-now-dot' }));
  }

  const tooltip = $('tooltip');
  function placeTip(x, y) {
    const half = Math.min(tooltip.offsetWidth / 2, window.innerWidth / 2 - 12);
    tooltip.style.left = Math.max(half + 12, Math.min(window.innerWidth - half - 12, x)) + 'px';
    tooltip.style.top = Math.max(56, y) + 'px';
  }
  function showTooltip(html, x, y) {
    tooltip.innerHTML = html;
    tooltip.hidden = false;
    placeTip(x, y);
  }
  function hideTooltip() { tooltip.hidden = true; }

  for (const m of markers) {
    if (!Number.isFinite(BIRTH_YEAR) || m.yr < BIRTH_YEAR || m.yr > BIRTH_YEAR + HORIZON) continue;
    const cx = xOfYear(m.yr);
    const dot = svgEl('circle', {
      cx, cy: Y, r: m.kind === 'place' ? 3.2 : 4.5,
      class: m.kind === 'place' ? 'ruler-event is-place' : 'ruler-event',
      tabindex: '0',
      'aria-label': `${m.year} 年，${m.evs.map(e => e.text).join('；')}`
    });
    const tip = () => markerTip(m);
    const goto = () => {
      const target = $('year-' + m.year);
      if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
    };
    dot.addEventListener('mouseenter', e => showTooltip(tip(), e.clientX, e.clientY));
    dot.addEventListener('mousemove', e => { if (!tooltip.hidden) placeTip(e.clientX, e.clientY); });
    dot.addEventListener('mouseleave', hideTooltip);
    dot.addEventListener('focus', () => {
      const r = dot.getBoundingClientRect();
      showTooltip(tip(), r.left + r.width / 2, r.top);
    });
    dot.addEventListener('blur', hideTooltip);
    dot.addEventListener('click', goto);
    dot.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goto(); } });
    svg.appendChild(dot);
  }

  if (!reduceMotion && progressLen > 0) {
    requestAnimationFrame(() => requestAnimationFrame(() => { progress.setAttribute('stroke-dashoffset', '0'); }));
  } else {
    progress.setAttribute('stroke-dashoffset', '0');
  }

  /* ---------------- 人生全貌：每格 1 个月，12 格/行 = 1 年，多栏并排 ---------------- */
  const COLS = 12, ROWS = 83;
  const CELLS = COLS * ROWS;
  const ACTIVE_CELLS = Math.min(CELLS, Math.round(TOTAL / (365.2425 / 12))); // 30,000 / 30.44 ≈ 986 个月
  const nowCell = Number.isFinite(BIRTH_YEAR)
    ? clamp(Math.round((nowFrac - BIRTH_YEAR) * 12), 0, ACTIVE_CELLS - 1) : -1;
  $('matrix-rows').textContent = String(ROWS);

  const gotoYear = y => {
    const target = $('year-' + y);
    if (target) target.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth', block: 'start' });
  };

  function bindTip(cell, html, goto) {
    const show = (x, y) => showTooltip(html, x, y);
    cell.addEventListener('mouseenter', e => show(e.clientX, e.clientY));
    cell.addEventListener('mousemove', e => { if (!tooltip.hidden) placeTip(e.clientX, e.clientY); });
    cell.addEventListener('mouseleave', hideTooltip);
    cell.addEventListener('focus', () => {
      const r = cell.getBoundingClientRect();
      show(r.left + r.width / 2, r.top);
    });
    cell.addEventListener('blur', hideTooltip);
    if (goto) {
      cell.addEventListener('click', goto);
      cell.addEventListener('keydown', e => {
        if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); goto(); }
      });
    }
  }

  function renderMatrix() {
    const panels = window.innerWidth >= 960 ? 3 : 2;
    const rowsPerPanel = Math.ceil(ROWS / panels);
    const root = $('matrix');
    root.replaceChildren();
    root.style.setProperty('--panels', String(panels));

    for (let p = 0; p < panels; p++) {
      const startCell = p * rowsPerPanel * COLS;
      if (startCell >= CELLS) break;
      const rows = Math.min(rowsPerPanel, Math.ceil((CELLS - startCell) / COLS));
      const panel = document.createElement('div');
      panel.className = 'matrix-panel';

      const label = document.createElement('div');
      label.className = 'panel-label';
      const y0 = BIRTH_YEAR + Math.floor(startCell / COLS);
      const y1 = BIRTH_YEAR + Math.floor((startCell + rows * COLS - 1) / COLS);
      label.textContent = `${y0} — ${y1}`;
      panel.appendChild(label);

      const grid = document.createElement('div');
      grid.className = 'panel-grid';
      const frag = document.createDocumentFragment();

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < COLS; c++) {
          const i = startCell + r * COLS + c;
          const cell = document.createElement('div');
          cell.className = 'month-cell';
          if (i >= ACTIVE_CELLS) {
            cell.classList.add('is-blank');
          } else {
            cell.style.animationDelay = reduceMotion ? '0ms' : `${Math.min(r * 7 + p * 80, 560)}ms`;
            const cellFrac = BIRTH_YEAR + i / COLS;
            const cellYear = Math.floor(cellFrac);
            if (Number.isFinite(BIRTH_YEAR) && cellFrac <= nowFrac) cell.classList.add('is-past');
            const evs = cellEvents.get(i);

            if (evs && evs.length) {
              cell.classList.add('is-event');
              if (evs.every(e => e.kind === 'place')) cell.classList.add('is-place');
              if (i === nowCell) cell.classList.add('is-now');
              cell.tabIndex = 0;
              cell.setAttribute('aria-label', `${evs[0].when}，${evs.map(e => e.text).join('；')}`);
              bindTip(cell, cellTip(evs), () => gotoYear(evs[0].year));
            } else if (i === nowCell) {
              cell.classList.add('is-now');
              cell.tabIndex = 0;
              cell.setAttribute('aria-label', `此刻，约 ${cellYear} 年`);
              bindTip(cell, `<b>此刻</b><small>约 ${cellYear} 年</small>`, null);
            } else {
              cell.title = `约 ${cellYear} 年`;
            }
          }
          frag.appendChild(cell);
        }
      }
      grid.appendChild(frag);
      panel.appendChild(grid);
      root.appendChild(panel);
    }
  }

  renderMatrix();
  let lastPanels = window.innerWidth >= 960 ? 3 : 2;
  let resizeTimer = null;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const next = window.innerWidth >= 960 ? 3 : 2;
      if (next !== lastPanels) { lastPanels = next; renderMatrix(); }
    }, 150);
  });

  /* ---------------- 年份时间轴 ---------------- */
  const list = $('timeline-list');
  const currentYear = now.getFullYear();
  const groups = new Map();
  for (const ev of items) {
    if (!groups.has(ev.year)) groups.set(ev.year, []);
    groups.get(ev.year).push(ev);
  }

  if (groups.size === 0) {
    const empty = document.createElement('p');
    empty.style.color = 'var(--muted)';
    empty.textContent = '还没有事件。编辑 data/events.js，按年写下愿意公开的事。';
    list.appendChild(empty);
  }

  let idx = 0;
  for (const [year, evs] of [...groups.entries()].sort((a, b) => a[0] - b[0])) {
    const sec = document.createElement('section');
    sec.className = 'year-group reveal' + (year === currentYear ? ' is-current' : '');
    sec.id = 'year-' + year;
    sec.style.transitionDelay = `${Math.min(idx++, 8) * 60}ms`;

    const col = document.createElement('div');
    col.className = 'year-col';
    const yl = document.createElement('div');
    yl.className = 'year-label';
    yl.textContent = year;
    col.appendChild(yl);

    const ul = document.createElement('ul');
    ul.className = 'event-list';
    for (const ev of evs) {
      const li = document.createElement('li');
      li.className = ev.kind === 'place' ? 'event-item is-place' : 'event-item';
      if (ev.hasMonth) {
        const m = document.createElement('span');
        m.className = 'event-month';
        m.textContent = `${ev.month} 月`;
        li.appendChild(m);
      }
      const title = document.createElement('span');
      title.className = 'event-title';
      title.textContent = ev.text;
      li.appendChild(title);
      ul.appendChild(li);
    }
    sec.append(col, ul);
    list.appendChild(sec);
  }

  if ('IntersectionObserver' in window && !reduceMotion) {
    const io = new IntersectionObserver(entries => {
      for (const e of entries) {
        if (e.isIntersecting) { e.target.classList.add('is-visible'); io.unobserve(e.target); }
      }
    }, { threshold: 0.08, rootMargin: '0px 0px -30px 0px' });
    list.querySelectorAll('.reveal').forEach(el => io.observe(el));
  } else {
    list.querySelectorAll('.reveal').forEach(el => el.classList.add('is-visible'));
  }
})();
