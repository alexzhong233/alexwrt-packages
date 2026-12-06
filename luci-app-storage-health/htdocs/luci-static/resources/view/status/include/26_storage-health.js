'use strict';
'require baseclass';
'require fs';

var INFO_BIN = '/usr/libexec/storage-health-info';

var CSS = `
.sh-ov {
  --shov-text: var(--text, #172033);
  --shov-muted: var(--text-muted, #68738a);
  --shov-hairline: var(--hairline, rgba(23, 32, 51, .12));
  --shov-surface: var(--surface, rgba(255, 255, 255, .9));
  --shov-sunken: var(--surface-sunken, rgba(241, 245, 251, .82));
  --shov-brand: var(--brand, #4b78ef);
  --shov-good: #138a63;
  --shov-warn: #c27a08;
  --shov-bad: #cf4654;
  color: var(--shov-text);
  font-size: 12px;
  line-height: 1.5;
}

.sh-ov * {
  box-sizing: border-box;
}

.sh-ov h4,
.sh-ov p {
  margin: 0;
  color: inherit;
}

.sh-ov-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1.25fr);
  gap: 12px;
}

.sh-ov-panel {
  min-width: 0;
  padding: 14px;
  border: 1px solid var(--shov-hairline);
  border-radius: 16px;
  background: var(--shov-surface);
}

body[data-bg] .sh-ov-panel {
  background: color-mix(in srgb, var(--surface) var(--main-bg-alpha, 67%), transparent);
  -webkit-backdrop-filter: blur(var(--main-bg-blur, 16px));
  backdrop-filter: blur(var(--main-bg-blur, 16px));
}

.sh-ov-panel-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 10px;
  margin-bottom: 10px;
}

.sh-ov-panel-head h4 {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 12px;
  font-weight: 750;
  letter-spacing: .035em;
}

.sh-ov-panel-head h4::before {
  content: "";
  width: 4px;
  height: 13px;
  border-radius: 999px;
  background: var(--shov-brand);
}

.sh-ov-panel-head p {
  margin-top: 2px;
  color: var(--shov-muted);
  font-size: 10px;
}

.sh-ov-count {
  flex: 0 0 auto;
  min-width: 24px;
  padding: 2px 7px;
  border: 1px solid var(--shov-hairline);
  border-radius: 999px;
  color: var(--shov-muted);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  text-align: center;
}

.sh-ov-list {
  display: grid;
  gap: 8px;
}

.sh-ov-device {
  display: grid;
  gap: 8px;
  min-width: 0;
  padding: 10px;
  border: 1px solid color-mix(in srgb, var(--shov-hairline) 74%, transparent);
  border-radius: 12px;
  background: var(--shov-sunken);
}

.sh-ov-line {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 9px;
  min-width: 0;
}

.sh-ov-name {
  min-width: 0;
}

.sh-ov-name strong {
  display: block;
  overflow: hidden;
  color: var(--shov-text);
  font-size: 11px;
  font-weight: 680;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sh-ov-name span {
  display: block;
  overflow: hidden;
  margin-top: 1px;
  color: var(--shov-muted);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sh-ov-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: 0 0 auto;
  min-height: 20px;
  padding: 2px 7px;
  border: 1px solid transparent;
  border-radius: 999px;
  background: rgba(104, 115, 138, .1);
  color: var(--shov-muted);
  font-size: 9px;
  font-weight: 800;
  letter-spacing: .035em;
  white-space: nowrap;
}

.sh-ov-badge.good {
  border-color: rgba(19, 138, 99, .18);
  background: rgba(19, 138, 99, .12);
  color: var(--shov-good);
}

.sh-ov-badge.warn {
  border-color: rgba(194, 122, 8, .2);
  background: rgba(194, 122, 8, .13);
  color: var(--shov-warn);
}

.sh-ov-badge.bad {
  border-color: rgba(207, 70, 84, .18);
  background: rgba(207, 70, 84, .12);
  color: var(--shov-bad);
}

.sh-ov-badge.muted {
  color: var(--shov-muted);
}

.sh-ov-eol {
  display: grid;
  gap: 4px;
}

.sh-ov-eol-head,
.sh-ov-life-head,
.sh-ov-disk-value {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
  color: var(--shov-muted);
  font-size: 9px;
}

.sh-ov-eol-head strong,
.sh-ov-life-head strong {
  color: var(--shov-text);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
}

.sh-ov-bar {
  overflow: hidden;
  height: 5px;
  border-radius: 999px;
  background: rgba(127, 140, 165, .16);
}

.sh-ov-bar > span {
  display: block;
  width: 0;
  height: 100%;
  border-radius: inherit;
  background: var(--tone, var(--shov-brand));
}

.sh-ov-good { --tone: var(--shov-good); }
.sh-ov-warn { --tone: var(--shov-warn); }
.sh-ov-bad { --tone: var(--shov-bad); }
.sh-ov-muted { --tone: var(--shov-muted); }

.sh-ov-life {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 7px;
}

.sh-ov-life > div {
  display: grid;
  gap: 4px;
  min-width: 0;
}

.sh-ov-disk-metrics {
  display: grid;
  grid-template-columns: minmax(0, 1.45fr) minmax(0, .8fr) minmax(0, .8fr);
  gap: 7px;
}

.sh-ov-disk-metric {
  display: grid;
  gap: 3px;
  min-width: 0;
  padding: 7px 8px;
  border: 1px solid color-mix(in srgb, var(--shov-hairline) 70%, transparent);
  border-radius: 9px;
  background: var(--shov-surface);
}

.sh-ov-disk-metric > span {
  overflow: hidden;
  color: var(--shov-muted);
  font-size: 8px;
  font-weight: 750;
  letter-spacing: .045em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.sh-ov-disk-metric > strong {
  overflow: hidden;
  color: var(--shov-text);
  font-size: 10px;
  font-variant-numeric: tabular-nums;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sh-ov-disk-value {
  margin-top: 1px;
}

.sh-ov-disk-value strong {
  color: var(--shov-text);
}

.sh-ov-empty {
  padding: 16px 10px;
  border: 1px dashed var(--shov-hairline);
  border-radius: 11px;
  color: var(--shov-muted);
  font-size: 10px;
  text-align: center;
}

.sh-ov-footer {
  display: flex;
  justify-content: flex-end;
  margin-top: 11px;
}

.sh-ov-link {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 30px;
  padding: 5px 11px;
  border: 1px solid color-mix(in srgb, var(--shov-brand) 24%, var(--shov-hairline));
  border-radius: 999px;
  background: color-mix(in srgb, var(--shov-brand) 8%, transparent);
  color: var(--shov-brand);
  font-size: 10px;
  font-weight: 750;
  text-decoration: none;
}

.sh-ov-link:hover {
  background: color-mix(in srgb, var(--shov-brand) 14%, transparent);
  text-decoration: none;
}

.sh-ov-error {
  padding: 12px;
  border: 1px solid rgba(207, 70, 84, .2);
  border-radius: 12px;
  background: rgba(207, 70, 84, .08);
  color: var(--shov-bad);
  font-size: 10px;
}

@media (prefers-color-scheme: dark) {
  .sh-ov {
    --shov-text: var(--text, #e9eff9);
    --shov-muted: var(--text-muted, #9aa7bc);
    --shov-hairline: var(--hairline, rgba(255, 255, 255, .12));
    --shov-surface: var(--surface, rgba(19, 26, 40, .86));
    --shov-sunken: var(--surface-sunken, rgba(10, 16, 28, .58));
    --shov-good: #45cf99;
    --shov-warn: #f1b455;
    --shov-bad: #ff7f8b;
  }
}

@media (max-width: 900px) {
  .sh-ov-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 520px) {
  .sh-ov-panel {
    padding: 11px;
  }

  .sh-ov-disk-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .sh-ov-disk-metric:first-child {
    grid-column: 1 / -1;
  }
}
`;

