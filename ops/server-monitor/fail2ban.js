'use strict';

(() => {
  const status = document.getElementById('fail2ban-status');
  const active = document.getElementById('fail2ban-active');
  const history = document.getElementById('fail2ban-history');
  const timestamp = (value) => Number.isFinite(value) ?
    new Date(value * 1000).toLocaleString('zh-CN', { hour12: false }) : '未知';
  let loading = false;

  function renderRows(table, records, emptyMessage, showRemaining) {
    if (!records?.length) {
      const cell = document.createElement('td');
      cell.colSpan = showRemaining ? 4 : 3;
      cell.textContent = emptyMessage;
      const row = document.createElement('tr');
      row.append(cell);
      table.replaceChildren(row);
      return;
    }
    table.replaceChildren(...records.map((record) => {
      const row = document.createElement('tr');
      let reason = '未记录具体原因';
      if (record.reason === 'ssh_failure') {
        reason = 'SSH 登录失败触发';
        if (record.failures) reason += `（记录 ${record.failures} 次）`;
      }
      for (const value of [record.ip, reason, timestamp(record.started)]) {
        const cell = document.createElement('td');
        cell.textContent = value;
        row.append(cell);
      }
      if (showRemaining) {
        const cell = document.createElement('td');
        cell.textContent = record.permanent ? '永久' : '未知';
        if (Number.isFinite(record.expires)) cell.dataset.expires = record.expires;
        row.append(cell);
      }
      return row;
    }));
  }

  function updateCountdown() {
    const now = Date.now() / 1000;
    for (const cell of active.querySelectorAll('[data-expires]')) {
      const seconds = Math.ceil(Number(cell.dataset.expires) - now);
      cell.textContent = seconds <= 0 ? '已到期，待刷新' :
        `${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒`;
    }
  }

  async function refreshBans() {
    if (loading) return;
    loading = true;
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 8000);
    try {
      const response = await fetch('./fail2ban.json', { cache: 'no-store', signal: controller.signal });
      if (!response.ok) throw new Error('ban status unavailable');
      const data = await response.json();
      const age = Date.now() / 1000 - data.updated;
      if (!Number.isFinite(age) || age > 60 || age < -60) throw new Error('stale ban status');
      status.textContent = Array.isArray(data.active) ?
        `当前封禁 ${data.active.length} 个 IP · ${timestamp(data.updated)}` :
        'Fail2ban 当前状态不可用';
      renderRows(active, data.active, data.active ? '当前无封禁' : '无法确认当前封禁', true);
      renderRows(history, data.history, data.history ? '最近 24 小时无封禁记录' : '历史记录不可用', false);
      updateCountdown();
    } catch {
      status.textContent = '无法读取最新封禁状态';
      renderRows(active, null, '当前状态未知', true);
      renderRows(history, null, '历史记录不可用', false);
    } finally {
      clearTimeout(timeout);
      loading = false;
    }
  }

  document.getElementById('refresh').addEventListener('click', refreshBans);
  refreshBans();
  setInterval(refreshBans, 15000);
  setInterval(updateCountdown, 1000);
})();
