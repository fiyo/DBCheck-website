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

  function parseDate(str) {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(str || '').trim());
    if (!m) return null;
    const d = new Date(+m[1], +m[2] - 1, +m[3]);
    if (d.getFullYear() !== +m[1] || d.getMonth() !== +m[2] - 1 || d.getDate() !== +m[3]) return null;
    return d;
  }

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
  const ratio = Number.isFinite(BIRTH_YEAR)
    ? clamp((yearFraction(now) - BIRTH_YEAR) / HORIZON, 0, 1) : 0;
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

  // 事件按日期规整（仅公开日期，不推算个人天数）
  const items = EVENTS.map(e => {
    const d = parseDate(e.date);
    return d ? {
      date: e.date,
      year: d.getFullYear(),
      yr: yearFraction(d),
      title: e.title || '',
      note: e.note || ''
    } : null;
  }).filter(Boolean).sort((a, b) => a.date.localeCompare(b.date));

  /* ---------------- SVG 刻度尺（按年映射） ---------------- */
  const svg = $('ruler');
  const W = 1200, H = 112, PAD = 20, Y = 62;
  const span = W - PAD * 2;
  const xOfYear = yr => PAD + clamp((yr - BIRTH_YEAR) / HORIZON, 0, 1) * span;

  svg.appendChild(svgEl('line', { x1: PAD, y1: Y, x2: W - PAD, y2: Y, class: 'ruler-track' }));

  const progressLen = Number.isFinite(BIRTH_YEAR) ? Math.max(0, xOfYear(yearFraction(now)) - PAD) : 0;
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

    const nx = xOfYear(yearFraction(now));
    svg.appendChild(svgEl('line', { x1: nx, y1: 20, x2: nx, y2: Y + 16, class: 'ruler-now-line' }));
    svg.appendChild(svgEl('circle', { cx: nx, cy: Y, r: 10, class: 'ruler-now-halo' }));
    svg.appendChild(svgEl('circle', { cx: nx, cy: Y, r: 4, class: 'ruler-now-dot' }));
  }

  const tooltip = $('tooltip');
  function placeTip(x, y) {
    const half = tooltip.offsetWidth / 2;
    tooltip.style.left = Math.max(half + 12, Math.min(window.innerWidth - half - 12, x)) + 'px';
    tooltip.style.top = Math.max(56, y) + 'px';
  }
  function showTooltip(html, x, y) {
    tooltip.innerHTML = html;
    tooltip.hidden = false;
    placeTip(x, y);
  }
  function hideTooltip() { tooltip.hidden = true; }

  for (const ev of items) {
    if (!Number.isFinite(BIRTH_YEAR) || ev.yr < BIRTH_YEAR || ev.yr > BIRTH_YEAR + HORIZON) continue;
    const cx = xOfYear(ev.yr);
    const dot = svgEl('circle', { cx, cy: Y, r: 4.5, class: 'ruler-event', tabindex: '0',
      'aria-label': `${ev.date}，${ev.title}` });
    const tip = () => `<b>${escapeHtml(ev.title)}</b><small>${ev.date}</small>`;
    const goto = () => {
      const target = $('year-' + ev.year);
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
    empty.textContent = '还没有事件。编辑 data/events.js，写下第一件值得记住的事。';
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
      li.className = 'event-item';
      const title = document.createElement('span');
      title.className = 'event-title';
      title.textContent = ev.title;
      const date = document.createElement('span');
      date.className = 'event-day';
      date.textContent = ev.date;
      li.append(title, date);
      if (ev.note) {
        const note = document.createElement('p');
        note.className = 'event-note';
        note.textContent = ev.note;
        li.appendChild(note);
      }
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