function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

function asArray(value) {
  return Array.isArray(value) ? value : [];
}

function num(value) {
  var text;
  var number;

  if (typeof value === 'number')
    return isFinite(value) ? value : null;

  if (typeof value !== 'string')
    return null;

  text = value.trim();

  if (!text)
    return null;

  if (/^[-+]?0x[0-9a-f]+$/i.test(text)) {
    var negative = text.charAt(0) === '-';
    number = parseInt(text.replace(/^[-+]?0x/i, ''), 16);
    return negative ? -number : number;
  }

  text = text.replace(/,/g, '').replace(/%$/, '');
  number = Number(text);

  return isFinite(number) ? number : null;
}

function truthy(value) {
  var text;

  if (value === true || value === 1)
    return true;

  if (value === false || value === 0)
    return false;

  if (value === null || value === undefined || value === '')
    return null;

  text = String(value).trim();

  if (/^(1|true|yes|on|enabled|supported|available|pass(ed)?)$/i.test(text))
    return true;

  if (/^(0|false|no|off|disabled|unsupported|unavailable|n\/a)$/i.test(text))
    return false;

  return null;
}

function display(value, fallback) {
  if (value === null || value === undefined || value === '')
    return fallback === undefined ? '—' : fallback;

  return String(value);
}

function esc(value) {
  return display(value, '').replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function formatInt(value) {
  var number = num(value);

  if (number === null)
    return '—';

  return String(Math.round(number)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');
}

function formatBytes(value) {
  var bytes = num(value);
  var units = [ 'B', 'KiB', 'MiB', 'GiB', 'TiB', 'PiB' ];
  var index = 0;
  var amount;
  var precision;

  if (bytes === null)
    return '—';

  amount = Math.abs(bytes);

  while (amount >= 1024 && index < units.length - 1) {
    amount /= 1024;
    index++;
  }

  if (index === 0)
    return formatInt(bytes) + ' ' + units[index];

  precision = amount >= 100 ? 0 : (amount >= 10 ? 1 : 2);
  return String(Number(amount.toFixed(precision))) + ' ' + units[index];
}

function formatPercent(value) {
  var number = num(value);
  var rounded;

  if (number === null)
    return '—';

  rounded = Math.round(clamp(number, 0, 100) * 10) / 10;
  return (rounded % 1 === 0 ? rounded.toFixed(0) : rounded.toFixed(1)) + '%';
}

function formatHours(value) {
  var hours = num(value);

  if (hours === null)
    return '—';

  return formatInt(hours) + ' h';
}

function formatTemperature(value) {
  var temperature = num(value);

  if (temperature === null)
    return '—';

  return Math.round(temperature) + ' °C';
}

function parseInfo(result) {
  var text;
  var start;
  var end;

  if (result && result.code !== null && result.code !== undefined && Number(result.code) !== 0) {
    text = result.stderr ? String(result.stderr).trim() : '';
    throw new Error(text || _('存储健康脚本执行失败'));
  }

  text = result && result.stdout !== null && result.stdout !== undefined ? String(result.stdout) : '';

  if (!text && typeof result === 'string')
    text = result;

  text = text.trim();

  if (!text)
    throw new Error(_('存储健康脚本未返回数据'));

  try {
    return JSON.parse(text);
  }
  catch (error) {
    start = text.indexOf('{');
    end = text.lastIndexOf('}');

    if (start >= 0 && end > start) {
      try {
        return JSON.parse(text.slice(start, end + 1));
      }
      catch (ignored) {
        throw new Error(_('无法解析存储健康数据'));
      }
    }

    throw new Error(_('无法解析存储健康数据'));
  }
}

function loadInfo() {
  return fs.exec(INFO_BIN).then(parseInfo).catch(function(error) {
    return { __error: error && error.message ? error.message : String(error) };
  });
}

function normalizeData(input) {
  var data = isObject(input) ? input : {};

  return {
    timestamp: data.timestamp,
    uptime_sec: data.uptime_sec,
    emmc: asArray(data.emmc).filter(isObject),
    disks: asArray(data.disks).filter(isObject)
  };
}

function decodePreEol(value) {
  var number = num(value);
  var text = value === null || value === undefined ? '' : String(value).trim().toLowerCase();

  if (number === null) {
    if (text.indexOf('urgent') >= 0 || text.indexOf('critical') >= 0)
      number = 3;
    else if (text.indexOf('warn') >= 0)
      number = 2;
    else if (text.indexOf('normal') >= 0 || text.indexOf('ok') >= 0 || text.indexOf('pass') >= 0)
      number = 1;
  }

  if (number === 1)
    return { tone: 'good', label: _('正常'), fill: 34 };

  if (number === 2)
    return { tone: 'warn', label: _('预警'), fill: 67 };

  if (number === 3)
    return { tone: 'bad', label: _('紧急'), fill: 100 };

  return { tone: 'muted', label: _('未知'), fill: 0 };
}

function decodeLife(value) {
  var text = value === null || value === undefined ? '' : String(value).trim();
  var number = num(value);
  var percent = null;

  if (number === null)
    return { percent: null, label: '—', tone: 'muted' };

  if (/%$/.test(text))
    percent = clamp(number, 0, 100);
  else if (number === 11)
    percent = 95;
  else if (number >= 1 && number <= 10)
    percent = number * 10;
  else if (number > 0 && number < 1)
    percent = number * 100;
  else if (number > 11)
    percent = clamp(number, 0, 100);

  if (percent === null)
    return { percent: null, label: '—', tone: 'muted' };

  return {
    percent: percent,
    label: number === 11 ? '>90%' : formatPercent(percent),
    tone: percent >= 90 ? 'bad' : (percent >= 70 ? 'warn' : 'good')
  };
}

function decodeRemaining(value) {
  var number = num(value);

  if (number === null)
    return null;

  if (number > 0 && number < 1)
    number *= 100;

  return clamp(number, 0, 100);
}

function diskLifeApplicable(item) {
  var isSsd = truthy(item && item.is_ssd);
  var rotational = truthy(item && item.rotational);

  if (isSsd === false)
    return false;

  if (isSsd === null && rotational === true)
    return false;

  return true;
}

function hasLifeIndicator(item) {
  var raw = item && item.raw_smart;
  var text = '';

  if (typeof raw === 'string')
    text = raw;
  else if (raw !== null && raw !== undefined) {
    try {
      text = JSON.stringify(raw);
    }
    catch (ignored) {
      text = String(raw);
    }
  }

  return (/percent_lifetime_remain|ssd_life_left|media_wearout_indicator|wear_leveling_count|percentage used|remaining life|life left/i).test(text);
}

function diskRemainingLife(item) {
  var state;
  var remaining;

  if (!smartAvailable(item) || !diskLifeApplicable(item))
    return null;

  state = smartState(item);
  remaining = decodeRemaining(item && item.remaining_life_pct);

  if (remaining === 0 && state.label !== 'FAILED' && !hasLifeIndicator(item))
    return null;

  return remaining;
}

function diskTemperature(item) {
  var temperature = num(item && item.temp_c);

  if (!smartAvailable(item) || temperature === null || temperature === 0)
    return null;

  return temperature;
}

function smartAvailable(item) {
  var available = truthy(item && item.smart_available);
  var health = item && item.smart_health;

  if (available !== null)
    return available;

  if (health !== null && health !== undefined && String(health).trim() !== '')
    return true;

  return decodeRemaining(item && item.remaining_life_pct) !== null ||
    num(item && item.temp_c) !== null ||
    num(item && item.power_on_hours) !== null;
}

function smartState(item) {
  var available = smartAvailable(item);
  var raw = item && item.smart_health;
  var text = raw === null || raw === undefined ? '' : String(raw).trim().toLowerCase();

  if (raw === true)
    return { tone: 'good', label: 'PASSED' };

  if (raw === false)
    return { tone: 'bad', label: 'FAILED' };

  if (text.indexOf('fail') >= 0 || text === 'bad' || text === '0')
    return { tone: 'bad', label: 'FAILED' };

  if (text.indexOf('pass') >= 0 || text.indexOf('good') >= 0 || text === 'ok' || text === '1')
    return { tone: 'good', label: 'PASSED' };

  if (!available)
    return { tone: 'muted', label: _('SMART 不可用') };

  return { tone: 'warn', label: _('未知') };
}

function emmcName(item) {
  return display(item && (item.name || item.device), _('eMMC'));
}

function diskName(item) {
  return display(item && (item.model || diskDeviceLabel(item)), _('存储设备'));
}

function diskDeviceLabel(item) {
  var device = item && item.device;

  if (device === null || device === undefined || device === '')
    return '—';

  device = String(device);
  return device.indexOf('/dev/') === 0 ? device : '/dev/' + device;
}

function barHtml(percent, tone) {
  return '<div class="sh-ov-bar sh-ov-' + esc(tone) + '"><span style="width:' +
    (percent === null ? '0' : clamp(percent, 0, 100).toFixed(1)) + '%"></span></div>';
}

function renderEmmc(item) {
  var preEol = decodePreEol(item.pre_eol);
  var lifeA = decodeLife(item.life_a);
  var lifeB = decodeLife(item.life_b);
  var subtitle = [ item.device, formatBytes(item.size_bytes) ]
    .filter(function(part) { return part !== null && part !== undefined && part !== '' && part !== '—'; })
    .join(' · ');

  return '<div class="sh-ov-device">' +
    '<div class="sh-ov-line"><div class="sh-ov-name"><strong>' + esc(emmcName(item)) + '</strong>' +
    '<span>' + esc(subtitle || _('eMMC 设备')) + '</span></div>' +
    '<span class="sh-ov-badge ' + esc(preEol.tone) + '">Pre-EOL ' + esc(preEol.label) + '</span></div>' +
    '<div class="sh-ov-eol"><div class="sh-ov-eol-head"><span>Pre-EOL</span><strong>' +
    esc(preEol.label) + '</strong></div>' + barHtml(preEol.fill, preEol.tone) + '</div>' +
    '<div class="sh-ov-life">' +
    '<div><div class="sh-ov-life-head"><span>Type A</span><strong>' + esc(lifeA.label) + '</strong></div>' +
    barHtml(lifeA.percent, lifeA.tone) + '</div>' +
    '<div><div class="sh-ov-life-head"><span>Type B</span><strong>' + esc(lifeB.label) + '</strong></div>' +
    barHtml(lifeB.percent, lifeB.tone) + '</div>' +
    '</div></div>';
}

function renderDisk(item) {
  var state = smartState(item);
  var remaining = diskRemainingLife(item);
  var powerHours = smartAvailable(item) ? item.power_on_hours : null;
  var temperature = diskTemperature(item);
  var lifeTone = remaining === null ? 'muted' : (remaining <= 10 ? 'bad' : (remaining <= 30 ? 'warn' : 'good'));
  var subtitle = [ diskDeviceLabel(item), item.transport, formatBytes(item.size_bytes) ]
    .filter(function(part) { return part !== null && part !== undefined && part !== '' && part !== '—'; })
    .join(' · ');

  return '<div class="sh-ov-device">' +
    '<div class="sh-ov-line"><div class="sh-ov-name"><strong>' + esc(diskName(item)) + '</strong>' +
    '<span>' + esc(subtitle || _('SMART 存储设备')) + '</span></div>' +
    '<span class="sh-ov-badge ' + esc(state.tone) + '">' + esc(state.label) + '</span></div>' +
    '<div class="sh-ov-disk-metrics">' +
    '<div class="sh-ov-disk-metric sh-ov-' + esc(lifeTone) + '"><span>' + _('剩余寿命') + '</span>' +
    '<strong>' + formatPercent(remaining) + '</strong>' +
    '<div class="sh-ov-disk-value"><span>' + _('厂商估算') + '</span></div>' +
    barHtml(remaining, lifeTone) + '</div>' +
    '<div class="sh-ov-disk-metric"><span>' + _('通电时间') + '</span><strong>' +
    esc(formatHours(powerHours)) + '</strong></div>' +
    '<div class="sh-ov-disk-metric"><span>' + _('温度') + '</span><strong>' +
    esc(formatTemperature(temperature)) + '</strong></div>' +
    '</div></div>';
}

function renderError(message) {
  return '<div class="sh-ov-error">' + _('无法读取存储健康数据：') + esc(message || _('未知错误')) + '</div>';
}

function renderWidget(rawData) {
  var data = rawData && rawData.__error ? null : normalizeData(rawData);
  var emmc = data ? data.emmc : [];
  var disks = data ? data.disks : [];
  var emmcHtml;
  var diskHtml;

  if (!data)
    return renderError(rawData && rawData.__error) +
      '<div class="sh-ov-footer"><a class="sh-ov-link" href="' +
      esc(L.url('admin/status/storage-health')) + '">' + _('查看存储健康详情') + ' →</a></div>';

  emmcHtml = emmc.length ? emmc.map(renderEmmc).join('') :
    '<div class="sh-ov-empty">' + _('未检测到内置 eMMC 设备') + '</div>';

  diskHtml = disks.length ? disks.map(renderDisk).join('') :
    '<div class="sh-ov-empty">' + _('未检测到外接硬盘或 USB 存储') + '</div>';

  return '<div class="sh-ov-grid">' +
    '<section class="sh-ov-panel"><div class="sh-ov-panel-head"><div>' +
    '<h4>' + _('内置 eMMC') + '</h4><p>' + _('Pre-EOL 与寿命消耗') + '</p></div>' +
    '<span class="sh-ov-count">' + emmc.length + '</span></div>' +
    '<div class="sh-ov-list">' + emmcHtml + '</div></section>' +
    '<section class="sh-ov-panel"><div class="sh-ov-panel-head"><div>' +
    '<h4>' + _('外接硬盘 / USB') + '</h4><p>' + _('SMART、寿命与温度') + '</p></div>' +
    '<span class="sh-ov-count">' + disks.length + '</span></div>' +
    '<div class="sh-ov-list">' + diskHtml + '</div></section>' +
    '</div>' +
    '<div class="sh-ov-footer"><a class="sh-ov-link" href="' +
    esc(L.url('admin/status/storage-health')) + '">' + _('查看存储健康详情') + ' →</a></div>';
}

function styleNode(css) {
  var node = document.createElement('style');
  node.appendChild(document.createTextNode(css));
  return node;
}

return baseclass.extend({
  title: _('存储健康'),

  load: function() {
    return loadInfo();
  },

  render: function(data) {
    var root = E('div', { 'class': 'sh-ov' });

    root.appendChild(styleNode(CSS));
    root.appendChild(E('div', { 'class': 'sh-ov-inner' }));
    root.lastChild.innerHTML = renderWidget(data);

    return root;
  }
});
