'use strict';
'require view';
'require rpc';
'require uci';
'require poll';
'require ui';
'require dom';
'require uqr';
'require fs';

var POLL_INTERVAL = 5;
var FRESH_SECONDS = 180;
var SVG_WIDTH = 920;
var SVG_HEIGHT = 470;
var TAILSCALE_CTL = '/usr/libexec/wg-topo-tailscale';

function fetchTailscaleStatus() {
  return fs.exec(TAILSCALE_CTL, []).then(function(res) {
    if (!res || res.code !== 0 || !res.stdout)
      return null;

    try {
      return JSON.parse(res.stdout);
    }
    catch (ignored) {
      return null;
    }
  }).catch(function() {
    return null;
  });
}

var callGetWgInstances = rpc.declare({
  object: 'luci.wireguard',
  method: 'getWgInstances'
});

var callGenerateKeyPair = rpc.declare({
  object: 'luci.wireguard',
  method: 'generateKeyPair',
  expect: { keys: {} }
});

var callGeneratePsk = rpc.declare({
  object: 'luci.wireguard',
  method: 'generatePsk',
  expect: { psk: '' }
});

var callInterfaceDump = rpc.declare({
  object: 'network.interface',
  method: 'dump',
  expect: { interface: [] }
});

var CSS = `
.wt-view,
.wt-editor,
.wt-export {
  --wt-text: var(--text, #172033);
  --wt-muted: var(--text-muted, #68738a);
  --wt-hairline: var(--hairline, rgba(23, 32, 51, .12));
  --wt-surface: var(--surface, rgba(255, 255, 255, .9));
  --wt-sunken: var(--surface-sunken, rgba(241, 245, 251, .82));
  --wt-brand: var(--brand, #4b78ef);
  --wt-good: #138a63;
  --wt-warn: #c27a08;
  --wt-bad: #cf4654;
  --wt-radius: 20px;
  --wt-shadow: 0 20px 55px rgba(29, 48, 78, .09);
  color: var(--wt-text);
  font-size: 14px;
  line-height: 1.55;
}

.wt-view {
  max-width: 1480px;
  margin: 0 auto;
  padding: 18px 18px 54px;
}

.wt-view *,
.wt-editor *,
.wt-export *,
.wt-confirm * {
  box-sizing: border-box;
}

.wt-view h1,
.wt-view h2,
.wt-view h3,
.wt-view h4,
.wt-view p,
.wt-view dl,
.wt-view dd,
.wt-view dt,
.wt-editor h3,
.wt-editor h4,
.wt-editor p,
.wt-export p,
.wt-confirm p {
  margin: 0;
  color: inherit;
}

.wt-view button,
.wt-editor button,
.wt-export button,
.wt-modal-footer button {
  font: inherit;
  cursor: pointer;
}

.wt-page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 22px;
  flex-wrap: wrap;
  padding: 4px 4px 20px;
}

.wt-page-heading {
  max-width: 780px;
}

.wt-eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 7px;
  color: var(--wt-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .13em;
  text-transform: uppercase;
}

.wt-eyebrow-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--wt-brand);
  box-shadow: 0 0 0 5px rgba(75, 120, 239, .12);
}

.wt-page-title {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -.035em;
  line-height: 1.15;
}

.wt-page-subtitle {
  max-width: 700px;
  margin-top: 8px !important;
  color: var(--wt-muted);
  font-size: 13px;
}

.wt-head-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.wt-head-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 7px 13px;
  border: 1px solid var(--wt-hairline);
  border-radius: 999px;
  background: var(--wt-sunken);
  color: var(--wt-muted);
  font-size: 12px;
  white-space: nowrap;
}

.wt-live-dot {
  position: relative;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--wt-good);
}

.wt-live-dot::after {
  content: "";
  position: absolute;
  inset: -4px;
  border: 1px solid var(--wt-good);
  border-radius: 50%;
  opacity: .3;
  animation: wt-pulse 2.4s ease-out infinite;
}

@keyframes wt-pulse {
  0% { transform: scale(.65); opacity: .45; }
  70%, 100% { transform: scale(1.55); opacity: 0; }
}

.wt-tabs-shell {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 14px;
  overflow-x: auto;
  padding: 2px;
}

.wt-tabs {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  width: max-content;
  padding: 5px;
  border: 1px solid var(--wt-hairline);
  border-radius: 999px;
  background: var(--wt-sunken);
}

.wt-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 7px 14px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--wt-muted);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  transition: color .18s ease, background .18s ease, box-shadow .18s ease;
}

.wt-tab:hover {
  color: var(--wt-text);
  background: rgba(127, 140, 165, .1);
}

.wt-tab:focus-visible {
  outline: 2px solid var(--wt-brand);
  outline-offset: 2px;
}

.wt-tab.is-active {
  background: var(--wt-brand);
  color: var(--on-brand, #fff);
  box-shadow: 0 7px 18px rgba(39, 75, 170, .22);
}

.wt-tab-count {
  display: inline-grid;
  min-width: 21px;
  height: 21px;
  place-items: center;
  padding: 0 6px;
  border-radius: 999px;
  background: rgba(127, 140, 165, .16);
  color: inherit;
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.wt-tab.is-active .wt-tab-count {
  background: rgba(255, 255, 255, .2);
}

.wt-card {
  position: relative;
  border: 1px solid var(--wt-hairline);
  border-radius: var(--wt-radius);
  background: var(--wt-surface);
  box-shadow: var(--wt-shadow);
}

body[data-bg] .wt-view .wt-card,
body[data-bg] .wt-view .wt-tabs,
body[data-bg] .wt-view .wt-head-pill {
  background: color-mix(in srgb, var(--surface) var(--main-bg-alpha, 67%), transparent);
  -webkit-backdrop-filter: blur(var(--main-bg-blur, 16px));
  backdrop-filter: blur(var(--main-bg-blur, 16px));
}

.wt-card::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  border-radius: inherit;
  background: linear-gradient(145deg, rgba(255, 255, 255, .16), transparent 42%);
}

.wt-card > * {
  position: relative;
  z-index: 1;
}

.wt-tone-good {
  --wt-tone: var(--wt-good);
  --wt-tone-soft: rgba(19, 138, 99, .13);
}

.wt-tone-warn {
  --wt-tone: var(--wt-warn);
  --wt-tone-soft: rgba(194, 122, 8, .13);
}

.wt-tone-bad {
  --wt-tone: var(--wt-bad);
  --wt-tone-soft: rgba(207, 70, 84, .12);
}

.wt-tone-muted {
  --wt-tone: var(--wt-muted);
  --wt-tone-soft: rgba(104, 115, 138, .1);
}

.wt-tone-brand {
  --wt-tone: var(--wt-brand);
  --wt-tone-soft: rgba(75, 120, 239, .12);
}

.wt-toolbar {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px 12px;
  margin-bottom: 18px;
  padding: 14px 16px;
}

.wt-toolbar-main {
  display: grid;
  gap: 2px;
  min-width: 190px;
}

.wt-toolbar-kicker {
  color: var(--wt-text);
  font-size: 13px;
  font-weight: 700;
}

.wt-toolbar-meta {
  overflow: hidden;
  color: var(--wt-muted);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wt-toolbar-hint {
  flex-basis: 100%;
  color: var(--wt-muted);
  font-size: 10px;
  overflow-wrap: anywhere;
}

.wt-endpoint-field {
  display: flex;
  align-items: center;
  flex: 1 1 300px;
  gap: 8px;
  min-width: 210px;
}

.wt-endpoint-label {
  flex: 0 0 auto;
  color: var(--wt-muted);
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
}

.wt-view input.wt-input[type="text"],
.wt-editor input.wt-input[type="text"],
.wt-export input.wt-input[type="text"],
.wt-input {
  display: block;
  width: 100% !important;
  max-width: 100% !important;
  min-width: 0 !important;
  min-height: 36px;
  height: auto !important;
  margin: 0;
  padding: 7px 11px !important;
  border: 1px solid var(--wt-hairline);
  border-radius: 10px !important;
  background: var(--wt-sunken);
  color: var(--wt-text);
  font: inherit;
  font-size: 13px !important;
  line-height: 1.4;
  box-sizing: border-box;
}

.wt-view input.wt-input[type="text"]:focus,
.wt-editor input.wt-input[type="text"]:focus,
.wt-export input.wt-input[type="text"]:focus,
.wt-input:focus {
  border-color: var(--wt-brand);
  outline: 2px solid rgba(75, 120, 239, .18);
  outline-offset: 0;
}

.wt-endpoint-field input.wt-endpoint-input[type="text"],
.wt-endpoint-input {
  flex: 1 1 0% !important;
  width: auto !important;
  min-width: 0 !important;
}

.wt-button {
  min-height: 36px;
  padding: 7px 14px;
  border: 1px solid var(--wt-hairline);
  border-radius: 999px;
  background: var(--wt-sunken);
  color: var(--wt-text);
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
  transition: filter .18s ease, background .18s ease;
}

.wt-button:hover:not(:disabled) {
  filter: brightness(1.05);
}

.wt-button:focus-visible {
  outline: 2px solid var(--wt-brand);
  outline-offset: 2px;
}

.wt-button:disabled {
  cursor: not-allowed;
  opacity: .42;
}

.wt-button-primary {
  border-color: transparent;
  background: var(--wt-brand);
  color: var(--on-brand, #fff);
}

.wt-button-danger {
  color: var(--wt-bad);
}

.wt-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin: 0 0 20px;
}

.wt-kpi {
  position: relative;
  overflow: hidden;
  min-height: 112px;
  padding: 17px 18px;
}

.wt-kpi::before {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 2;
  height: 3px;
  background: linear-gradient(90deg, var(--wt-tone, var(--wt-brand)), transparent 82%);
}

.wt-kpi-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--wt-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .07em;
  text-transform: uppercase;
}

.wt-kpi-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--wt-tone, var(--wt-brand));
  box-shadow: 0 0 0 4px var(--wt-tone-soft, rgba(75, 120, 239, .1));
}

.wt-kpi-value {
  overflow: hidden;
  margin-top: 10px;
  color: var(--wt-text);
  font-size: clamp(23px, 2.2vw, 30px);
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  letter-spacing: -.04em;
  line-height: 1.12;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wt-kpi-meta {
  margin-top: 6px;
  overflow: hidden;
  color: var(--wt-muted);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wt-section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin: 0 4px 13px;
}

.wt-section-head h2 {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -.025em;
}

.wt-section-head p {
  margin-top: 3px !important;
  color: var(--wt-muted);
  font-size: 12px;
}

.wt-section-count {
  flex: 0 0 auto;
  padding: 5px 10px;
  border: 1px solid var(--wt-hairline);
  border-radius: 999px;
  color: var(--wt-muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.wt-topo {
  overflow: hidden;
  margin-bottom: 20px;
  padding: 16px 16px 8px;
}

.wt-topo-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 12px;
  padding: 0 4px 8px;
}

.wt-topo-head h2 {
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -.02em;
}

.wt-topo-head p {
  margin-top: 3px !important;
  color: var(--wt-muted);
  font-size: 11px;
}

.wt-view .wt-topo-head,
.wt-view .wt-peer-head,
.wt-editor .wt-editor-head {
  position: static;
  z-index: auto;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
  box-shadow: none;
}

.wt-topo-svg {
  display: block;
  width: 100%;
  height: auto;
  min-height: 260px;
}

.wt-orbit {
  fill: none;
  stroke: var(--wt-hairline);
  stroke-dasharray: 4 9;
  stroke-width: 1;
}

.wt-core-glow {
  fill: url(#wt-core-glow);
}

.wt-grad-stop-a {
  stop-color: #4b78ef;
  stop-opacity: .26;
}

.wt-grad-stop-b {
  stop-color: #4b78ef;
  stop-opacity: 0;
}

.wt-core-halo {
  fill: var(--wt-tone-soft, rgba(75, 120, 239, .12));
  opacity: .7;
}

.wt-core-ring {
  fill: var(--wt-surface);
  stroke: var(--wt-brand);
  stroke-width: 2.4;
}

.wt-core-disc {
  fill: var(--wt-sunken);
}

.wt-core-title {
  fill: var(--wt-text);
  font-size: 15px;
  font-weight: 800;
  text-anchor: middle;
}

.wt-core-sub {
  fill: var(--wt-muted);
  font-size: 9px;
  font-weight: 700;
  letter-spacing: .08em;
  text-anchor: middle;
  text-transform: uppercase;
}

.wt-link {
  stroke: var(--wt-tone, var(--wt-muted));
  stroke-linecap: round;
  stroke-opacity: .42;
  stroke-width: 2;
  transition: stroke-opacity .18s ease;
}

.wt-link.is-active {
  stroke-dasharray: 7 7;
  stroke-opacity: .9;
  animation: wt-flow 1s linear infinite;
}

@keyframes wt-flow {
  to { stroke-dashoffset: -28; }
}

.wt-link-rate {
  fill: var(--wt-tone, var(--wt-muted));
  font-size: 9px;
  font-weight: 700;
  paint-order: stroke;
  stroke: var(--wt-surface);
  stroke-width: 4px;
  stroke-linejoin: round;
}

.wt-node {
  cursor: pointer;
  outline: none;
}

.wt-node-halo {
  fill: var(--wt-tone-soft);
  opacity: .42;
  transition: opacity .18s ease, transform .18s ease;
  transform-box: fill-box;
  transform-origin: center;
}

.wt-node-ring {
  fill: var(--wt-surface);
  stroke: var(--wt-tone);
  stroke-width: 2;
}

.wt-node-disc {
  fill: var(--wt-tone-soft);
}

.wt-node-initial {
  fill: var(--wt-tone);
  font-size: 15px;
  font-weight: 800;
  text-anchor: middle;
  dominant-baseline: central;
}

.wt-node-status {
  fill: var(--wt-tone);
  stroke: var(--wt-surface);
  stroke-width: 2;
}

.wt-node-label {
  fill: var(--wt-text);
  font-size: 11px;
  font-weight: 650;
  text-anchor: middle;
}

.wt-node-ip {
  fill: var(--wt-muted);
  font-size: 9px;
  text-anchor: middle;
}

.wt-node.is-selected .wt-node-halo {
  opacity: .95;
}

.wt-node.is-selected .wt-node-ring {
  stroke-width: 3.5;
}

.wt-node:focus-visible .wt-node-ring {
  stroke: var(--wt-brand);
  stroke-width: 3.5;
}

.wt-empty-svg {
  fill: var(--wt-muted);
  font-size: 12px;
  text-anchor: middle;
}

.wt-peer-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: stretch;
}

.wt-peer {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  padding: 20px;
  transition: border-color .18s ease, box-shadow .18s ease;
}

.wt-peer.is-selected {
  border-color: var(--wt-tone);
  box-shadow: 0 0 0 2px var(--wt-tone-soft), var(--wt-shadow);
}

.wt-peer-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 12px;
}

.wt-peer-heading {
  min-width: 0;
}

.wt-peer-kicker {
  margin-bottom: 3px;
  color: var(--wt-muted);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .12em;
  text-transform: uppercase;
}

.wt-peer-head h3 {
  overflow-wrap: anywhere;
  font-size: 18px;
  font-weight: 700;
  letter-spacing: -.025em;
  line-height: 1.25;
}

.wt-peer-sub {
  margin-top: 4px;
  overflow: hidden;
  color: var(--wt-muted);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wt-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 24px;
  padding: 3px 9px;
  border: 1px solid color-mix(in srgb, var(--wt-tone, var(--wt-muted)) 24%, transparent);
  border-radius: 999px;
  background: var(--wt-tone-soft, rgba(104, 115, 138, .1));
  color: var(--wt-tone, var(--wt-muted));
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .035em;
  line-height: 1.2;
  text-transform: uppercase;
  white-space: nowrap;
}

.wt-peer-address {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 10px;
  padding: 9px 11px;
  border: 1px solid color-mix(in srgb, var(--wt-hairline) 74%, transparent);
  border-radius: 11px;
  background: var(--wt-sunken);
}

.wt-peer-address span {
  color: var(--wt-muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .05em;
  text-transform: uppercase;
}

.wt-peer-address strong {
  overflow: hidden;
  color: var(--wt-text);
  font-size: 12px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wt-peer-stats {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 8px;
}

.wt-peer-stats div {
  min-width: 0;
  padding: 9px 10px;
  border: 1px solid color-mix(in srgb, var(--wt-hairline) 70%, transparent);
  border-radius: 11px;
  background: var(--wt-sunken);
}

.wt-peer-stats dt {
  overflow: hidden;
  color: var(--wt-muted);
  font-size: 9px;
  font-weight: 750;
  letter-spacing: .05em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.wt-peer-stats dd {
  overflow: hidden;
  margin-top: 2px;
  color: var(--wt-text);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.wt-peer-extra {
  display: grid;
  gap: 3px;
  color: var(--wt-muted);
  font-size: 10px;
  overflow-wrap: anywhere;
}

.wt-peer-extra b {
  color: var(--wt-text);
  font-weight: 650;
}

.wt-peer-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: auto;
  padding-top: 2px;
}

.wt-peer-actions .wt-button {
  flex: 1 1 auto;
}

.wt-subempty {
  padding: 18px;
  border: 1px dashed var(--wt-hairline);
  border-radius: 14px;
  color: var(--wt-muted);
  font-size: 12px;
  text-align: center;
}

.wt-empty {
  display: grid;
  justify-items: center;
  gap: 9px;
  padding: 52px 22px;
  text-align: center;
}

.wt-empty-mark {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border-radius: 16px;
  background: var(--wt-sunken);
  color: var(--wt-muted);
  font-size: 22px;
}

.wt-empty h2 {
  font-size: 19px;
}

.wt-empty p {
  max-width: 560px;
  color: var(--wt-muted);
  font-size: 12px;
}

.wt-mono {
  font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace;
}

.modal.wt-modal-wide {
  width: min(820px, 94vw) !important;
  max-width: min(820px, 94vw) !important;
}

.modal.wt-modal-sm {
  width: min(460px, 92vw) !important;
  max-width: min(460px, 92vw) !important;
}

.wt-modal-footer {
  display: flex;
  justify-content: flex-end;
  align-items: center;
  gap: 10px;
  margin-top: 16px;
  padding-top: 14px;
  border-top: 1px solid var(--wt-hairline, rgba(128, 128, 128, .2));
  flex-wrap: wrap;
}

.wt-tab-ro {
  padding: 2px 7px;
  border-radius: 999px;
  font-size: 10px;
  font-weight: 700;
  background: var(--wt-sunken);
  color: var(--wt-muted);
}

.wt-editor {
  display: grid;
  gap: 16px;
  width: 100%;
  max-width: 100%;
}

.wt-editor-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.wt-editor-kicker {
  margin-bottom: 3px;
  color: var(--wt-muted);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .12em;
  text-transform: uppercase;
}

.wt-editor-head h3 {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -.025em;
}

.wt-editor-head p {
  margin-top: 4px !important;
  color: var(--wt-muted);
  font-size: 11px;
}

.wt-editor-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 13px;
}

.wt-editor-group {
  display: grid;
  gap: 10px;
  align-content: start;
  padding: 13px;
  border: 1px solid var(--wt-hairline);
  border-radius: 14px;
  background: var(--wt-sunken);
}

.wt-editor-group h4 {
  display: flex;
  align-items: center;
  gap: 7px;
  color: var(--wt-text);
  font-size: 11px;
  font-weight: 800;
  letter-spacing: .07em;
  text-transform: uppercase;
}

.wt-editor-group h4::before {
  content: "";
  width: 4px;
  height: 12px;
  border-radius: 999px;
  background: var(--wt-brand);
}

.wt-field {
  display: grid;
  align-content: start;
  gap: 4px;
  min-width: 0;
}

.wt-field-label {
  color: var(--wt-muted);
  font-size: 10px;
  font-weight: 750;
  letter-spacing: .04em;
  text-transform: uppercase;
}

.wt-field-hint {
  color: var(--wt-muted);
  font-size: 9px;
  line-height: 1.4;
}

.wt-field-row {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  align-items: start;
  gap: 9px;
}

.wt-check-field {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--wt-text);
  font-size: 12px;
}

.wt-check-field input {
  flex: 0 0 auto;
  width: 15px;
  height: 15px;
  accent-color: var(--wt-brand);
}

.wt-inline-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 7px;
}

.wt-mini-button {
  width: max-content;
  min-height: 28px;
  padding: 4px 10px;
  border: 1px solid var(--wt-hairline);
  border-radius: 999px;
  background: var(--wt-surface);
  color: var(--wt-text);
  font-size: 10px;
  font-weight: 700;
}

.wt-mini-button:hover:not(:disabled) {
  border-color: var(--wt-brand);
  color: var(--wt-brand);
}

.wt-mini-button:disabled {
  cursor: not-allowed;
  opacity: .45;
}

.wt-export {
  display: grid;
  gap: 14px;
  width: 100%;
  max-width: 100%;
}

.wt-export-tabs {
  display: inline-flex;
  flex-wrap: wrap;
  gap: 4px;
  width: max-content;
  max-width: 100%;
  padding: 5px;
  border: 1px solid var(--wt-hairline);
  border-radius: 999px;
  background: var(--wt-sunken);
}

.wt-export-tab {
  min-height: 32px;
  padding: 6px 13px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--wt-muted);
  font-size: 12px;
  font-weight: 650;
  white-space: nowrap;
}

.wt-export-tab.is-active {
  background: var(--wt-brand);
  color: var(--on-brand, #fff);
}

.wt-export-grid {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: 15px;
  align-items: start;
}

.wt-export-preview {
  display: grid;
  gap: 9px;
}

.wt-qr {
  display: grid;
  place-items: center;
  min-height: 220px;
  padding: 14px;
  border: 1px solid var(--wt-hairline);
  border-radius: 15px;
  background: #fff;
}

.wt-qr svg {
  width: 100%;
  max-width: 260px;
  height: auto;
  display: block;
}

.wt-qr-error {
  color: #cf4654;
  font-size: 11px;
  text-align: center;
}

.wt-export-hint {
  color: var(--wt-muted);
  font-size: 10px;
  line-height: 1.45;
}

.wt-export-hint.is-warning {
  color: var(--wt-warn);
}

.wt-export-form {
  display: grid;
  gap: 10px;
}

.wt-custom-field.is-hidden {
  display: none;
}

.wt-export-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.wt-conf {
  max-height: 220px;
  margin: 0;
  overflow: auto;
  padding: 12px;
  border: 1px solid var(--wt-hairline);
  border-radius: 12px;
  background: var(--wt-sunken);
  color: var(--wt-text);
  font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace;
  font-size: 10px;
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.wt-confirm {
  display: grid;
  gap: 8px;
  width: 100%;
  max-width: 100%;
}

.wt-confirm p {
  color: var(--wt-text);
  font-size: 13px;
}

.wt-confirm-danger {
  color: var(--wt-bad) !important;
  font-size: 11px !important;
}

@media (max-width: 1120px) {
  .wt-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 860px) {
  .wt-peer-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 760px) {
  .wt-view {
    padding: 12px 10px 42px;
  }

  .wt-page-title {
    font-size: 26px;
  }

  .wt-peer {
    padding: 16px;
  }

  .wt-editor-grid,
  .wt-export-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 520px) {
  .wt-kpis {
    grid-template-columns: minmax(0, 1fr);
  }

  .wt-peer-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .wt-field-row {
    grid-template-columns: minmax(0, 1fr);
  }

  .wt-toolbar {
    align-items: stretch;
  }

  .wt-endpoint-field {
    flex-basis: 100%;
  }
}

@container (max-width: 520px) {
  .wt-peer-stats {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (prefers-color-scheme: dark) {
  .wt-view,
  .wt-editor,
  .wt-export {
    --wt-text: var(--text, #e9eff9);
    --wt-muted: var(--text-muted, #9aa7bc);
    --wt-hairline: var(--hairline, rgba(255, 255, 255, .12));
    --wt-surface: var(--surface, rgba(19, 26, 40, .86));
    --wt-sunken: var(--surface-sunken, rgba(10, 16, 28, .58));
    --wt-good: #45cf99;
    --wt-warn: #f1b455;
    --wt-bad: #ff7f8b;
    --wt-shadow: 0 20px 55px rgba(0, 0, 0, .28);
  }

  .wt-grad-stop-a {
    stop-color: #6f97ff;
    stop-opacity: .22;
  }

  .wt-grad-stop-b {
    stop-color: #6f97ff;
    stop-opacity: 0;
  }
}

@media (prefers-reduced-motion: reduce) {
  .wt-live-dot::after,
  .wt-link.is-active {
    animation: none;
  }

  .wt-tab,
  .wt-button,
  .wt-peer,
  .wt-node-halo {
    transition: none;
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

  number = Number(text.replace(/,/g, ''));
  return isFinite(number) ? number : null;
}

function firstDefined(values) {
  for (var i = 0; i < values.length; i++) {
    if (values[i] !== null && values[i] !== undefined && values[i] !== '')
      return values[i];
  }

  return null;
}

function firstNumber(values) {
  for (var i = 0; i < values.length; i++) {
    var parsed = num(values[i]);

    if (parsed !== null)
      return parsed;
  }

  return null;
}

function truthy(value) {
  if (value === true || value === 1)
    return true;

  if (value === false || value === 0 || value === null || value === undefined)
    return false;

  var text = String(value).trim().toLowerCase();
  return text === '1' || text === 'true' || text === 'yes' || text === 'on' || text === 'enabled';
}

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
}

function esc(value) {
  return String(value === null || value === undefined ? '' : value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function errText(error) {
  if (error && error.message)
    return String(error.message);

  return String(error || '');
}

function styleNode(css) {
  var node = document.createElement('style');
  node.appendChild(document.createTextNode(css));
  return node;
}

function notify(message, type) {
  var text = String(message === null || message === undefined ? '' : message);

  if (typeof ui.addNotification === 'function')
    ui.addNotification(null, E('p', {}, [ text ]), type || 'info');
  else if (window.console && console.log)
    console.log(text);
}

function closestAttr(node, attribute) {
  while (node) {
    if (node.nodeType === 1 && node.hasAttribute(attribute))
      return node;

    node = node.parentNode;
  }

  return null;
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
    return String(Math.round(bytes)) + ' ' + units[index];

  precision = amount >= 100 ? 0 : (amount >= 10 ? 1 : 2);
  return String(Number(amount.toFixed(precision))) + ' ' + units[index];
}

function formatRate(value) {
  var rate = num(value);

  if (rate === null || rate <= 0)
    return '—';

  return formatBytes(rate) + '/s';
}

function formatAge(seconds) {
  var value = num(seconds);

  if (value === null)
    return '—';

  value = Math.max(0, Math.round(value));

  if (value < 60)
    return value + ' ' + _('秒前');

  if (value < 3600)
    return Math.floor(value / 60) + ' ' + _('分钟前');

  if (value < 86400)
    return Math.floor(value / 3600) + ' ' + _('小时前');

  return Math.floor(value / 86400) + ' ' + _('天前');
}

function shortKey(value) {
  var text = String(value || '');

  if (!text)
    return '—';

  if (text.length <= 14)
    return text;

  return text.slice(0, 8) + '…' + text.slice(-4);
}

function shorten(value, length) {
  var text = String(value === null || value === undefined ? '' : value);

  if (text.length <= length)
    return text;

  return text.slice(0, Math.max(0, length - 1)) + '…';
}

function hashKey(value) {
  var text = String(value || '');
  var hash = 5381;

  for (var i = 0; i < text.length; i++)
    hash = ((hash << 5) + hash + text.charCodeAt(i)) >>> 0;

  return hash.toString(16);
}

function uniqueList(values) {
  var result = [];

  asArray(values).forEach(function(value) {
    var text = String(value === null || value === undefined ? '' : value).trim();

    if (text && result.indexOf(text) < 0)
      result.push(text);
  });

  return result;
}

function splitTokens(value) {
  var text = value;

  if (Array.isArray(value))
    text = value.join(' ');

  if (text === null || text === undefined || text === '')
    return [];

  return String(text).split(/[\s,;]+/).filter(function(part) {
    return part.length > 0;
  });
}

function stripCidr(value) {
  var text = String(value === null || value === undefined ? '' : value);
  var index = text.indexOf('/');

  return index < 0 ? text : text.slice(0, index);
}

function prefixOf(value) {
  var text = String(value === null || value === undefined ? '' : value);
  var index = text.indexOf('/');

  if (index < 0)
    return null;

  return num(text.slice(index + 1));
}

function familyOf(value) {
  var text = String(value === null || value === undefined ? '' : value);
  return text.indexOf(':') >= 0 ? 6 : 4;
}

function withPrefix(value, family) {
  var text = String(value === null || value === undefined ? '' : value).trim();

  if (!text)
    return '';

  if (text.indexOf('/') >= 0)
    return text;

  return text + (family === 6 ? '/128' : '/32');
}

function lanCidr(value, family) {
  var text = String(value === null || value === undefined ? '' : value).trim();
  var slash;
  var base;
  var prefix;
  var isV6;
  var ipInt;
  var mask;
  var pos;

  if (!text)
    return '';

  slash = text.indexOf('/');
  base = slash < 0 ? text : text.slice(0, slash).trim();
  prefix = slash < 0 ? null : num(text.slice(slash + 1));
  isV6 = family === 6 || base.indexOf(':') >= 0;

  if (isV6) {
    if (prefix === null)
      prefix = 64;

    prefix = clamp(prefix, 0, 128);
    pos = base.indexOf('::');

    if (pos >= 0 && prefix <= 64)
      base = base.slice(0, pos + 2);

    return base + '/' + prefix;
  }

  if (prefix === null)
    prefix = 24;

  prefix = clamp(prefix, 0, 32);
  ipInt = ipv4ToInt(base);

  if (ipInt === null)
    return base + '/' + prefix;

  mask = prefix === 0 ? 0 : (0xFFFFFFFF << (32 - prefix)) >>> 0;
  return intToIpv4((ipInt & mask) >>> 0) + '/' + prefix;
}

function wgSubnetsOf(iface) {
  var v4 = [];
  var v6 = [];

  asArray(iface && iface.addresses).forEach(function(entry) {
    var base = stripCidr(entry);
    var pfx = prefixOf(entry);

    if (familyOf(base) === 6) {
      if (pfx === null || pfx < 128)
        v6.push(lanCidr(entry, 6));
    }
    else {
      if (pfx === null || pfx < 32)
        v4.push(lanCidr(entry, 4));
    }
  });

  return { ipv4: uniqueList(v4), ipv6: uniqueList(v6) };
}

function normalizeQrSvg(svgText) {
  var text = String(svgText === null || svgText === undefined ? '' : svgText);
  var openEnd;
  var tag;
  var wMatch;
  var hMatch;

  if (!text || text.indexOf('<svg') < 0 || /viewBox\s*=/i.test(text))
    return text;

  openEnd = text.indexOf('>');

  if (openEnd < 0)
    return text;

  tag = text.slice(0, openEnd);
  wMatch = tag.match(/\bwidth=["']?(\d+(?:\.\d+)?)["']?/i);
  hMatch = tag.match(/\bheight=["']?(\d+(?:\.\d+)?)["']?/i);

  if (!wMatch || !hMatch)
    return text;

  return tag + ' viewBox="0 0 ' + wMatch[1] + ' ' + hMatch[1] + '"' + text.slice(openEnd);
}

function ipv4ToInt(value) {
  var parts = String(value || '').split('.');
  var number = 0;

  if (parts.length !== 4)
    return null;

  for (var i = 0; i < 4; i++) {
    var part = parseInt(parts[i], 10);

    if (isNaN(part) || part < 0 || part > 255)
      return null;

    number = number * 256 + part;
  }

  return number >>> 0;
}

function intToIpv4(value) {
  var number = value >>> 0;
  return [
    (number >>> 24) & 255,
    (number >>> 16) & 255,
    (number >>> 8) & 255,
    number & 255
  ].join('.');
}

function isPrivateIpv4(value) {
  var parts = String(value || '').split('.');
  var a;
  var b;

  if (parts.length !== 4)
    return true;

  a = parseInt(parts[0], 10);
  b = parseInt(parts[1], 10);

  if (isNaN(a) || isNaN(b))
    return true;

  if (a === 10 || a === 127 || a === 0)
    return true;

  if (a === 169 && b === 254)
    return true;

  if (a === 172 && b >= 16 && b <= 31)
    return true;

  if (a === 192 && b === 168)
    return true;

  if (a === 100 && b >= 64 && b <= 127)
    return true;

  if (a >= 224)
    return true;

  return false;
}

function isPublicIpv4(value) {
  if (ipv4ToInt(value) === null)
    return false;

  return !isPrivateIpv4(value);
}

function isPublicIpv6(value) {
  var text = String(value || '').toLowerCase();

  if (!text || text.indexOf(':') < 0)
    return false;

  if (text === '::' || text === '::1')
    return false;

  if (text.indexOf('fe80') === 0 || text.indexOf('fc') === 0 || text.indexOf('fd') === 0 || text.indexOf('ff') === 0)
    return false;

  return true;
}

function incrementIpv6(value) {
  var text = String(value || '').trim();
  var index;
  var head;
  var tail;
  var number;

  if (text.indexOf(':') < 0)
    return '';

  index = text.lastIndexOf(':');
  head = text.slice(0, index + 1);
  tail = text.slice(index + 1);

  if (!tail)
    return text + '1';

  number = parseInt(tail, 16);

  if (isNaN(number))
    return text;

  number = (number + 1) & 0xffff;
  return head + number.toString(16);
}

function joinEndpoint(host, port) {
  var address = String(host === null || host === undefined ? '' : host).trim();
  var value = String(port === null || port === undefined ? '' : port).trim();
  var colons;

  if (!address)
    return '';

  if (!value)
    return address;

  if (address.charAt(0) === '[') {
    if (address.indexOf(']:') >= 0)
      return address;

    return address.replace(/\]$/, ']:' + value);
  }

  colons = address.split(':').length - 1;

  if (colons === 0)
    return address + ':' + value;

  if (colons === 1)
    return address;

  return '[' + address + ']:' + value;
}

function initialOf(value) {
  var text = String(value === null || value === undefined ? '' : value).trim();
  return text ? text.charAt(0).toUpperCase() : '?';
}

function uciGet(config, section, option) {
  try {
    return uci.get(config, section, option);
  }
  catch (error) {
    return null;
  }
}

function uciSectionList(config, type) {
  try {
    if (typeof uci.sections === 'function')
      return asArray(uci.sections(config, type));
  }
  catch (ignored) {}

  var data = uci.data && uci.data[config];
  var result = [];

  if (isObject(data)) {
    Object.keys(data).forEach(function(name) {
      var section = data[name];

      if (isObject(section) && section['.type'] === type) {
        if (section['.name'] === undefined)
          section['.name'] = name;

        result.push(section);
      }
    });
  }

  return result;
}

function ensureTopoSection(name) {
  var existing = null;

  try {
    existing = uci.get('wg_topo', name);
  }
  catch (ignored) {
    existing = null;
  }

  if (existing)
    return Promise.resolve(name);

  try {
    return Promise.resolve(uci.add('wg_topo', 'interface', name)).then(function() {
      return name;
    });
  }
  catch (error) {
    return Promise.reject(error);
  }
}

function unsetOption(config, section, option) {
  try {
    if (typeof uci.unset === 'function')
      uci.unset(config, section, option);
    else
      uci.set(config, section, option, '');
  }
  catch (ignored) {}
}

function setOrUnset(config, section, option, value) {
  if (Array.isArray(value)) {
    if (!value.length)
      unsetOption(config, section, option);
    else
      uci.set(config, section, option, value);
    return;
  }

  if (value === null || value === undefined || value === '')
    unsetOption(config, section, option);
  else
    uci.set(config, section, option, String(value));
}

function collectAddressValue(value, result) {
  if (value === null || value === undefined || value === '')
    return;

  if (Array.isArray(value)) {
    value.forEach(function(entry) {
      collectAddressValue(entry, result);
    });
    return;
  }

  if (typeof value === 'string') {
    splitTokens(value).forEach(function(entry) {
      if (entry)
        result.push(entry);
    });
    return;
  }

  if (isObject(value)) {
    var address = value.address || value.addr || value.ip;
    var mask = value.mask;

    if (mask === undefined)
      mask = value.prefix;

    if (address) {
      var text = String(address);

      if (text.indexOf('/') < 0 && mask !== undefined && mask !== null && mask !== '')
        text += '/' + mask;

      result.push(text);
    }
  }
}

function dumpAddressesOf(item) {
  var result = [];

  if (!isObject(item))
    return result;

  collectAddressValue(item['ipv4-address'], result);
  collectAddressValue(item['ipv6-address'], result);
  collectAddressValue(item.ipv4, result);
  collectAddressValue(item.ipv6, result);
  collectAddressValue(item.addresses, result);

  return uniqueList(result);
}

function dumpMap(dump) {
  var map = {};
  var items = Array.isArray(dump) ? dump : asArray(dump && dump.interface);

  items.forEach(function(item) {
    if (!isObject(item))
      return;

    var name = item.interface || item.name || item['.name'];

    if (name)
      map[String(name)] = item;
  });

  return map;
}

function detectLan(map) {
  var best = null;
  var bestScore = -9999;

  Object.keys(map).forEach(function(name) {
    var item = map[name];

    if (!isObject(item))
      return;

    var addresses = dumpAddressesOf(item);
    var hasPrivate4 = false;
    var hasAny4 = false;

    addresses.forEach(function(entry) {
      var base = stripCidr(entry);

      if (familyOf(base) === 4) {
        hasAny4 = true;

        if (isPrivateIpv4(base))
          hasPrivate4 = true;
      }
    });

    var score = 0;

    if (name === 'lan')
      score += 50;

    if (item.up === true)
      score += 10;

    if (hasPrivate4)
      score += 60;

    if (hasAny4)
      score += 20;

    if (item.proto === 'wireguard')
      score -= 200;

    if (score > bestScore) {
      bestScore = score;
      best = { name: name, item: item };
    }
  });

  if (!best)
    return { cidr: '', gateway: '', ipv6Cidr: '', gateway6: '' };

  var list = dumpAddressesOf(best.item);
  var v4 = '';
  var v6 = '';

  list.forEach(function(entry) {
    var base = stripCidr(entry);
    var lower = base.toLowerCase();

    if (!v4 && familyOf(base) === 4)
      v4 = entry;

    if (!v6 && familyOf(base) === 6 && (lower.indexOf('fc') === 0 || lower.indexOf('fd') === 0))
      v6 = entry;
  });

  return {
    cidr: v4 ? lanCidr(v4, 4) : '',
    gateway: v4 ? stripCidr(v4) : '',
    ipv6Cidr: v6 ? lanCidr(v6, 6) : '',
    gateway6: v6 ? stripCidr(v6) : ''
  };
}

function detectWan(map, skipName) {
  var v4 = [];
  var v6 = [];

  Object.keys(map).forEach(function(name) {
    if (name === skipName)
      return;

    var item = map[name];

    if (!isObject(item) || item.proto === 'wireguard')
      return;

    dumpAddressesOf(item).forEach(function(entry) {
      var base = stripCidr(entry);

      if (familyOf(base) === 4 && isPublicIpv4(base) && v4.indexOf(base) < 0)
        v4.push(base);

      if (familyOf(base) === 6 && isPublicIpv6(base) && v6.indexOf(base) < 0)
        v6.push(base);
    });
  });

  return { ipv4: v4, ipv6: v6 };
}

function wireguardNames() {
  var names = [];

  uciSectionList('network', 'interface').forEach(function(section) {
    var name = section['.name'] || section.name;
    var proto = section.proto || (name ? uciGet('network', name, 'proto') : null);

    if (name && proto === 'wireguard' && names.indexOf(name) < 0)
      names.push(name);
  });

  return names;
}

function normalizeLivePeers(value) {
  var list = [];

  if (Array.isArray(value)) {
    value.forEach(function(entry) {
      if (typeof entry === 'string') {
        list.push({ public_key: entry });
        return;
      }

      if (isObject(entry))
        list.push(entry);
    });
    return list;
  }

  if (isObject(value)) {
    Object.keys(value).forEach(function(key) {
      var peer = value[key];

      if (!isObject(peer))
        return;

      if (!peer.public_key && !peer.publicKey && !peer.publickey)
        peer.public_key = key;

      list.push(peer);
    });
  }

  return list;
}

function normalizeInstances(result) {
  var raw = [];

  if (Array.isArray(result)) {
    raw = result;
  }
  else if (isObject(result)) {
    if (Array.isArray(result.instances))
      raw = result.instances;
    else if (Array.isArray(result.wg_instances))
      raw = result.wg_instances;
    else if (Array.isArray(result.interfaces))
      raw = result.interfaces;
    else {
      Object.keys(result).forEach(function(key) {
        var value = result[key];

        if (isObject(value) && (value.interface || value.name || value.proto === 'wireguard' || value.private_key))
          raw.push(value);
      });
    }
  }

  return raw.map(function(item) {
    if (!isObject(item))
      return null;

    var name = item.interface || item.name || item['.name'] || item.iface || item.section || '';

    return {
      name: String(name || ''),
      publicKey: firstDefined([ item.public_key, item.publicKey, item.pubkey, item.public ]) || '',
      privateKey: firstDefined([ item.private_key, item.privateKey, item.privkey ]) || '',
      listenPort: firstNumber([
        item.listen_port,
        item.listenPort,
        item.port,
        isObject(item.wireguard) ? item.wireguard.listen_port : null
      ]),
      mtu: firstNumber([ item.mtu, isObject(item.wireguard) ? item.wireguard.mtu : null ]),
      addresses: splitTokens(item.addresses),
      peers: normalizeLivePeers(item.peers || item.peer || item.wg_peers)
    };
  }).filter(function(item) {
    return item && item.name;
  });
}

function livePublicKey(live) {
  if (!isObject(live))
    return '';

  return firstDefined([
    live.public_key,
    live.publicKey,
    live.publickey,
    live.pubkey,
    live.key
  ]) || '';
}

function liveHandshake(live) {
  if (!isObject(live))
    return null;

  return firstDefined([
    live.latest_handshake,
    live.latestHandshake,
    live.last_handshake,
    live.lastHandshake,
    live.handshake,
    live.last_handshake_time,
    live.lastHandshakeTime
  ]);
}

function liveRx(live) {
  if (!isObject(live))
    return null;

  return firstNumber([
    live.rx_bytes,
    live.rxBytes,
    live.transfer_rx,
    live.transferRx,
    live.received,
    live.rx
  ]);
}

function liveTx(live) {
  if (!isObject(live))
    return null;

  return firstNumber([
    live.tx_bytes,
    live.txBytes,
    live.transfer_tx,
    live.transferTx,
    live.transmitted,
    live.tx
  ]);
}

function liveAllowed(live) {
  if (!isObject(live))
    return '';

  return firstDefined([
    live.allowed_ips,
    live.allowedIps,
    live.allowed_ip
  ]) || '';
}

function liveEndpoint(live) {
  if (!isObject(live))
    return '';

  var endpoint = firstDefined([
    live.endpoint,
    live.current_endpoint,
    live.endpoint_address,
    live.endpointAddress
  ]);
  var text = endpoint ? String(endpoint).trim() : '';
  var lower = text.toLowerCase();

  if (text && lower !== '(none)' && lower !== 'none' && lower !== '(null)' && lower !== 'null' && text !== '-' && text !== '—')
    return text;

  return joinEndpoint(
    firstDefined([ live.endpoint_host, live.endpointHost ]) || '',
    firstDefined([ live.endpoint_port, live.endpointPort ]) || ''
  );
}

function handshakeAge(value) {
  var number = num(value);
  var now;

  if (number === null || number <= 0)
    return null;

  now = Date.now();

  if (number > 1e12)
    return Math.max(0, (now - number) / 1000);

  if (number > 1e9)
    return Math.max(0, (now / 1000) - number);

  return Math.max(0, number);
}

function peerStatus(peer) {
  var age;

  if (peer.disabled)
    return { tone: 'muted', label: _('已停用'), age: null };

  age = handshakeAge(peer.live.handshake);

  if (age === null)
    return { tone: 'muted', label: _('离线'), age: null };

  if (age <= FRESH_SECONDS)
    return { tone: 'good', label: _('在线'), age: age };

  return { tone: 'warn', label: _('超时'), age: age };
}

function makePeer(interfaceName, sectionId, options, live, privateKey) {
  var opts = isObject(options) ? options : {};
  var liveObj = isObject(live) ? live : {};
  var publicKey = opts.public_key || livePublicKey(liveObj) || '';
  var name = opts.description || opts.name || '';
  var peer;

  if (!name)
    name = publicKey ? ('peer-' + shortKey(publicKey)) : (sectionId || _('未命名节点'));

  peer = {
    interface: interfaceName,
    section: sectionId || '',
    key: publicKey || sectionId || name,
    name: String(name),
    publicKey: String(publicKey),
    privateKey: String(privateKey || opts.private_key || ''),
    presharedKey: String(opts.preshared_key || liveObj.preshared_key || liveObj.presharedKey || ''),
    allowedIps: splitTokens(opts.allowed_ips || liveAllowed(liveObj)),
    routeAllowed: opts.route_allowed_ips !== '0' && opts.route_allowed_ips !== 'false' && opts.route_allowed_ips !== false && opts.route_allowed_ips !== 0,
    keepalive: opts.persistent_keepalive || '',
    endpointHost: opts.endpoint_host || '',
    endpointPort: opts.endpoint_port || '',
    disabled: truthy(opts.disabled),
    live: {
      handshake: liveHandshake(liveObj),
      rx: liveRx(liveObj) || 0,
      tx: liveTx(liveObj) || 0,
      endpoint: liveEndpoint(liveObj)
    }
  };

  peer.status = peerStatus(peer);
  peer.traffic = (peer.live.rx || 0) + (peer.live.tx || 0);
  peer.rate = 0;

  return peer;
}

function findLivePeer(peers, publicKey) {
  var list = asArray(peers);

  if (!publicKey)
    return null;

  for (var i = 0; i < list.length; i++) {
    if (livePublicKey(list[i]) === publicKey)
      return list[i];
  }

  return null;
}

function buildInstance(name, liveInstance, dumpItem, map) {
  var uciAddresses = splitTokens(uciGet('network', name, 'addresses'));
  var alternateAddresses = splitTokens(uciGet('network', name, 'ipaddr'));
  var dumpAddresses = dumpAddressesOf(dumpItem);
  var addresses = uniqueList(uciAddresses.concat(alternateAddresses, dumpAddresses));
  var listenPort = firstNumber([
    uciGet('network', name, 'listen_port'),
    liveInstance ? liveInstance.listenPort : null,
    dumpItem ? dumpItem.listen_port : null,
    dumpItem && isObject(dumpItem.wireguard) ? dumpItem.wireguard.listen_port : null
  ]);
  var mtu = firstNumber([
    uciGet('network', name, 'mtu'),
    liveInstance ? liveInstance.mtu : null,
    dumpItem ? dumpItem.mtu : null
  ]);
  var publicKey = (liveInstance && liveInstance.publicKey) || uciGet('network', name, 'public_key') || '';
  var uciPeers = uciSectionList('network', 'wireguard_' + name);
  var livePeers = liveInstance ? asArray(liveInstance.peers) : [];
  var seen = {};
  var peers = [];
  var online = 0;
  var traffic = 0;

  uciPeers.forEach(function(section) {
    var sectionId = section['.name'] || section.name;
    var peerPublicKey = section.public_key || '';
    var live = findLivePeer(livePeers, peerPublicKey);
    var privateKey = uciGet('wg_topo', name, 'peerkey_' + hashKey(peerPublicKey)) || section.private_key || '';
    var peer = makePeer(name, sectionId, section, live, privateKey);

    if (peerPublicKey)
      seen[peerPublicKey] = true;

    peers.push(peer);
  });

  livePeers.forEach(function(live) {
    var peerPublicKey = livePublicKey(live);

    if (!peerPublicKey || seen[peerPublicKey])
      return;

    seen[peerPublicKey] = true;
    peers.push(makePeer(name, '', {}, live, ''));
  });

  peers.forEach(function(peer) {
    if (peer.status.tone === 'good')
      online++;

    traffic += peer.traffic;
  });

  var managed = uciGet('network', name, 'proto') === 'wireguard';

  return {
    name: name,
    managed: managed,
    publicKey: String(publicKey),
    addresses: addresses,
    listenPort: listenPort,
    mtu: mtu,
    savedEndpoint: uciGet('wg_topo', name, 'endpoint') || '',
    lan: detectLan(map),
    wan: detectWan(map, name),
    peers: peers,
    online: online,
    traffic: traffic,
    totalRate: 0
  };
}

function detectDdnsHost() {
  var list = uciSectionList('ddns', 'service');

  for (var i = 0; i < list.length; i++) {
    var sec = list[i];

    if (sec.enabled === '0' || sec.enabled === 0 || sec.enabled === false)
      continue;

    var host = String(sec.lookup_host || sec.domain || '').trim();

    if (host)
      return host;
  }

  return '';
}

function parseIsoTimestamp(value) {
  if (!value || typeof value !== 'string')
    return null;

  if (value.indexOf('0001-01-01') === 0)
    return null;

  var ms = Date.parse(value);

  return isNaN(ms) || ms <= 0 ? null : ms;
}

function buildTailscaleInstance(ts, map) {
  if (!isObject(ts) || ts.BackendState !== 'Running' || !isObject(ts.Self))
    return null;

  var selfNode = ts.Self;
  var selfAddrs = asArray(selfNode.TailscaleIPs).filter(Boolean);
  var rawPeers = isObject(ts.Peer) ? ts.Peer : {};
  var peers = [];
  var online = 0;
  var traffic = 0;

  Object.keys(rawPeers).forEach(function(peerKey) {
    var item = rawPeers[peerKey];

    if (!isObject(item))
      return;

    var publicKey = String(item.PublicKey || peerKey || '');
    var rawName = item.HostName || '';

    if (!rawName && item.DNSName)
      rawName = String(item.DNSName).replace(/\.$/, '').split('.')[0];

    var name = rawName || (publicKey ? ('ts-' + shortKey(publicKey)) : _('未命名节点'));
    var curAddr = item.CurAddr ? String(item.CurAddr).trim() : '';
    var relay = item.Relay ? String(item.Relay).trim() : '';
    var endpoint = curAddr || (relay ? ('DERP(' + relay + ')') : '');
    var hsMs = parseIsoTimestamp(item.LastHandshake);
    var rx = num(item.RxBytes) || 0;
    var tx = num(item.TxBytes) || 0;
    var age = hsMs ? handshakeAge(hsMs) : null;
    var isOnline = item.Online === true || item.Active === true;
    var status = isOnline
      ? { tone: 'good', label: (!curAddr && relay) ? _('中继在线') : _('在线'), age: age }
      : { tone: 'muted', label: _('离线'), age: age };
    var peer = {
      interface: 'tailscale',
      section: '',
      key: publicKey || name,
      name: String(name),
      publicKey: publicKey,
      privateKey: '',
      presharedKey: '',
      allowedIps: asArray(item.TailscaleIPs).filter(Boolean),
      routeAllowed: false,
      keepalive: '',
      endpointHost: '',
      endpointPort: '',
      disabled: false,
      live: {
        handshake: hsMs,
        rx: rx,
        tx: tx,
        endpoint: endpoint
      },
      status: status,
      traffic: rx + tx,
      rate: 0
    };

    if (peer.status.tone === 'good')
      online++;

    traffic += peer.traffic;
    peers.push(peer);
  });

  var tailnet = (isObject(ts.CurrentTailnet) && ts.CurrentTailnet.Name) || ts.MagicDNSSuffix || '';

  return {
    name: 'tailscale',
    kind: 'tailscale',
    tailnet: String(tailnet),
    managed: false,
    publicKey: String(selfNode.PublicKey || ''),
    addresses: selfAddrs,
    listenPort: null,
    mtu: null,
    savedEndpoint: '',
    lan: detectLan(map),
    wan: detectWan(map, 'tailscale'),
    peers: peers,
    online: online,
    traffic: traffic,
    totalRate: 0
  };
}

function buildModel(wgResult, dump, tsResult) {
  var map = dumpMap(dump);
  var liveInstances = normalizeInstances(wgResult);
  var liveByName = {};
  var names = wireguardNames();
  var list;

  liveInstances.forEach(function(item) {
    liveByName[item.name] = item;

    if (names.indexOf(item.name) < 0)
      names.push(item.name);
  });

  list = names.map(function(name) {
    return buildInstance(name, liveByName[name] || null, map[name] || null, map);
  });

  var tsInstance = buildTailscaleInstance(tsResult, map);

  if (tsInstance)
    list.push(tsInstance);

  return { list: list, lan: detectLan(map) };
}

function extractKeys(result) {
  var keys = result;
  var privateKey = '';
  var publicKey = '';

  if (isObject(result) && isObject(result.keys))
    keys = result.keys;

  if (Array.isArray(keys)) {
    if (keys.length >= 2) {
      privateKey = String(keys[0] || '');
      publicKey = String(keys[1] || '');
    }
  }
  else if (isObject(keys)) {
    privateKey = firstDefined([ keys.private, keys.private_key, keys.privateKey, keys.priv, keys.secret ]) || '';
    publicKey = firstDefined([ keys.public, keys.public_key, keys.publicKey, keys.pub ]) || '';
  }
  else if (typeof keys === 'string') {
    var lines = keys.split('\n');

    if (lines.length >= 2) {
      privateKey = lines[0].trim();
      publicKey = lines[1].trim();
    }
    else {
      privateKey = keys.trim();
    }
  }

  return { privateKey: String(privateKey), publicKey: String(publicKey) };
}

function extractPsk(result) {
  if (typeof result === 'string')
    return result.trim();

  if (isObject(result)) {
    if (typeof result.psk === 'string')
      return result.psk.trim();

    if (typeof result.preshared_key === 'string')
      return result.preshared_key.trim();

    if (typeof result.key === 'string')
      return result.key.trim();
  }

  return '';
}

function textInput(value, placeholder) {
  var node = E('input', {
    'class': 'wt-input',
    'type': 'text',
    'placeholder': placeholder || ''
  });

  node.value = value === null || value === undefined ? '' : String(value);
  return node;
}

function formField(label, control, hint) {
  var children = [
    E('span', { 'class': 'wt-field-label' }, [ label ]),
    control
  ];

  if (hint)
    children.push(E('span', { 'class': 'wt-field-hint' }, [ hint ]));

  return E('label', { 'class': 'wt-field' }, children);
}

function checkField(label, input, hint) {
  var children = [
    input,
    E('span', { 'class': 'wt-field-label' }, [ label ])
  ];

  if (hint)
    children.push(E('span', { 'class': 'wt-field-hint' }, [ hint ]));

  return E('label', { 'class': 'wt-check-field' }, children);
}

function editorGroup(title, children) {
  return E('section', { 'class': 'wt-editor-group' }, [
    E('h4', {}, [ title ])
  ].concat(children));
}

function extractFamilyAddress(peer, family) {
  if (!peer)
    return '';

  for (var i = 0; i < peer.allowedIps.length; i++) {
    if (familyOf(stripCidr(peer.allowedIps[i])) === family)
      return peer.allowedIps[i];
  }

  return '';
}

function extractExtraAllowed(peer) {
  var extras = [];
  var seen4 = false;
  var seen6 = false;

  if (!peer)
    return '';

  peer.allowedIps.forEach(function(entry) {
    var family = familyOf(stripCidr(entry));

    if (family === 4 && !seen4) {
      seen4 = true;
      return;
    }

    if (family === 6 && !seen6) {
      seen6 = true;
      return;
    }

    extras.push(entry);
  });

  return extras.join(' ');
}

function isSamePeer(a, b) {
  if (!a || !b)
    return false;

  if (a === b)
    return true;

  if (a.section && b.section && a.section === b.section)
    return true;

  if (a.publicKey && b.publicKey && a.publicKey === b.publicKey)
    return true;

  return false;
}

function allocateIpv4(addresses, peers, currentPeer) {
  var source = '';
  var server;
  var prefix;
  var used = {};
  var mask;
  var network;
  var broadcast;
  var candidate;
  var step;
  var text;

  for (var i = 0; i < addresses.length; i++) {
    if (familyOf(stripCidr(addresses[i])) === 4) {
      source = addresses[i];
      break;
    }
  }

  if (!source)
    return '';

  server = ipv4ToInt(stripCidr(source));

  if (server === null)
    return '';

  prefix = prefixOf(source);

  if (prefix === null)
    prefix = 24;

  prefix = clamp(prefix, 0, 32);
  used[stripCidr(source)] = true;

  asArray(peers).forEach(function(peer) {
    if (isSamePeer(peer, currentPeer))
      return;

    asArray(peer.allowedIps).forEach(function(entry) {
      var base = stripCidr(entry);

      if (familyOf(base) === 4)
        used[base] = true;
    });
  });

  mask = prefix === 0 ? 0 : (0xFFFFFFFF << (32 - prefix)) >>> 0;
  network = (server & mask) >>> 0;
  broadcast = (network | ((~mask) >>> 0)) >>> 0;

  if (prefix >= 31) {
    candidate = server === network ? network + 1 : network;
    text = intToIpv4(candidate);

    if (!used[text])
      return text + '/32';

    return '';
  }

  candidate = server + 1;

  if (candidate >= broadcast)
    candidate = network + 1;

  for (step = 0; step < 65536; step++) {
    if (candidate > network && candidate < broadcast) {
      text = intToIpv4(candidate);

      if (!used[text])
        return text + '/32';
    }

    candidate++;

    if (candidate >= broadcast)
      candidate = network + 1;
  }

  return '';
}

function allocateIpv6(addresses, peers, currentPeer) {
  var source = '';
  var base;
  var used = {};
  var candidate;
  var step;

  for (var i = 0; i < addresses.length; i++) {
    if (familyOf(stripCidr(addresses[i])) === 6) {
      source = addresses[i];
      break;
    }
  }

  if (!source)
    return '';

  base = stripCidr(source);
  used[base] = true;

  asArray(peers).forEach(function(peer) {
    if (isSamePeer(peer, currentPeer))
      return;

    asArray(peer.allowedIps).forEach(function(entry) {
      var value = stripCidr(entry);

      if (familyOf(value) === 6)
        used[value] = true;
    });
  });

  candidate = incrementIpv6(base);

  for (step = 0; step < 512; step++) {
    if (candidate && !used[candidate])
      return candidate + '/128';

    candidate = incrementIpv6(candidate);
  }

  return '';
}

function suggestAddresses(iface, currentPeer) {
  return {
    ipv4: allocateIpv4(iface.addresses, iface.peers, currentPeer),
    ipv6: allocateIpv6(iface.addresses, iface.peers, currentPeer)
  };
}

function validIpv4Entry(value) {
  return ipv4ToInt(stripCidr(value)) !== null;
}

function collectPeerValues(iface, fields) {
  var name = String(fields.name || '').trim();
  var publicKey = String(fields.publicKey || '').trim();
  var privateKey = String(fields.privateKey || '').trim();
  var psk = String(fields.presharedKey || '').trim();
  var v4 = String(fields.ipv4 || '').trim();
  var v6 = String(fields.ipv6 || '').trim();
  var extra = String(fields.extra || '').trim();
  var keepalive = String(fields.keepalive || '').trim();
  var endpointHost = String(fields.endpointHost || '').trim();
  var endpointPort = String(fields.endpointPort || '').trim();
  var allowed = [];

  if (!publicKey)
    throw new Error(_('请生成或填写公钥'));

  if (v4 && !validIpv4Entry(v4))
    throw new Error(_('IPv4 地址格式不正确'));

  if (v6 && v6.indexOf(':') < 0)
    throw new Error(_('IPv6 地址格式不正确'));

  if (keepalive && num(keepalive) === null)
    throw new Error(_('持久保活必须为数字'));

  if (endpointPort && num(endpointPort) === null)
    throw new Error(_('Endpoint 端口必须为数字'));

  if (v4)
    allowed.push(withPrefix(v4, 4));

  if (v6)
    allowed.push(withPrefix(v6, 6));

  splitTokens(extra).forEach(function(entry) {
    allowed.push(withPrefix(entry, familyOf(stripCidr(entry))));
  });

  allowed = uniqueList(allowed);

  if (!allowed.length)
    throw new Error(_('请至少分配一个隧道地址或 AllowedIPs'));

  if (!name)
    name = 'peer-' + shortKey(publicKey);

  return {
    name: name,
    publicKey: publicKey,
    privateKey: privateKey,
    presharedKey: psk,
    allowedIps: allowed,
    keepalive: keepalive,
    endpointHost: endpointHost,
    endpointPort: endpointPort,
    routeAllowed: !!fields.routeAllowed,
    enabled: !!fields.enabled
  };
}

function peerAddressLabel(peer) {
  var list = asArray(peer.allowedIps);

  for (var i = 0; i < list.length; i++) {
    if (familyOf(stripCidr(list[i])) === 4)
      return stripCidr(list[i]);
  }

  return list.length ? stripCidr(list[0]) : '—';
}

function peerAddressCidr(peer) {
  var parts = [];
  var v4 = '';
  var v6 = '';

  asArray(peer.allowedIps).forEach(function(entry) {
    var base = stripCidr(entry);

    if (!v4 && familyOf(base) === 4)
      v4 = withPrefix(entry, 4);

    if (!v6 && familyOf(base) === 6)
      v6 = withPrefix(entry, 6);
  });

  if (v4)
    parts.push(v4);

  if (v6)
    parts.push(v6);

  return parts.join(', ');
}

function peerAddressSummary(peer) {
  var list = asArray(peer.allowedIps);
  var v4 = '';
  var v6 = '';
  var parts = [];

  for (var i = 0; i < list.length; i++) {
    var base = stripCidr(list[i]);

    if (!v4 && familyOf(base) === 4)
      v4 = base;
    else if (!v6 && familyOf(base) === 6)
      v6 = base;
  }

  if (v4)
    parts.push(v4);

  if (v6)
    parts.push(v6);

  return parts.length ? parts.join(' · ') : '—';
}

function kpiCard(label, value, meta, tone) {
  return '<article class="wt-kpi wt-card wt-tone-' + esc(tone || 'muted') + '">' +
    '<div class="wt-kpi-label"><span>' + esc(label) + '</span><span class="wt-kpi-dot"></span></div>' +
    '<div class="wt-kpi-value">' + esc(value) + '</div>' +
    '<div class="wt-kpi-meta">' + esc(meta) + '</div>' +
    '</article>';
}

function peerCardHtml(peer, iface) {
  var tone = peer.status.tone;
  var address = peerAddressSummary(peer);
  var endpoint = peer.live.endpoint || joinEndpoint(peer.endpointHost, peer.endpointPort) || '—';
  var rate = peer.rate || 0;
  var handshakeText = peer.status.age === null
    ? (peer.disabled ? _('已停用') : _('从未连接'))
    : formatAge(peer.status.age);
  var extraRoutes = extractExtraAllowed(peer);
  var actionsHtml = iface.managed
    ? '<div class="wt-peer-actions">' +
      '<button class="wt-button" type="button" data-wt-action="export">' + esc(_('导出二维码')) + '</button>' +
      '<button class="wt-button" type="button" data-wt-action="edit"' + (peer.section ? '' : ' disabled') + '>' + esc(_('编辑')) + '</button>' +
      '<button class="wt-button" type="button" data-wt-action="toggle"' + (peer.section ? '' : ' disabled') + '>' + esc(peer.disabled ? _('启用') : _('停用')) + '</button>' +
      '<button class="wt-button wt-button-danger" type="button" data-wt-action="delete"' + (peer.section ? '' : ' disabled') + '>' + esc(_('删除')) + '</button>' +
      '</div>'
    : '';

  return '<article class="wt-peer wt-card wt-tone-' + esc(tone) + '" data-wt-peer-card="' + esc(peer.key) + '">' +
    '<header class="wt-peer-head">' +
    '<div class="wt-peer-heading">' +
    '<div class="wt-peer-kicker">' + esc(iface.name) + ' · Peer</div>' +
    '<h3>' + esc(peer.name) + '</h3>' +
    '<div class="wt-peer-sub wt-mono">' + esc(shortKey(peer.publicKey)) + '</div>' +
    '</div>' +
    '<span class="wt-badge wt-tone-' + esc(tone) + '">' + esc(peer.status.label) + '</span>' +
    '</header>' +
    '<div class="wt-peer-address"><span>' + esc(_('隧道地址')) + '</span><strong class="wt-mono">' + esc(address) + '</strong></div>' +
    '<dl class="wt-peer-stats">' +
    '<div><dt>' + esc(_('最近握手')) + '</dt><dd>' + esc(handshakeText) + '</dd></div>' +
    '<div><dt>' + esc(_('接收')) + '</dt><dd>' + esc(formatBytes(peer.live.rx)) + '</dd></div>' +
    '<div><dt>' + esc(_('发送')) + '</dt><dd>' + esc(formatBytes(peer.live.tx)) + '</dd></div>' +
    '<div><dt>' + esc(_('链路速率')) + '</dt><dd data-wt-peer-rate="' + esc(peer.key) + '">' + esc(rate > 0 ? formatRate(rate) : '—') + '</dd></div>' +
    '</dl>' +
    '<div class="wt-peer-extra">' +
    '<span>' + esc(_('客户端来源 IP')) + ' <b class="wt-mono">' + esc(endpoint) + '</b></span>' +
    (extraRoutes ? '<span>' + esc(_('额外路由网段')) + ' <b class="wt-mono">' + esc(extraRoutes) + '</b></span>' : '') +
    '</div>' +
    actionsHtml +
    '</article>';
}

function copyText(text) {
  if (navigator.clipboard && navigator.clipboard.writeText)
    return navigator.clipboard.writeText(text);

  return new Promise(function(resolve, reject) {
    try {
      var area = document.createElement('textarea');
      area.value = text;
      area.style.position = 'fixed';
      area.style.opacity = '0';
      document.body.appendChild(area);
      area.select();
      var ok = document.execCommand('copy');
      document.body.removeChild(area);

      if (ok)
        resolve();
      else
        reject(new Error('copy failed'));
    }
    catch (error) {
      reject(error);
    }
  });
}

function downloadConf(filename, text) {
  try {
    var blob = new Blob([ text ], { type: 'text/plain;charset=utf-8' });
    var url = URL.createObjectURL(blob);
    var link = E('a', { 'href': url, 'download': filename });

    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);

    setTimeout(function() {
      URL.revokeObjectURL(url);
    }, 1000);
  }
  catch (error) {
    notify(_('下载失败：') + errText(error), 'danger');
  }
}

function exportFilename(iface, peer) {
  var safe = String(peer.name || 'peer').replace(/[^0-9A-Za-z._-]+/g, '-').replace(/^-+|-+$/g, '');
  return iface.name + '-' + (safe || 'peer') + '.conf';
}

return view.extend({
  load: function() {
    return Promise.all([
      uci.load('network').catch(function() { return null; }),
      uci.load('wg_topo').catch(function() { return null; }),
      uci.load('ddns').catch(function() { return null; }),
      callGetWgInstances().catch(function() { return null; }),
      callInterfaceDump().catch(function() { return []; }),
      fetchTailscaleStatus()
    ]).then(function(results) {
      return { wg: results[3], dump: results[4], ts: results[5] };
    });
  },

  render: function(data) {
    var self = this;
    var root = E('div', { 'class': 'wt-view' });

    dom.append(root, styleNode(CSS));

    this._root = root;
    this._wgRaw = data ? data.wg : null;
    this._dumpRaw = data ? data.dump : null;
    this._tsRaw = data ? data.ts : null;
    this._prevStats = {};
    this._selectedKey = null;
    this._exportMode = 'lan';
    this._editorSaving = false;
    this._model = buildModel(this._wgRaw, this._dumpRaw, this._tsRaw);
    this._activeName = this._model.list.length ? this._model.list[0].name : null;

    root.appendChild(this._createHead());

    this._tabsNode = E('div', { 'class': 'wt-tabs-shell' });
    this._toolbarNode = E('div', { 'class': 'wt-toolbar-slot' });
    this._content = E('div', { 'class': 'wt-content' });
    root.appendChild(this._tabsNode);
    root.appendChild(this._toolbarNode);
    root.appendChild(this._content);

    this._computeRates();
    this._renderShell();

    poll.add(function() {
      return self._poll();
    }, POLL_INTERVAL);

    return root;
  },

  _createHead: function() {
    this._pollNode = E('span', { 'data-wt-poll': '' }, [ _('实时轮询') ]);
    this._summaryNode = E('span', { 'data-wt-summary': '' }, [ '—' ]);

    return E('div', { 'class': 'wt-page-head' }, [
      E('div', { 'class': 'wt-page-heading' }, [
        E('div', { 'class': 'wt-eyebrow' }, [
          E('span', { 'class': 'wt-eyebrow-dot' }),
          _('VPN / WireGuard')
        ]),
        E('h1', { 'class': 'wt-page-title' }, [ _('WireGuard 拓扑') ]),
        E('p', { 'class': 'wt-page-subtitle' }, [
          _('自动发现 WireGuard 接口，实时展示星型拓扑、节点状态与链路速率，并支持一键导出客户端配置。')
        ])
      ]),
      E('div', { 'class': 'wt-head-pills' }, [
        E('span', { 'class': 'wt-head-pill' }, [
          E('span', { 'class': 'wt-live-dot' }),
          this._pollNode
        ]),
        E('span', { 'class': 'wt-head-pill' }, [ this._summaryNode ])
      ])
    ]);
  },

  _renderShell: function() {
    this._renderTabs();
    this._renderToolbar();
    this._renderContent();
    this._updateHead();
  },

  _renderTabs: function() {
    var self = this;

    this._tabsNode.innerHTML = '';

    if (!this._model.list.length)
      return;

    var tabs = E('div', { 'class': 'wt-tabs', 'role': 'tablist', 'aria-label': _('WireGuard 接口') });

    this._model.list.forEach(function(iface) {
      var active = iface.name === self._activeName;
      var children = [
        E('span', {}, [ iface.name ]),
        E('span', { 'class': 'wt-tab-count' }, [ String(iface.peers.length) ])
      ];

      if (!iface.managed)
        children.push(E('span', { 'class': 'wt-tab-ro' }, [ _('只读') ]));

      tabs.appendChild(E('button', {
        'class': 'wt-tab' + (active ? ' is-active' : ''),
        'type': 'button',
        'role': 'tab',
        'data-wt-iface': iface.name,
        'aria-selected': active ? 'true' : 'false',
        'tabindex': active ? '0' : '-1'
      }, children));
    });

    tabs.addEventListener('click', function(event) {
      var button = closestAttr(event.target, 'data-wt-iface');

      if (button)
        self._selectInterface(button.getAttribute('data-wt-iface'));
    });

    this._tabsNode.appendChild(tabs);
  },

  _selectInterface: function(name) {
    if (name === this._activeName)
      return;

    this._activeName = name;
    this._selectedKey = null;
    this._renderShell();
  },

  _findInterface: function(name) {
    for (var i = 0; i < this._model.list.length; i++) {
      if (this._model.list[i].name === name)
        return this._model.list[i];
    }

    return null;
  },

  _active: function() {
    var iface = this._findInterface(this._activeName);

    if (iface)
      return iface;

    if (!this._model.list.length)
      return null;

    this._activeName = this._model.list[0].name;
    return this._model.list[0];
  },

  _renderToolbar: function() {
    var self = this;
    var iface = this._active();

    this._toolbarNode.innerHTML = '';

    if (!iface)
      return;

    var saved = iface.savedEndpoint || '';
    var suggestion = this._suggestEndpoint(iface);
    var input = E('input', {
      'class': 'wt-input wt-endpoint-input',
      'type': 'text',
      'placeholder': suggestion || _('例如：公网地址:监听端口')
    });
    var saveButton = E('button', { 'class': 'wt-button', 'type': 'button' }, [ _('保存 Endpoint') ]);
    var autoButton = E('button', { 'class': 'wt-button', 'type': 'button' }, [ _('填入候选') ]);
    var newButton = E('button', { 'class': 'wt-button wt-button-primary', 'type': 'button' }, [ _('+ 新建节点') ]);
    var meta = [];

    input.value = saved;

    if (iface.listenPort)
      meta.push(_('监听端口') + ' ' + iface.listenPort);

    if (iface.mtu)
      meta.push('MTU ' + iface.mtu);

    if (iface.tailnet)
      meta.push('Tailnet ' + iface.tailnet);

    if (iface.addresses.length)
      meta.push(iface.addresses.join(' · '));

    if (!iface.managed) {
      var roHint = iface.kind === 'tailscale'
        ? _('由 Tailscale 守护进程管理（支持直连与 DERP 中继），当前仅提供只读拓扑与流量监控。')
        : _('该接口由外部服务管理（非 UCI wireguard 接口），当前仅提供只读拓扑与流量监控。');

      this._toolbarNode.appendChild(E('div', { 'class': 'wt-toolbar wt-card' }, [
        E('div', { 'class': 'wt-toolbar-main' }, [
          E('div', { 'class': 'wt-toolbar-kicker' }, [ _('当前接口') + ' · ' + iface.name + ' · ' + _('只读监控') ]),
          E('div', { 'class': 'wt-toolbar-meta' }, [ meta.length ? meta.join(' · ') : _('未读取到接口参数') ])
        ]),
        E('div', { 'class': 'wt-toolbar-hint' }, [ roHint ])
      ]));
      return;
    }

    this._toolbarNode.appendChild(E('div', { 'class': 'wt-toolbar wt-card' }, [
      E('div', { 'class': 'wt-toolbar-main' }, [
        E('div', { 'class': 'wt-toolbar-kicker' }, [ _('当前接口') + ' · ' + iface.name ]),
        E('div', { 'class': 'wt-toolbar-meta' }, [ meta.length ? meta.join(' · ') : _('未读取到接口参数') ])
      ]),
      E('div', { 'class': 'wt-endpoint-field' }, [
        E('span', { 'class': 'wt-endpoint-label' }, [ _('公网 Endpoint') ]),
        input
      ]),
      saveButton,
      autoButton,
      newButton,
      E('div', { 'class': 'wt-toolbar-hint' }, [
        suggestion ? _('自动探测候选：') + suggestion : _('未探测到公网地址，请手动填写')
      ])
    ]));

    saveButton.addEventListener('click', function() {
      self._saveEndpoint(iface.name, input.value.trim());
    });

    autoButton.addEventListener('click', function() {
      if (suggestion)
        input.value = suggestion;
      else
        notify(_('未探测到可用的公网地址'), 'warning');
    });

    newButton.addEventListener('click', function() {
      self._showEditor(null);
    });
  },

  _suggestEndpoint: function(iface) {
    var host = detectDdnsHost();

    if (!host && iface.wan.ipv4.length)
      host = iface.wan.ipv4[0];
    else if (!host && iface.wan.ipv6.length)
      host = iface.wan.ipv6[0];

    if (!host)
      return '';

    return joinEndpoint(host, iface.listenPort);
  },

  _saveEndpoint: function(name, value) {
    var self = this;

    ensureTopoSection(name).then(function() {
      setOrUnset('wg_topo', name, 'endpoint', value);
      return uci.save();
    }).then(function() {
      return uci.apply();
    }).then(function() {
      notify(_('公网 Endpoint 已保存'));
      return self._reload();
    }).catch(function(error) {
      notify(_('保存失败：') + errText(error), 'danger');
    });
  },

  _reload: function() {
    var self = this;

    try { uci.unload('network'); } catch (ignored) {}
    try { uci.unload('wg_topo'); } catch (ignored) {}
    try { uci.unload('ddns'); } catch (ignored) {}

    return Promise.all([
      uci.load('network').catch(function() { return null; }),
      uci.load('wg_topo').catch(function() { return null; }),
      uci.load('ddns').catch(function() { return null; }),
      callGetWgInstances().catch(function() { return self._wgRaw; }),
      callInterfaceDump().catch(function() { return self._dumpRaw; }),
      fetchTailscaleStatus()
    ]).then(function(results) {
      self._wgRaw = results[3];
      self._dumpRaw = results[4];
      self._tsRaw = results[5];
      self._model = buildModel(self._wgRaw, self._dumpRaw, self._tsRaw);

      if (self._activeName && !self._findInterface(self._activeName))
        self._activeName = self._model.list.length ? self._model.list[0].name : null;

      self._computeRates();
      self._renderShell();
      return self._model;
    });
  },

  _poll: function() {
    var self = this;

    return Promise.all([
      callGetWgInstances().catch(function() { return self._wgRaw; }),
      callInterfaceDump().catch(function() { return self._dumpRaw; }),
      fetchTailscaleStatus()
    ]).then(function(results) {
      self._wgRaw = results[0];
      self._dumpRaw = results[1];
      self._tsRaw = results[2];

      var current = self._activeName;

      self._model = buildModel(self._wgRaw, self._dumpRaw, self._tsRaw);

      if (current && !self._findInterface(current))
        self._activeName = self._model.list.length ? self._model.list[0].name : null;

      self._computeRates();
      self._renderTabs();
      self._renderContent();
      self._updateHead();

      if (self._pollNode)
        self._pollNode.textContent = _('实时轮询');
    }).catch(function() {
      if (self._pollNode)
        self._pollNode.textContent = _('轮询失败，保留上次数据');
    });
  },

  _computeRates: function() {
    var self = this;
    var now = Date.now();
    var previous = this._prevStats || {};
    var next = {};
    var totalRate = 0;

    this._model.list.forEach(function(iface) {
      iface.totalRate = 0;

      iface.peers.forEach(function(peer) {
        var key = iface.name + '|' + peer.key;
        var rx = num(peer.live.rx);
        var tx = num(peer.live.tx);
        var rate = 0;
        var old;

        rx = rx === null ? 0 : rx;
        tx = tx === null ? 0 : tx;
        old = previous[key];

        if (old && now > old.time) {
          var delta = (rx - old.rx) + (tx - old.tx);

          if (delta > 0)
            rate = delta / ((now - old.time) / 1000);
        }

        peer.rate = rate;
        peer.traffic = rx + tx;
        iface.totalRate += rate;
        totalRate += rate;
        next[key] = { rx: rx, tx: tx, time: now };
      });
    });

    this._prevStats = next;
    this._model.totalRate = totalRate;
    this._model.totalPeers = 0;
    this._model.online = 0;
    this._model.totalTraffic = 0;

    this._model.list.forEach(function(iface) {
      self._model.totalPeers += iface.peers.length;
      self._model.online += iface.online;
      self._model.totalTraffic += iface.traffic;
    });
  },

  _updateHead: function() {
    if (!this._summaryNode)
      return;

    var iface = this._active();

    if (!iface) {
      this._summaryNode.textContent = _('未发现 WireGuard 接口');
      return;
    }

    this._summaryNode.textContent = iface.name + ' · ' + iface.online + ' / ' + iface.peers.length + ' ' + _('在线');
  },

  _renderContent: function() {
    var iface = this._active();

    if (!iface) {
      this._content.innerHTML = this._emptyHtml();
      return;
    }

    var html = '';

    html += this._kpiHtml(iface);
    html += this._topologyHtml(iface);
    html += '<div class="wt-section-head">' +
      '<div><h2>' + esc(_('节点列表')) + '</h2><p>' + esc(_('每个节点支持导出配置、编辑、启停与删除')) + '</p></div>' +
      '<span class="wt-section-count">' + iface.peers.length + ' ' + esc(_('个节点')) + '</span>' +
      '</div>';
    html += this._peerGridHtml(iface);

    this._content.innerHTML = html;
    this._bindContent();
    this._applySelection();
  },

  _emptyHtml: function() {
    return '<div class="wt-empty wt-card">' +
      '<div class="wt-empty-mark">◇</div>' +
      '<h2>' + esc(_('未发现 WireGuard 接口')) + '</h2>' +
      '<p>' + esc(_('请先在「网络 → 接口」中创建 proto 为 wireguard 的接口，刷新本页后即可管理节点。')) + '</p>' +
      '</div>';
  },

  _kpiHtml: function(iface) {
    var rate = iface.totalRate || 0;

    return '<div class="wt-kpis">' +
      kpiCard(_('节点总数'), String(iface.peers.length), iface.peers.length ? _('已纳入拓扑管理') : _('暂无节点'), 'muted') +
      kpiCard(_('在线节点'), String(iface.online), _('180 秒内有握手'), iface.online ? 'good' : 'muted') +
      kpiCard(_('累计流量'), formatBytes(iface.traffic), _('接收 + 发送'), 'brand') +
      kpiCard(_('实时速率'), formatRate(rate), _('链路速率合计'), rate > 0 ? 'good' : 'muted') +
      '</div>';
  },

  _topologyHtml: function(iface) {
    var peers = iface.peers;
    var count = peers.length;
    var positions = [];
    var cx = 460;
    var cy = 250;
    var rx = 332;
    var ry = 148;
    var html;

    for (var i = 0; i < count; i++) {
      var angle = count === 1 ? 0 : (-Math.PI / 2 + i * (2 * Math.PI / count));

      positions.push({
        peer: peers[i],
        x: cx + Math.cos(angle) * rx,
        y: cy + Math.sin(angle) * ry
      });
    }

    html = '<div class="wt-topo wt-card">' +
      '<div class="wt-topo-head">' +
      '<div><h2>' + esc(_('实时星型拓扑')) + '</h2><p>' + esc(_('绿色为 180 秒内在线，黄色为握手超时，灰色为离线；点击节点可定位卡片。')) + '</p></div>' +
      '<span class="wt-section-count">' + count + ' ' + esc(_('个节点')) + '</span>' +
      '</div>' +
      '<svg class="wt-topo-svg" viewBox="0 0 ' + SVG_WIDTH + ' ' + SVG_HEIGHT + '" role="img" aria-label="' + esc(_('WireGuard 星型拓扑')) + '">' +
      '<defs>' +
      '<radialGradient id="wt-core-glow" cx="50%" cy="50%" r="50%">' +
      '<stop class="wt-grad-stop-a" offset="0%"/>' +
      '<stop class="wt-grad-stop-b" offset="100%"/>' +
      '</radialGradient>' +
      '</defs>' +
      '<ellipse class="wt-orbit" cx="' + cx + '" cy="' + cy + '" rx="' + rx + '" ry="' + ry + '"/>' +
      '<circle class="wt-core-glow" cx="' + cx + '" cy="' + cy + '" r="110"/>';

    positions.forEach(function(position) {
      var dx = position.x - cx;
      var dy = position.y - cy;
      var distance = Math.sqrt(dx * dx + dy * dy);
      var rate = position.peer.rate || 0;
      var active = rate > 0;
      var tone = position.peer.status.tone;
      var x1;
      var y1;
      var x2;
      var y2;
      var mx;
      var my;
      var rateX;
      var rateY;
      var anchor;

      if (!distance)
        distance = 1;

      x1 = cx + dx / distance * 52;
      y1 = cy + dy / distance * 52;
      x2 = position.x - dx / distance * 30;
      y2 = position.y - dy / distance * 30;

      html += '<line class="wt-link wt-tone-' + esc(tone) + (active ? ' is-active' : '') + '" x1="' + x1.toFixed(1) + '" y1="' + y1.toFixed(1) + '" x2="' + x2.toFixed(1) + '" y2="' + y2.toFixed(1) + '"/>';

      if (active) {
        mx = (x1 + x2) / 2;
        my = (y1 + y2) / 2;

        if (Math.abs(dx) < 90) {
          rateX = mx + 12;
          rateY = my + 4;
          anchor = 'start';
        }
        else {
          rateX = mx;
          rateY = my - 10;
          anchor = 'middle';
        }

        html += '<text class="wt-link-rate wt-tone-' + esc(tone) + '" x="' + rateX.toFixed(1) + '" y="' + rateY.toFixed(1) + '" text-anchor="' + anchor + '">' + esc(formatRate(rate)) + '</text>';
      }
    });

    html += '<g class="wt-core">' +
      '<circle class="wt-core-halo" cx="' + cx + '" cy="' + cy + '" r="66"/>' +
      '<circle class="wt-core-ring" cx="' + cx + '" cy="' + cy + '" r="48"/>' +
      '<circle class="wt-core-disc" cx="' + cx + '" cy="' + cy + '" r="40"/>' +
      '<text class="wt-core-title" x="' + cx + '" y="' + (cy - 4) + '">' + esc(iface.name) + '</text>' +
      '<text class="wt-core-sub" x="' + cx + '" y="' + (cy + 16) + '">WireGuard</text>' +
      '</g>';

    positions.forEach(function(position) {
      var peer = position.peer;
      var tone = peer.status.tone;
      var label = shorten(peer.name, 16);
      var address = peerAddressLabel(peer);
      var initial = initialOf(peer.name);
      var dy = position.y - cy;
      var topArc = dy < -95;
      var labelY = topArc ? (position.y - 54) : (position.y + 44);
      var ipY = topArc ? (position.y - 38) : (position.y + 58);

      html += '<g class="wt-node wt-tone-' + esc(tone) + '" data-wt-peer="' + esc(peer.key) + '" tabindex="0" role="button" aria-label="' + esc(peer.name + ' ' + peer.status.label) + '">' +
        '<circle class="wt-node-halo" cx="' + position.x.toFixed(1) + '" cy="' + position.y.toFixed(1) + '" r="36"/>' +
        '<circle class="wt-node-ring" cx="' + position.x.toFixed(1) + '" cy="' + position.y.toFixed(1) + '" r="27"/>' +
        '<circle class="wt-node-disc" cx="' + position.x.toFixed(1) + '" cy="' + position.y.toFixed(1) + '" r="22"/>' +
        '<text class="wt-node-initial" x="' + position.x.toFixed(1) + '" y="' + position.y.toFixed(1) + '">' + esc(initial) + '</text>' +
        '<circle class="wt-node-status" cx="' + (position.x + 20).toFixed(1) + '" cy="' + (position.y - 20).toFixed(1) + '" r="5"/>' +
        '<text class="wt-node-label" x="' + position.x.toFixed(1) + '" y="' + labelY.toFixed(1) + '">' + esc(label) + '</text>' +
        '<text class="wt-node-ip" x="' + position.x.toFixed(1) + '" y="' + ipY.toFixed(1) + '">' + esc(address) + '</text>' +
        '</g>';
    });

    if (!positions.length)
      html += '<text class="wt-empty-svg" x="' + cx + '" y="330">' + esc(_('暂无节点，点击「+ 新建节点」开始')) + '</text>';

    html += '</svg></div>';
    return html;
  },

  _peerGridHtml: function(iface) {
    if (!iface.peers.length)
      return '<div class="wt-subempty">' + esc(_('当前接口还没有节点，点击「+ 新建节点」创建第一个 Peer。')) + '</div>';

    return '<div class="wt-peer-grid">' + iface.peers.map(function(peer) {
      return peerCardHtml(peer, iface);
    }).join('') + '</div>';
  },

  _bindContent: function() {
    var self = this;
    var svg = this._content.querySelector('.wt-topo-svg');

    if (svg) {
      svg.addEventListener('click', function(event) {
        var node = closestAttr(event.target, 'data-wt-peer');

        if (node)
          self._selectPeer(node.getAttribute('data-wt-peer'), true);
      });

      svg.addEventListener('keydown', function(event) {
        var node = closestAttr(event.target, 'data-wt-peer');

        if (node && (event.key === 'Enter' || event.key === ' ')) {
          event.preventDefault();
          self._selectPeer(node.getAttribute('data-wt-peer'), true);
        }
      });
    }

    var grid = this._content.querySelector('.wt-peer-grid');

    if (grid) {
      grid.addEventListener('click', function(event) {
        var actionNode = closestAttr(event.target, 'data-wt-action');

        if (actionNode) {
          var actionCard = closestAttr(event.target, 'data-wt-peer-card');

          if (!actionCard)
            return;

          var peer = self._findPeer(actionCard.getAttribute('data-wt-peer-card'));

          if (!peer)
            return;

          var action = actionNode.getAttribute('data-wt-action');

          if (action === 'export')
            self._showExport(peer);
          else if (action === 'edit')
            self._showEditor(peer);
          else if (action === 'toggle')
            self._togglePeer(peer);
          else if (action === 'delete')
            self._confirmDelete(peer);

          return;
        }

        var card = closestAttr(event.target, 'data-wt-peer-card');

        if (card)
          self._selectPeer(card.getAttribute('data-wt-peer-card'), false);
      });
    }
  },

  _findPeer: function(key) {
    var iface = this._active();

    if (!iface)
      return null;

    for (var i = 0; i < iface.peers.length; i++) {
      if (iface.peers[i].key === key)
        return iface.peers[i];
    }

    return null;
  },

  _findPeerByPublicKey: function(publicKey) {
    var iface = this._active();

    if (!iface)
      return null;

    for (var i = 0; i < iface.peers.length; i++) {
      if (iface.peers[i].publicKey === publicKey)
        return iface.peers[i];
    }

    return null;
  },

  _selectPeer: function(key, scroll) {
    this._selectedKey = key;
    this._applySelection();

    if (!scroll)
      return;

    var cards = this._content.querySelectorAll('[data-wt-peer-card]');

    for (var i = 0; i < cards.length; i++) {
      if (cards[i].getAttribute('data-wt-peer-card') === key) {
        if (cards[i].scrollIntoView)
          cards[i].scrollIntoView({ block: 'nearest', behavior: 'smooth' });

        break;
      }
    }
  },

  _applySelection: function() {
    var key = this._selectedKey;
    var nodes = this._content.querySelectorAll('[data-wt-peer]');
    var cards = this._content.querySelectorAll('[data-wt-peer-card]');

    Array.prototype.forEach.call(nodes, function(node) {
      if (node.getAttribute('data-wt-peer') === key)
        node.classList.add('is-selected');
      else
        node.classList.remove('is-selected');
    });

    Array.prototype.forEach.call(cards, function(card) {
      if (card.getAttribute('data-wt-peer-card') === key)
        card.classList.add('is-selected');
      else
        card.classList.remove('is-selected');
    });
  },

  _showExport: function(peer) {
    var self = this;
    var iface = this._active();

    if (!iface || !peer)
      return;

    var endpointDefault = iface.savedEndpoint || this._suggestEndpoint(iface);
    var mtuDefault = iface.mtu || '';
    var privateDefault = peer.privateKey || '';
    var customDefault = peer.allowedIps.join(', ');
    var wgSubnets = wgSubnetsOf(iface);
    var mode = 'lan';
    var dnsTouched = false;
    var privateInput = textInput(privateDefault, _('客户端私钥（用于生成配置文件）'));
    var serverInput = textInput(iface.publicKey || '', _('服务器公钥（自动探测）'));
    var endpointInput = textInput(endpointDefault, _('公网地址:监听端口'));
    var mtuInput = textInput(mtuDefault, _('接口 MTU'));
    var dnsInput = textInput('', _('全局出口自动填入'));
    var customInput = textInput(customDefault, _('例如：LAN 网段, 0.0.0.0/0'));
    var qrNode = E('div', { 'class': 'wt-qr' });
    var confNode = E('pre', { 'class': 'wt-conf' });
    var hintNode = E('div', { 'class': 'wt-export-hint' });
    var tabDefs = [
      { key: 'lan', label: _('仅内网分流') },
      { key: 'global', label: _('全局出口') },
      { key: 'custom', label: _('自定义') }
    ];
    var tabButtons = [];
    var customField = E('label', { 'class': 'wt-field wt-custom-field' }, [
      E('span', { 'class': 'wt-field-label' }, [ _('自定义 AllowedIPs') ]),
      customInput
    ]);

    tabDefs.forEach(function(definition) {
      var button = E('button', {
        'class': 'wt-export-tab' + (definition.key === mode ? ' is-active' : ''),
        'type': 'button',
        'role': 'tab',
        'data-wt-mode': definition.key,
        'aria-selected': definition.key === mode ? 'true' : 'false'
      }, [ definition.label ]);

      button.addEventListener('click', function() {
        mode = definition.key;

        if (!dnsTouched)
          dnsInput.value = mode === 'global' ? (iface.lan.gateway || '') : '';

        tabButtons.forEach(function(other) {
          other.classList.toggle('is-active', other === button);
          other.setAttribute('aria-selected', other === button ? 'true' : 'false');
        });

        update();
      });

      tabButtons.push(button);
    });

    function allowedForMode() {
      if (mode === 'lan') {
        var parts = [];

        if (iface.lan.cidr)
          parts.push(iface.lan.cidr);

        wgSubnets.ipv4.forEach(function(entry) {
          parts.push(entry);
        });

        if (iface.lan.ipv6Cidr)
          parts.push(iface.lan.ipv6Cidr);

        wgSubnets.ipv6.forEach(function(entry) {
          parts.push(entry);
        });

        return uniqueList(parts).join(', ');
      }

      if (mode === 'global')
        return '0.0.0.0/0, ::/0';

      return splitTokens(customInput.value).join(', ');
    }

    function buildConf() {
      var lines = [];
      var privateKey = privateInput.value.trim();
      var address = peerAddressCidr(peer);
      var mtu = mtuInput.value.trim();
      var dns = dnsInput.value.trim();
      var allowed = allowedForMode();
      var endpoint = endpointInput.value.trim();
      var serverKey = serverInput.value.trim();
      var keepalive = peer.keepalive || '25';

      lines.push('[Interface]');
      lines.push('PrivateKey = ' + (privateKey || _('<请填写客户端私钥>')));
      if (address)
        lines.push('Address = ' + address);
      if (dns)
        lines.push('DNS = ' + dns);
      if (mtu)
        lines.push('MTU = ' + mtu);
      lines.push('');
      lines.push('[Peer]');
      lines.push('PublicKey = ' + (serverKey || _('<请填写服务器公钥>')));
      if (peer.presharedKey)
        lines.push('PresharedKey = ' + peer.presharedKey);
      if (allowed)
        lines.push('AllowedIPs = ' + allowed);
      if (endpoint)
        lines.push('Endpoint = ' + endpoint);
      if (keepalive)
        lines.push('PersistentKeepalive = ' + keepalive);

      return lines.join('\n');
    }

    function update() {
      var conf = buildConf();
      var hasPrivate = !!privateInput.value.trim();
      var warnings = [];

      confNode.textContent = conf;

      if (!hasPrivate) {
        qrNode.innerHTML = '<div class="wt-qr-error">' + esc(_('当前未读取到客户端私钥，请在右侧粘贴或保存私钥后自动生成二维码')) + '</div>';
      }
      else {
        try {
          var svg = uqr.renderSVG(conf, { pixelSize: 4, whiteColor: '#ffffff', blackColor: '#111827' });

          if (svg && svg.nodeType) {
            qrNode.innerHTML = '';
            qrNode.appendChild(svg);
          }
          else {
            qrNode.innerHTML = normalizeQrSvg(svg);
          }
        }
        catch (error) {
          qrNode.innerHTML = '<div class="wt-qr-error">' + esc(_('二维码生成失败：') + errText(error)) + '</div>';
        }
      }

      if (!hasPrivate)
        warnings.push(_('缺少客户端私钥'));

      if (!serverInput.value.trim())
        warnings.push(_('缺少服务器公钥'));

      if (!endpointInput.value.trim())
        warnings.push(_('缺少 Endpoint'));

      if (!peerAddressCidr(peer))
        warnings.push(_('缺少隧道地址'));

      if (mode === 'lan' && !iface.lan.cidr && !iface.lan.ipv6Cidr && !wgSubnets.ipv4.length && !wgSubnets.ipv6.length)
        warnings.push(_('未探测到 LAN 或 WireGuard 网段，请改用自定义模板'));

      hintNode.textContent = warnings.length
        ? _('提示：') + warnings.join('、') + _('，生成的配置需补全后才能连接。')
        : _('配置已在本地生成，不会上传到任何服务器。');
      hintNode.classList.toggle('is-warning', warnings.length > 0);
      customField.classList.toggle('is-hidden', mode !== 'custom');
    }

    privateInput.addEventListener('input', update);
    serverInput.addEventListener('input', update);
    endpointInput.addEventListener('input', update);
    mtuInput.addEventListener('input', update);
    dnsInput.addEventListener('input', function() {
      dnsTouched = true;
      update();
    });
    customInput.addEventListener('input', update);

    var saveKeyButton = null;

    if (iface.managed && peer.publicKey) {
      saveKeyButton = E('button', { 'class': 'wt-mini-button', 'type': 'button' }, [ _('保存私钥到路由器') ]);
      saveKeyButton.addEventListener('click', function() {
        var keyVal = privateInput.value.trim();

        saveKeyButton.disabled = true;

        ensureTopoSection(iface.name).then(function() {
          setOrUnset('wg_topo', iface.name, 'peerkey_' + hashKey(peer.publicKey), keyVal);
          return uci.save();
        }).then(function() {
          return uci.apply();
        }).then(function() {
          peer.privateKey = keyVal;
          notify(keyVal ? _('私钥已保存到 wg_topo，后续可直接导出二维码') : _('已从 wg_topo 清除该节点私钥'));
        }).catch(function(error) {
          notify(_('保存私钥失败：') + errText(error), 'danger');
        }).then(function() {
          saveKeyButton.disabled = false;
        });
      });
    }

    var privateGroupChildren = [
      formField(_('客户端私钥'), privateInput, _('服务器默认不保存既有节点私钥；粘贴后可点击下方按钮保存在 wg_topo'))
    ];

    if (saveKeyButton)
      privateGroupChildren.push(E('div', { 'class': 'wt-inline-actions' }, [ saveKeyButton ]));

    var copyButton = E('button', { 'class': 'wt-button', 'type': 'button' }, [ _('复制配置') ]);
    var downloadButton = E('button', { 'class': 'wt-button wt-button-primary', 'type': 'button' }, [ _('下载 .conf') ]);

    copyButton.addEventListener('click', function() {
      copyText(buildConf()).then(function() {
        notify(_('配置已复制'));
      }).catch(function() {
        notify(_('复制失败，请手动选择文本'), 'danger');
      });
    });

    downloadButton.addEventListener('click', function() {
      downloadConf(exportFilename(iface, peer), buildConf());
    });

    var content = E('div', { 'class': 'wt-export' }, [
      E('div', { 'class': 'wt-export-tabs', 'role': 'tablist' }, tabButtons),
      E('div', { 'class': 'wt-export-grid' }, [
        E('div', { 'class': 'wt-export-preview' }, [ qrNode, hintNode ]),
        E('div', { 'class': 'wt-export-form' }, privateGroupChildren.concat([
          formField(_('服务器公钥'), serverInput, _('自动从接口信息读取，缺失时可手动粘贴')),
          formField(_('Endpoint'), endpointInput, _('自动带入已保存的公网 Endpoint 或探测候选')),
          E('div', { 'class': 'wt-field-row' }, [
            formField('MTU', mtuInput),
            formField('DNS', dnsInput, _('仅内网分流默认留空，全局出口自动填入 LAN 网关'))
          ]),
          customField
        ]))
      ]),
      E('div', { 'class': 'wt-export-actions' }, [ copyButton, downloadButton ]),
      confNode
    ]);

    var footer = E('div', { 'class': 'wt-modal-footer right' }, [
      E('button', {
        'class': 'btn cbi-button cbi-button-neutral',
        'type': 'button',
        'click': function() { ui.hideModal(); }
      }, [ _('关闭') ])
    ]);

    update();

    ui.showModal(_('导出节点配置') + ' · ' + peer.name, [ content, footer ], 'wt-modal-wide');
  },

  _showEditor: function(peer) {
    var self = this;
    var iface = this._active();

    if (!iface || !iface.managed)
      return;

    var isEdit = !!peer;
    var suggestion = suggestAddresses(iface, peer);
    var primary4 = extractFamilyAddress(peer, 4);
    var primary6 = extractFamilyAddress(peer, 6);
    var extra = extractExtraAllowed(peer);
    var nameInput = textInput(peer ? peer.name : '', _('例如：手机 / 笔记本'));
    var v4Input = textInput(isEdit ? primary4 : suggestion.ipv4, _('自动分配，例如 IPv4/32'));
    var v6Input = textInput(isEdit ? primary6 : suggestion.ipv6, _('自动分配，例如 IPv6/128'));
    var extraInput = textInput(extra, _('可选，例如远端 LAN 网段'));
    var pubInput = textInput(peer ? peer.publicKey : '', _('自动生成，或粘贴客户端公钥'));
    var privInput = textInput(peer ? peer.privateKey : '', _('自动生成，用于导出客户端配置'));
    var pskInput = textInput(peer ? peer.presharedKey : '', _('可选，预共享密钥'));
    var keepInput = textInput(peer ? peer.keepalive : '', _('可选，例如 25'));
    var hostInput = textInput(peer ? peer.endpointHost : '', _('可选，漫游端留空'));
    var portInput = textInput(peer ? peer.endpointPort : '', _('可选，对端固定端口'));
    var routeInput = E('input', { 'type': 'checkbox' });
    var enabledInput = E('input', { 'type': 'checkbox' });
    var generateKeyButton = E('button', { 'class': 'wt-mini-button', 'type': 'button' }, [ _('生成密钥对') ]);
    var generatePskButton = E('button', { 'class': 'wt-mini-button', 'type': 'button' }, [ _('生成 PSK') ]);
    var allocateButton = E('button', { 'class': 'wt-mini-button', 'type': 'button' }, [ _('重新分配地址') ]);
    var busy = false;

    routeInput.checked = peer ? peer.routeAllowed : true;
    enabledInput.checked = peer ? !peer.disabled : true;

    function runKeyPair() {
      if (busy)
        return;

      busy = true;
      generateKeyButton.disabled = true;

      callGenerateKeyPair().then(function(result) {
        var keys = extractKeys(result);

        if (keys.privateKey)
          privInput.value = keys.privateKey;

        if (keys.publicKey)
          pubInput.value = keys.publicKey;

        notify(_('已生成 WireGuard 密钥对'));
      }).catch(function(error) {
        notify(_('密钥生成失败：') + errText(error), 'danger');
      }).then(function() {
        busy = false;
        generateKeyButton.disabled = false;
      });
    }

    function runPsk() {
      generatePskButton.disabled = true;

      callGeneratePsk().then(function(result) {
        var psk = extractPsk(result);

        if (psk)
          pskInput.value = psk;

        notify(_('已生成预共享密钥'));
      }).catch(function(error) {
        notify(_('PSK 生成失败：') + errText(error), 'danger');
      }).then(function() {
        generatePskButton.disabled = false;
      });
    }

    generateKeyButton.addEventListener('click', runKeyPair);
    generatePskButton.addEventListener('click', runPsk);

    allocateButton.addEventListener('click', function() {
      var result = suggestAddresses(iface, peer);

      v4Input.value = result.ipv4;
      v6Input.value = result.ipv6;
    });

    if (!isEdit) {
      window.setTimeout(function() {
        runKeyPair();
        runPsk();
      }, 0);
    }

    var content = E('div', { 'class': 'wt-editor' }, [
      E('div', { 'class': 'wt-editor-head' }, [
        E('div', {}, [
          E('div', { 'class': 'wt-editor-kicker' }, [ iface.name + ' · PEER' ]),
          E('h3', {}, [ isEdit ? _('编辑节点') : _('新建节点') ]),
          E('p', {}, [ _('密钥与地址自动生成，可随时调整；保存后会写入 UCI 并应用网络配置。') ])
        ]),
        E('span', { 'class': 'wt-badge wt-tone-' + (isEdit ? 'muted' : 'good') }, [ isEdit ? _('编辑') : _('新建') ])
      ]),
      E('div', { 'class': 'wt-editor-grid' }, [
        editorGroup(_('基本信息'), [
          formField(_('节点名称'), nameInput, _('用于拓扑与卡片展示')),
          checkField(_('启用该节点'), enabledInput),
          checkField(_('路由 AllowedIPs'), routeInput, _('开启后由 WireGuard 自动添加路由'))
        ]),
        editorGroup(_('隧道地址'), [
          formField('IPv4', v4Input, _('留空表示不分配 IPv4')),
          formField('IPv6', v6Input, _('留空表示不分配 IPv6')),
          formField(_('额外 AllowedIPs'), extraInput, _('可选，多个网段用空格或逗号分隔')),
          allocateButton
        ]),
        editorGroup(_('密钥与加密'), [
          formField(_('公钥'), pubInput),
          formField(_('私钥'), privInput, _('服务器通常不保存客户端私钥，本页会保存在 wg_topo 以便导出')),
          formField(_('预共享密钥 PSK'), pskInput),
          E('div', { 'class': 'wt-inline-actions' }, [ generateKeyButton, generatePskButton ])
        ]),
        editorGroup(_('连接参数'), [
          formField(_('持久保活'), keepInput, _('例如 25，留空则不写入')),
          formField(_('对端固定 Endpoint 地址'), hostInput, _('仅当服务器主动连接对端时需要，手机/电脑漫游端留空')),
          formField(_('对端固定 Endpoint 端口'), portInput),
          E('span', { 'class': 'wt-field-hint' }, [ _('公钥、AllowedIPs 与地址会写入 network；私钥仅保存在 wg_topo 供导出使用。') ])
        ])
      ])
    ]);

    var cancelButton = E('button', {
      'class': 'btn cbi-button cbi-button-reset',
      'type': 'button',
      'click': function() { ui.hideModal(); }
    }, [ _('取消') ]);

    var saveButton = E('button', {
      'class': 'btn cbi-button cbi-button-apply',
      'type': 'button'
    }, [ _('保存') ]);

    saveButton.addEventListener('click', function() {
      if (self._editorSaving)
        return;

      var values = null;

      try {
        values = collectPeerValues(iface, {
          name: nameInput.value,
          ipv4: v4Input.value,
          ipv6: v6Input.value,
          extra: extraInput.value,
          publicKey: pubInput.value,
          privateKey: privInput.value,
          presharedKey: pskInput.value,
          keepalive: keepInput.value,
          endpointHost: hostInput.value,
          endpointPort: portInput.value,
          routeAllowed: routeInput.checked,
          enabled: enabledInput.checked
        });
      }
      catch (error) {
        notify(errText(error), 'danger');
        return;
      }

      self._editorSaving = true;
      saveButton.disabled = true;

      self._savePeer(peer, iface, values).then(function(saved) {
        self._editorSaving = false;
        saveButton.disabled = false;
        ui.hideModal();

        self._activeName = iface.name;

        self._reload().then(function() {
          if (isEdit)
            return;

          var savedPeer = self._findPeerByPublicKey(saved.publicKey) || saved.peer;

          if (savedPeer)
            self._showExport(savedPeer);
        }).catch(function(error) {
          notify(_('刷新失败：') + errText(error), 'danger');
        });
      }).catch(function(error) {
        self._editorSaving = false;
        saveButton.disabled = false;
        notify(_('保存失败：') + errText(error), 'danger');
      });
    });

    var footer = E('div', { 'class': 'wt-modal-footer right' }, [ cancelButton, saveButton ]);

    ui.showModal((isEdit ? _('编辑节点') : _('新建节点')) + ' · ' + iface.name, [ content, footer ], 'wt-modal-wide');
  },

  _savePeer: function(peer, iface, values) {
    var sectionId = peer && peer.section ? peer.section : null;
    var sectionPromise;

    try {
      sectionPromise = sectionId
        ? Promise.resolve(sectionId)
        : Promise.resolve(uci.add('network', 'wireguard_' + iface.name));
    }
    catch (error) {
      return Promise.reject(error);
    }

    return sectionPromise.then(function(sid) {
      sectionId = sid || sectionId;

      setOrUnset('network', sectionId, 'description', values.name);
      setOrUnset('network', sectionId, 'public_key', values.publicKey);
      setOrUnset('network', sectionId, 'preshared_key', values.presharedKey);
      setOrUnset('network', sectionId, 'allowed_ips', values.allowedIps);
      setOrUnset('network', sectionId, 'route_allowed_ips', values.routeAllowed ? '1' : '0');
      setOrUnset('network', sectionId, 'persistent_keepalive', values.keepalive);
      setOrUnset('network', sectionId, 'endpoint_host', values.endpointHost);
      setOrUnset('network', sectionId, 'endpoint_port', values.endpointPort);
      setOrUnset('network', sectionId, 'disabled', values.enabled ? '0' : '1');

      if (peer && peer.section && uciGet('network', sectionId, 'private_key'))
        setOrUnset('network', sectionId, 'private_key', values.privateKey);

      return ensureTopoSection(iface.name).then(function() {
        if (peer && peer.publicKey && peer.publicKey !== values.publicKey)
          unsetOption('wg_topo', iface.name, 'peerkey_' + hashKey(peer.publicKey));

        if (values.privateKey)
          uci.set('wg_topo', iface.name, 'peerkey_' + hashKey(values.publicKey), values.privateKey);
        else
          unsetOption('wg_topo', iface.name, 'peerkey_' + hashKey(values.publicKey));

        return uci.save();
      });
    }).then(function() {
      return uci.apply();
    }).then(function() {
      notify(_('节点已保存'));

      return {
        publicKey: values.publicKey,
        peer: makePeer(iface.name, sectionId, {
          description: values.name,
          public_key: values.publicKey,
          preshared_key: values.presharedKey,
          allowed_ips: values.allowedIps,
          route_allowed_ips: values.routeAllowed ? '1' : '0',
          persistent_keepalive: values.keepalive,
          endpoint_host: values.endpointHost,
          endpoint_port: values.endpointPort,
          disabled: values.enabled ? '0' : '1'
        }, null, values.privateKey)
      };
    });
  },

  _togglePeer: function(peer) {
    var self = this;

    if (!peer.section)
      return;

    try {
      uci.set('network', peer.section, 'disabled', peer.disabled ? '0' : '1');
    }
    catch (error) {
      notify(_('操作失败：') + errText(error), 'danger');
      return;
    }

    uci.save().then(function() {
      return uci.apply();
    }).then(function() {
      notify(peer.disabled ? _('节点已启用') : _('节点已停用'));
      return self._reload();
    }).catch(function(error) {
      notify(_('操作失败：') + errText(error), 'danger');
    });
  },

  _confirmDelete: function(peer) {
    var self = this;
    var deleting = false;
    var content = E('div', { 'class': 'wt-confirm' }, [
      E('p', {}, [ _('确定删除节点 ') + peer.name + _(' 吗？该操作会同时移除对应的 WireGuard Peer 配置。') ]),
      E('p', { 'class': 'wt-confirm-danger' }, [ _('删除后无法恢复。') ])
    ]);

    var cancelButton = E('button', {
      'class': 'btn cbi-button cbi-button-reset',
      'type': 'button',
      'click': function() { ui.hideModal(); }
    }, [ _('取消') ]);

    var deleteButton = E('button', {
      'class': 'btn cbi-button cbi-button-remove',
      'type': 'button'
    }, [ _('删除') ]);

    deleteButton.addEventListener('click', function() {
      if (deleting)
        return;

      deleting = true;
      deleteButton.disabled = true;

      try {
        uci.remove('network', peer.section);

        var iface = self._active();

        if (iface && peer.publicKey)
          unsetOption('wg_topo', iface.name, 'peerkey_' + hashKey(peer.publicKey));
      }
      catch (error) {
        deleting = false;
        deleteButton.disabled = false;
        notify(_('删除失败：') + errText(error), 'danger');
        return;
      }

      uci.save().then(function() {
        return uci.apply();
      }).then(function() {
        ui.hideModal();
        notify(_('节点已删除'));
        return self._reload();
      }).catch(function(error) {
        deleting = false;
        deleteButton.disabled = false;
        notify(_('删除失败：') + errText(error), 'danger');
      });
    });

    var footer = E('div', { 'class': 'wt-modal-footer right' }, [ cancelButton, deleteButton ]);

    ui.showModal(_('删除节点'), [ content, footer ], 'wt-modal-sm');
  }
});
