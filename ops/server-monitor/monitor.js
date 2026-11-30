'use strict';

const byId = (id) => document.getElementById(id);
const metrics = [['cpu', 'CPU', '#6cddff'], ['memory', '内存', '#a4f2ae'], ['disk', '磁盘', '#ffd37a']];
const localTime = (seconds) => new Date(seconds * 1000).toLocaleString('zh-CN', { hour12: false });
let snapshot = null;
let range = '24h';
let fetching = false;
let failed = false;
let security = null;

function svg(tag, attributes) {
  const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
  Object.entries(attributes).forEach(([key, value]) => el.setAttribute(key, value));
  return el;
}

function chart() {
  if (!snapshot) return;
  const { from, to, rows, bucket } = snapshot.history[range];
  const el = byId('chart');
  el.replaceChildren();
  byId('from').textContent = localTime(from);
  byId('to').textContent = localTime(to);
  byId('legend').replaceChildren(...metrics.map(([, name, color]) => {
    const span = document.createElement('span');
    span.style.color = color;
    span.textContent = '● ' + name;
    return span;
  }));
  for (const percent of [0, 25, 50, 75, 100]) {
    const y = 210 - 2 * percent;
    el.append(svg('path', {d: 'M48 ' + y + 'H736', stroke: '#40536b'}));
    const label = svg('text', {x: 0, y: y + 4, fill: '#aebfd3', 'font-size': 13});
    label.textContent = percent + '%';
    el.append(label);
  }
  metrics.forEach(([, , color], index) => {
    let last = null;
    for (const row of rows) {
      const [ts] = row;
      const value = row[index + 1];
      if (!Number.isFinite(value)) { last = null; continue; }
      const x = 48 + 688 * (ts - from) / (to - from);
      const y = 210 - 2 * value;
      if (last && ts - last.ts <= Math.max(bucket, 90)) {
        el.append(svg('line', { x1: last.x, y1: last.y, x2: x, y2: y, stroke: color, 'stroke-width': 2 }));
      }
      el.append(svg('circle', { cx: x, cy: y, r: 2, fill: color }));
      last = { ts, x, y };
    }
  });
}

function securityRows() {
  if (!security) return;
  const query = byId('security-query').value.trim().toLowerCase();
  const category = byId('security-category').value;
  const visible = rows => rows.filter(row => (!category || row[2].split('、').includes(category)) &&
    (!query || row.some(value => String(value).toLowerCase().includes(query))));
  const sources = visible(security.sources);
  const events = visible(security.events);
  byId('security-count').textContent = `命中 ${sources.length} 个来源、${events.length} 条最近事件（报告摘录）`;
  for (const [id, rows, columns] of [['sources', sources, 4], ['events', events, 5]]) {
    byId(id).replaceChildren(...(rows.length ? rows : [['没有匹配记录']]).map(row => {
      const tr = document.createElement('tr');
      for (const value of row) {
        const td = document.createElement('td');
        if (!rows.length) td.colSpan = columns;
        td.textContent = value;
        tr.append(td);
      }
      return tr;
    }));
  }
}

function renderSecurity(fresh) {
  const data = snapshot?.security;
  const age = data?.updated ? Date.now() / 1000 - data.updated : Infinity;
  security = fresh && data?.state === 'ok' && age <= 180 && age >= -60 ? data : null;
  byId('security-detail').hidden = !security;
  byId('security-state').textContent = security ? '报告更新于 ' + localTime(data.updated) :
    data?.state === 'not_configured' ? '尚未接入现有安全报告。' : '安全报告不可用或已过期，请查看原始报告。';
  if (!security) return;
  const select = byId('security-category');
  const selected = select.value;
  const categories = [...new Set([...security.sources, ...security.events].flatMap(row => row[2].split('、')).filter(Boolean))].sort();
  select.replaceChildren(new Option('全部', ''), ...categories.map(value => new Option(value, value)));
  if (categories.includes(selected)) select.value = selected;
  const counts = new Map();
  for (const row of security.events) {
    for (const category of new Set(row[2].split('、').filter(Boolean))) {
      counts.set(category, (counts.get(category) || 0) + 1);
    }
  }
  byId('category-summary').replaceChildren(...[...counts].sort((a, b) => b[1] - a[1]).slice(0, 4).map(([category, count]) => {
    const button = document.createElement('button');
    button.textContent = category + ' · ' + count;
    button.addEventListener('click', () => {
      select.value = select.value === category ? '' : category;
      securityRows();
      select.focus();
    });
    return button;
  }));
  securityRows();
}

function render() {
  const status = byId('status');
  const age = snapshot ? Date.now() / 1000 - snapshot.updated : Infinity;
  const fresh = !failed && age <= 150 && age >= -60;
  status.dataset.level = fresh ? '' : 'warning';
  status.textContent = fresh ? '采集正常 · ' + localTime(snapshot.updated) :
    snapshot ? '数据可能已过期 · 上次采集 ' + localTime(snapshot.updated) : '无法获取采集数据';
  for (const [key] of metrics) {
    const value = snapshot?.current[key];
    const level = fresh ? snapshot.alerts[key] : null;
    byId(key).textContent = fresh && Number.isFinite(value) ? value + '%' : '—';
    byId(key + '-alert').dataset.level = level || '';
    byId(key + '-alert').textContent = level ? (level === 'critical' ? '严重' : '预警') + ' · 连续 3 次超阈值' : '';
  }
  byId('load').textContent = fresh ? snapshot.current.load : '—';
  byId('uptime').textContent = fresh ? '运行 ' + Math.floor(snapshot.current.uptime / 86400) +
    ' 天 ' + Math.floor(snapshot.current.uptime % 86400 / 3600) + ' 小时' : '';
  const services = fresh ? snapshot.services : [];
  byId('services').replaceChildren(...(services.length ? services : [{name: fresh ? '未配置端口探测' : '当前探测状态未知'}]).map((service) => {
    const li = document.createElement('li');
    const label = document.createElement('span');
    const state = document.createElement('span');
    label.textContent = service.name;
    state.textContent = service.up === true ? '可连接 · ' + service.ms + ' ms' : service.up === false ? '连接失败' : '';
    state.dataset.level = service.up === false ? 'critical' : '';
    li.append(label, state);
    return li;
  }));
  chart();
  renderSecurity(fresh);
}

async function refresh() {
  if (fetching) return;
  fetching = true;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 8000);
  try {
    const response = await fetch('./snapshot.json', { cache: 'no-store', signal: controller.signal });
    if (!response.ok) throw new Error('snapshot unavailable');
    const data = await response.json();
    if (!Number.isFinite(data.updated) || !data.current || !data.alerts ||
        !Array.isArray(data.services) || !['1h', '24h', '7d'].every(key => Array.isArray(data.history?.[key]?.rows))) {
      throw new Error('invalid snapshot');
    }
    snapshot = data;
    failed = false;
  } catch {
    failed = true;
  } finally {
    clearTimeout(timeout);
    fetching = false;
    render();
  }
}

byId('refresh').addEventListener('click', refresh);
byId('security-query').addEventListener('input', securityRows);
byId('security-category').addEventListener('change', securityRows);
document.querySelectorAll('[data-window]').forEach(button => button.addEventListener('click', () => {
  range = button.dataset.window;
  document.querySelectorAll('[data-window]').forEach(item => item.setAttribute('aria-pressed', String(item === button)));
  chart();
}));
refresh();
setInterval(refresh, 30000);
