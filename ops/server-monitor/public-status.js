'use strict';

const state = document.getElementById('blog-status');
const checked = document.getElementById('blog-checked');
const labels = {
  available: '运行正常',
  unavailable: '服务异常',
};
const categories = ['web', 'login', 'ports'];
const trendChart = document.getElementById('trend-chart');
const trendCategory = document.getElementById('trend-category');
const number = new Intl.NumberFormat('zh-CN');
const hour = new Intl.DateTimeFormat('zh-CN', {timeZone: 'Asia/Shanghai', hour: '2-digit', hourCycle: 'h23'});
const slot = new Intl.DateTimeFormat('zh-CN', {
  timeZone: 'Asia/Shanghai', month: 'numeric', day: 'numeric', hour: '2-digit', minute: '2-digit', hourCycle: 'h23',
});
let hourly = null;
let selectedHour = null;
let recent = null;
const recentCategory = document.getElementById('recent-category');
const eventTypes = {
  web: '网页探测', injection: '注入探测', login: '登录相关', port: '端口探测',
};
const eventResults = {
  auth_failed: '认证失败', denied: 'HTTP 拒绝访问', rate_limited: 'HTTP 限流',
  not_found: '资源未找到', server_error: 'HTTP 服务错误', client_error: 'HTTP 请求错误',
  redirected: 'HTTP 重定向', responded: 'HTTP 已响应', observed: '已记录，处置未知',
};

function renderRecent() {
  if (!recentCategory) return;
  const table = document.getElementById('recent-rows');
  const notice = document.getElementById('recent-state');
  const category = recentCategory.value;
  const rows = Array.isArray(recent) ? recent.filter(([time, kind, result, count]) =>
    Number.isSafeInteger(time) && Object.hasOwn(eventTypes, kind) && Object.hasOwn(eventResults, result) &&
    Number.isSafeInteger(count) && count > 0 && (category === 'all' || category === kind)) : [];
  notice.textContent = !Array.isArray(recent) ? '暂未获取到最新的异常记录' :
    rows.length ? `显示 ${number.format(rows.length)} 组记录` : '没有符合筛选条件的记录';
  table.replaceChildren(...rows.map(([time, kind, result, count]) => {
    const row = document.createElement('tr');
    for (const value of [slot.format(time * 1000), eventTypes[kind], eventResults[result], number.format(count)]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      row.append(cell);
    }
    return row;
  }));
}

function period(row) {
  const start = Math.max(hourly.from, row[0]);
  const end = Math.min(hourly.to, row[0] + 3600);
  return slot.format(start * 1000) + ' – ' + slot.format(end * 1000);
}

function showHour(row) {
  selectedHour = row[0];
  for (const button of trendChart.querySelectorAll('button')) {
    button.setAttribute('aria-pressed', String(Number(button.dataset.hour) === selectedHour));
  }
  document.getElementById('trend-detail').textContent =
    `${period(row)} · 网页 ${number.format(row[1])} · 登录 ${number.format(row[2])} · 端口 ${number.format(row[3])}`;
}

function renderTrend() {
  const notice = document.getElementById('trend-state');
  const records = document.getElementById('trend-records');
  if (!hourly?.rows?.length) {
    notice.textContent = '暂未获取到最新的按小时统计';
    trendChart.replaceChildren();
    document.getElementById('trend-detail').textContent = '';
    document.getElementById('trend-rows').replaceChildren();
    records.hidden = true;
    return;
  }
  records.hidden = false;
  const group = categories.indexOf(trendCategory.value) + 1;
  const count = row => group ? row[group] : row[1] + row[2] + row[3];
  const peak = hourly.rows.reduce((highest, row) => count(row) > count(highest) ? row : highest);
  const max = count(peak);
  notice.textContent = max ? `高峰 ${period(peak)} · ${number.format(max)} 条` : '所选类别在这段时间内无记录';
  const existing = trendChart.contains(document.activeElement) ? document.activeElement.dataset.hour : null;
  trendChart.replaceChildren(...hourly.rows.map((row, index) => {
    const button = document.createElement('button');
    button.type = 'button';
    button.dataset.hour = row[0];
    button.setAttribute('aria-label', `${period(row)}，${number.format(count(row))} 条`);
    button.title = button.getAttribute('aria-label');
    const track = document.createElement('span');
    track.className = 'bar-track';
    const bar = document.createElement('span');
    bar.className = 'bar-fill';
    bar.style.setProperty('--bar-height', (max ? 100 * count(row) / max : 0) + '%');
    track.append(bar);
    const label = document.createElement('span');
    label.className = 'bar-label';
    label.textContent = index % 4 === 0 || index === hourly.rows.length - 1 ? hour.format(row[0] * 1000) : '';
    button.append(track, label);
    button.addEventListener('click', () => showHour(row));
    return button;
  }));
  const selected = hourly.rows.find(row => row[0] === selectedHour) || hourly.rows.at(-1);
  showHour(selected);
  if (existing) trendChart.querySelector(`[data-hour="${existing}"]`)?.focus({preventScroll: true});
  document.getElementById('trend-rows').replaceChildren(...[...hourly.rows].reverse().map(row => {
    const tr = document.createElement('tr');
    for (const value of [period(row), ...row.slice(1).map(value => number.format(value))]) {
      const cell = document.createElement('td');
      cell.textContent = value;
      tr.append(cell);
    }
    return tr;
  }));
}

function renderAbnormal(counts) {
  const available = counts && categories.every(key =>
    Number.isSafeInteger(counts[key]) && counts[key] >= 0);
  for (const key of categories) {
    document.getElementById('abnormal-' + key).textContent =
      available ? counts[key].toLocaleString('zh-CN') : '—';
  }
  document.getElementById('abnormal-note').textContent =
    available ? '按安全观察台的规则统计' : '暂未获取到最新的异常访问统计';
}

async function refresh() {
  try {
    const response = await fetch('/status.json', {cache: 'no-store', signal: AbortSignal.timeout(5000)});
    if (!response.ok) throw new Error('status unavailable');
    const data = await response.json();
    const age = Date.now() / 1000 - data.updated;
    if (!Number.isFinite(age) || age < -60 || age > 150 || !Object.hasOwn(labels, data.blog)) {
      throw new Error('invalid or stale status');
    }
    state.textContent = labels[data.blog];
    state.dataset.level = data.blog === 'available' ? '' : 'warning';
    checked.textContent = '最近检查 ' + new Date(data.updated * 1000).toLocaleString('zh-CN', {hour12: false});
    renderAbnormal(data.abnormal);
    hourly = data.hourly;
    renderTrend();
    recent = data.recent;
    renderRecent();
  } catch {
    state.textContent = '状态未知';
    state.dataset.level = 'warning';
    checked.textContent = '暂未获取到最新的博客首页检查结果';
    renderAbnormal(null);
    hourly = null;
    renderTrend();
    recent = null;
    renderRecent();
  }
}

trendCategory.addEventListener('change', renderTrend);
recentCategory?.addEventListener('change', renderRecent);
refresh();
setInterval(refresh, 30000);
