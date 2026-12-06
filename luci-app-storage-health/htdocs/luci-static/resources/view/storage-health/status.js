'use strict';
'require view';
'require fs';
'require poll';

var INFO_BIN = '/usr/libexec/storage-health-info';

var CSS = `
.sh-view {
  --sh-text: var(--text, #172033);
  --sh-muted: var(--text-muted, #68738a);
  --sh-hairline: var(--hairline, rgba(23, 32, 51, .12));
  --sh-surface: var(--surface, rgba(255, 255, 255, .9));
  --sh-sunken: var(--surface-sunken, rgba(241, 245, 251, .82));
  --sh-brand: var(--brand, #4b78ef);
  --sh-good: #138a63;
  --sh-warn: #c27a08;
  --sh-bad: #cf4654;
  --sh-radius: 20px;
  --sh-shadow: 0 20px 55px rgba(29, 48, 78, .09);
  max-width: 1480px;
  margin: 0 auto;
  padding: 18px 18px 54px;
  color: var(--sh-text);
  font-size: 14px;
  line-height: 1.55;
}

.sh-view * {
  box-sizing: border-box;
}

.sh-view h1,
.sh-view h2,
.sh-view h3,
.sh-view h4,
.sh-view p,
.sh-view ul,
.sh-view dl,
.sh-view dd {
  margin: 0;
  color: inherit;
}

.sh-view button,
.sh-view a {
  font: inherit;
}

.sh-view button {
  cursor: pointer;
}

.sh-page-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 22px;
  flex-wrap: wrap;
  padding: 4px 4px 20px;
}

.sh-page-heading {
  max-width: 760px;
}

.sh-eyebrow {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 7px;
  color: var(--sh-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .13em;
  text-transform: uppercase;
}

.sh-eyebrow-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--sh-brand);
  box-shadow: 0 0 0 5px rgba(75, 120, 239, .12);
}

.sh-page-title {
  font-size: 30px;
  font-weight: 700;
  letter-spacing: -.035em;
  line-height: 1.15;
}

.sh-page-subtitle {
  max-width: 680px;
  margin-top: 8px !important;
  color: var(--sh-muted);
  font-size: 13px;
}

.sh-head-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.sh-head-pill {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 34px;
  padding: 7px 13px;
  border: 1px solid var(--sh-hairline);
  border-radius: 999px;
  background: var(--sh-sunken);
  color: var(--sh-muted);
  font-size: 12px;
  white-space: nowrap;
}

.sh-live-dot {
  position: relative;
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--sh-good);
}

.sh-live-dot::after {
  content: "";
  position: absolute;
  inset: -4px;
  border: 1px solid var(--sh-good);
  border-radius: 50%;
  opacity: .3;
  animation: sh-pulse 2.4s ease-out infinite;
}

@keyframes sh-pulse {
  0% { transform: scale(.65); opacity: .45; }
  70%, 100% { transform: scale(1.55); opacity: 0; }
}

.sh-tabs-shell {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 18px;
  overflow-x: auto;
  padding: 2px;
}

.sh-tabs {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  width: max-content;
  padding: 5px;
  border: 1px solid var(--sh-hairline);
  border-radius: 999px;
  background: var(--sh-sunken);
}

.sh-tab {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  min-height: 36px;
  padding: 7px 14px;
  border: 0;
  border-radius: 999px;
  background: transparent;
  color: var(--sh-muted);
  font-size: 13px;
  font-weight: 600;
  white-space: nowrap;
  transition: color .18s ease, background .18s ease, box-shadow .18s ease;
}

.sh-tab:hover {
  color: var(--sh-text);
  background: rgba(127, 140, 165, .1);
}

.sh-tab:focus-visible {
  outline: 2px solid var(--sh-brand);
  outline-offset: 2px;
}

.sh-tab.is-active {
  background: var(--sh-brand);
  color: var(--on-brand, #fff);
  box-shadow: 0 7px 18px rgba(39, 75, 170, .22);
}

.sh-tab-count {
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

.sh-tab.is-active .sh-tab-count {
  background: rgba(255, 255, 255, .2);
}

.sh-card {
  position: relative;
  border: 1px solid var(--sh-hairline);
  border-radius: var(--sh-radius);
  background: var(--sh-surface);
  box-shadow: var(--sh-shadow);
}

body[data-bg] .sh-view .sh-card,
body[data-bg] .sh-view .sh-tabs,
body[data-bg] .sh-view .sh-head-pill {
  background: color-mix(in srgb, var(--surface) var(--main-bg-alpha, 67%), transparent);
  -webkit-backdrop-filter: blur(var(--main-bg-blur, 16px));
  backdrop-filter: blur(var(--main-bg-blur, 16px));
}

.sh-card::after {
  content: "";
  position: absolute;
  inset: 0;
  z-index: 0;
  pointer-events: none;
  border-radius: inherit;
  background: linear-gradient(145deg, rgba(255, 255, 255, .16), transparent 42%);
}

.sh-card > * {
  position: relative;
  z-index: 1;
}

.sh-tone-good {
  --tone: var(--sh-good);
  --tone-soft: rgba(19, 138, 99, .12);
}

.sh-tone-warn {
  --tone: var(--sh-warn);
  --tone-soft: rgba(194, 122, 8, .13);
}

.sh-tone-bad {
  --tone: var(--sh-bad);
  --tone-soft: rgba(207, 70, 84, .12);
}

.sh-tone-muted {
  --tone: var(--sh-muted);
  --tone-soft: rgba(104, 115, 138, .1);
}

.sh-color-good { color: var(--sh-good); }
.sh-color-warn { color: var(--sh-warn); }
.sh-color-bad { color: var(--sh-bad); }
.sh-color-muted { color: var(--sh-muted); }

.sh-hero {
  overflow: hidden;
  margin-bottom: 16px;
  padding: 27px 28px 24px 32px;
  border-left: 0;
}

.sh-hero::before {
  content: "";
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  z-index: 2;
  width: 5px;
  background: var(--tone);
  background: linear-gradient(180deg, var(--tone), color-mix(in srgb, var(--tone) 38%, transparent));
}

.sh-hero-top {
  display: grid;
  grid-template-columns: minmax(0, 1fr) auto;
  gap: 28px;
  align-items: center;
}

.sh-hero h2 {
  max-width: 860px;
  font-size: clamp(23px, 3vw, 34px);
  font-weight: 700;
  letter-spacing: -.035em;
  line-height: 1.17;
}

.sh-hero-subtitle {
  max-width: 800px;
  margin-top: 9px !important;
  color: var(--sh-muted);
  font-size: 13px;
}

.sh-notes {
  display: grid;
  gap: 8px;
  margin-top: 18px !important;
  padding: 0 !important;
  list-style: none;
}

.sh-note {
  display: flex;
  gap: 10px;
  align-items: flex-start;
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--tone) 26%, transparent);
  border-radius: 12px;
  background: var(--tone-soft);
}

.sh-note-icon {
  display: inline-grid;
  flex: 0 0 20px;
  width: 20px;
  height: 20px;
  place-items: center;
  margin-top: 1px;
  border-radius: 50%;
  background: var(--tone);
  color: #fff;
  font-size: 11px;
  font-weight: 800;
  line-height: 1;
}

.sh-note-copy {
  display: grid;
  gap: 1px;
  min-width: 0;
}

.sh-note-copy strong {
  color: var(--tone);
  font-size: 12px;
  font-weight: 700;
}

.sh-note-copy span {
  color: var(--sh-text);
  font-size: 12px;
  opacity: .82;
}

.sh-note-more {
  color: var(--sh-muted);
  font-size: 11px;
  padding-left: 4px;
}

.sh-grade-block {
  display: grid;
  justify-items: center;
  gap: 9px;
  min-width: 132px;
}

.sh-grade-ring {
  display: grid;
  width: 112px;
  height: 112px;
  place-items: center;
  padding: 7px;
  border-radius: 50%;
  background: conic-gradient(var(--tone) calc(var(--score, 0) * 1%), rgba(127, 140, 165, .16) 0);
  box-shadow: 0 12px 30px color-mix(in srgb, var(--tone) 18%, transparent);
}

.sh-grade-inner {
  display: grid;
  width: 100%;
  height: 100%;
  place-items: center;
  align-content: center;
  border-radius: 50%;
  background: var(--sh-sunken);
}

.sh-grade-letter {
  color: var(--tone);
  font-size: 42px;
  font-weight: 750;
  letter-spacing: -.07em;
  line-height: 1;
}

.sh-grade-caption {
  color: var(--sh-muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .1em;
  text-transform: uppercase;
}

.sh-grade-meta {
  color: var(--sh-muted);
  font-size: 11px;
  text-align: center;
}

.sh-quick-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
  margin-top: 22px;
}

.sh-quick {
  min-width: 0;
  padding: 11px 13px;
  border: 1px solid color-mix(in srgb, var(--sh-hairline) 72%, transparent);
  border-radius: 13px;
  background: var(--sh-sunken);
}

.sh-quick span {
  display: block;
  overflow: hidden;
  color: var(--sh-muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .07em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.sh-quick strong {
  display: block;
  overflow: hidden;
  margin-top: 3px;
  color: var(--sh-text);
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sh-kpis {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin: 16px 0 29px;
}

.sh-kpi {
  overflow: hidden;
  min-height: 122px;
  padding: 18px 19px;
}

.sh-kpi::before {
  content: "";
  position: absolute;
  top: 0;
  right: 0;
  left: 0;
  z-index: 2;
  height: 3px;
  background: linear-gradient(90deg, var(--tone, var(--sh-brand)), transparent 82%);
}

.sh-kpi-label {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  color: var(--sh-muted);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: .07em;
  text-transform: uppercase;
}

.sh-kpi-dot {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--tone, var(--sh-brand));
  box-shadow: 0 0 0 4px var(--tone-soft, rgba(75, 120, 239, .1));
}

.sh-kpi-value {
  overflow: hidden;
  margin-top: 11px;
  color: var(--sh-text);
  font-size: clamp(24px, 2.2vw, 31px);
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  letter-spacing: -.04em;
  line-height: 1.12;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sh-kpi-meta {
  margin-top: 6px;
  overflow: hidden;
  color: var(--sh-muted);
  font-size: 11px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sh-section {
  margin-top: 27px;
}

.sh-section-head {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  gap: 16px;
  margin: 0 4px 13px;
}

.sh-section-head h2 {
  font-size: 20px;
  font-weight: 700;
  letter-spacing: -.025em;
}

.sh-section-head p {
  margin-top: 3px !important;
  color: var(--sh-muted);
  font-size: 12px;
}

.sh-section-count {
  flex: 0 0 auto;
  padding: 5px 10px;
  border: 1px solid var(--sh-hairline);
  border-radius: 999px;
  color: var(--sh-muted);
  font-size: 11px;
  font-variant-numeric: tabular-nums;
}

.sh-device-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;
  align-items: stretch;
}

.sh-device-grid.is-single {
  grid-template-columns: minmax(0, 1fr);
}

.sh-device {
  container-type: inline-size;
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-width: 0;
  padding: 22px;
}

.sh-view .sh-device-head {
  position: static;
  z-index: auto;
  margin: 0;
  padding: 0;
  border: 0;
  background: transparent;
  -webkit-backdrop-filter: none;
  backdrop-filter: none;
  box-shadow: none;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 14px;
}

.sh-device-heading {
  min-width: 0;
}

.sh-device-kicker {
  margin-bottom: 3px;
  color: var(--sh-muted);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .12em;
  text-transform: uppercase;
}

.sh-device-head h3 {
  overflow-wrap: anywhere;
  font-size: 19px;
  font-weight: 700;
  letter-spacing: -.025em;
  line-height: 1.25;
}

.sh-device-sub {
  margin-top: 4px;
  color: var(--sh-muted);
  font-size: 11px;
  overflow-wrap: anywhere;
}

.sh-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 5px;
  width: max-content;
  max-width: 100%;
  min-height: 24px;
  padding: 3px 9px;
  border: 1px solid transparent;
  border-radius: 999px;
  color: var(--sh-muted);
  background: rgba(104, 115, 138, .1);
  font-size: 10px;
  font-weight: 800;
  letter-spacing: .035em;
  line-height: 1.2;
  text-transform: uppercase;
  white-space: nowrap;
}

.sh-badge.sh-tone-good {
  border-color: rgba(19, 138, 99, .18);
  color: var(--sh-good);
  background: var(--tone-soft);
}

.sh-badge.sh-tone-warn {
  border-color: rgba(194, 122, 8, .2);
  color: var(--sh-warn);
  background: var(--tone-soft);
}

.sh-badge.sh-tone-bad {
  border-color: rgba(207, 70, 84, .18);
  color: var(--sh-bad);
  background: var(--tone-soft);
}

.sh-chip-row {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

.sh-specs {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
}

.sh-spec {
  min-width: 0;
  padding: 10px 11px;
  border: 1px solid color-mix(in srgb, var(--sh-hairline) 74%, transparent);
  border-radius: 12px;
  background: var(--sh-sunken);
}

.sh-spec span {
  display: block;
  overflow: hidden;
  color: var(--sh-muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .045em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.sh-spec strong {
  display: block;
  overflow: hidden;
  margin-top: 2px;
  color: var(--sh-text);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sh-block {
  display: grid;
  gap: 11px;
  min-width: 0;
}

.sh-block-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.sh-block-head h4 {
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--sh-text);
  font-size: 12px;
  font-weight: 800;
  letter-spacing: .075em;
  text-transform: uppercase;
}

.sh-block-head h4::before {
  content: "";
  width: 4px;
  height: 13px;
  border-radius: 999px;
  background: var(--sh-brand);
}

.sh-block-note {
  color: var(--sh-muted);
  font-size: 10px;
}

.sh-meter-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;
}

.sh-meter {
  min-width: 0;
  padding: 12px;
  border: 1px solid color-mix(in srgb, var(--sh-hairline) 74%, transparent);
  border-radius: 13px;
  background: var(--sh-sunken);
}

.sh-meter-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 8px;
}

.sh-meter-head span {
  overflow: hidden;
  color: var(--sh-muted);
  font-size: 10px;
  font-weight: 750;
  letter-spacing: .06em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.sh-meter-head strong {
  color: var(--tone, var(--sh-text));
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  font-weight: 700;
  white-space: nowrap;
}

.sh-bar {
  overflow: hidden;
  height: 8px;
  margin-top: 10px;
  border-radius: 999px;
  background: rgba(127, 140, 165, .16);
}

.sh-bar > span {
  display: block;
  width: 0;
  height: 100%;
  border-radius: inherit;
  background: var(--tone);
  background: linear-gradient(90deg, color-mix(in srgb, var(--tone) 76%, #fff), var(--tone));
  transition: width .4s ease;
}

.sh-meter-hint {
  margin-top: 7px;
  overflow: hidden;
  color: var(--sh-muted);
  font-size: 10px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sh-metrics {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 9px;
}

.sh-metric {
  min-width: 0;
  padding: 11px 12px;
  border: 1px solid color-mix(in srgb, var(--sh-hairline) 70%, transparent);
  border-radius: 12px;
  background: var(--sh-sunken);
}

.sh-metric > span {
  display: block;
  overflow: hidden;
  color: var(--sh-muted);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: .045em;
  text-overflow: ellipsis;
  text-transform: uppercase;
  white-space: nowrap;
}

.sh-metric > strong {
  display: block;
  overflow: hidden;
  margin-top: 3px;
  color: var(--sh-text);
  font-size: 15px;
  font-variant-numeric: tabular-nums;
  font-weight: 680;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sh-metric > small {
  display: block;
  margin-top: 2px;
  overflow: hidden;
  color: var(--sh-muted);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sh-callout {
  padding: 10px 12px;
  border: 1px solid color-mix(in srgb, var(--tone, var(--sh-warn)) 24%, transparent);
  border-radius: 11px;
  background: var(--tone-soft, rgba(194, 122, 8, .1));
  color: var(--sh-text);
  font-size: 11px;
}

.sh-mounts {
  display: grid;
  gap: 8px;
}

.sh-mount {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) auto minmax(120px, .9fr);
  gap: 10px;
  align-items: center;
  min-width: 0;
  padding: 10px 11px;
  border: 1px solid color-mix(in srgb, var(--sh-hairline) 70%, transparent);
  border-radius: 12px;
  background: var(--sh-sunken);
}

.sh-mount-main {
  min-width: 0;
}

.sh-mount-main strong {
  display: block;
  overflow: hidden;
  color: var(--sh-text);
  font-size: 11px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sh-mount-main span {
  display: block;
  overflow: hidden;
  color: var(--sh-muted);
  font-size: 9px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sh-mount-usage {
  min-width: 0;
}

.sh-mount-numbers {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 6px;
  color: var(--sh-muted);
  font-size: 9px;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
}

.sh-mount .sh-bar {
  height: 5px;
  margin-top: 5px;
}

.sh-mono {
  font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace;
}

.sh-subempty {
  padding: 12px;
  border: 1px dashed var(--sh-hairline);
  border-radius: 12px;
  color: var(--sh-muted);
  font-size: 11px;
  text-align: center;
}

.sh-raw {
  margin-top: auto;
  border-top: 1px solid var(--sh-hairline);
  padding-top: 12px;
}

.sh-raw summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  cursor: pointer;
  color: var(--sh-muted);
  font-size: 11px;
  font-weight: 700;
  list-style: none;
  user-select: none;
}

.sh-raw summary::-webkit-details-marker {
  display: none;
}

.sh-raw-cue {
  display: inline-grid;
  width: 23px;
  height: 23px;
  place-items: center;
  border: 1px solid var(--sh-hairline);
  border-radius: 50%;
  background: var(--sh-sunken);
  font-size: 12px;
  transition: transform .18s ease;
}

.sh-raw[open] .sh-raw-cue {
  transform: rotate(180deg);
}

.sh-raw pre {
  max-height: 360px;
  margin: 12px 0 0;
  overflow: auto;
  padding: 13px;
  border: 1px solid var(--sh-hairline);
  border-radius: 12px;
  background: var(--sh-sunken);
  color: var(--sh-text);
  font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace;
  font-size: 10px;
  line-height: 1.55;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

.sh-empty {
  display: grid;
  justify-items: center;
  gap: 9px;
  padding: 50px 22px;
  text-align: center;
}

.sh-empty-mark {
  display: grid;
  width: 48px;
  height: 48px;
  place-items: center;
  border-radius: 16px;
  background: var(--sh-sunken);
  color: var(--sh-muted);
  font-size: 22px;
}

.sh-empty h2 {
  font-size: 19px;
}

.sh-empty p {
  max-width: 540px;
  color: var(--sh-muted);
  font-size: 12px;
}

.sh-error {
  display: grid;
  gap: 13px;
  max-width: 820px;
  margin-top: 18px;
  padding: 24px;
}

.sh-error h2 {
  font-size: 20px;
}

.sh-error p {
  color: var(--sh-muted);
  font-size: 13px;
}

.sh-error pre {
  max-height: 220px;
  margin: 0;
  overflow: auto;
  padding: 12px;
  border: 1px solid var(--sh-hairline);
  border-radius: 12px;
  background: var(--sh-sunken);
  color: var(--sh-bad);
  font-family: ui-monospace, SFMono-Regular, Consolas, "Liberation Mono", monospace;
  font-size: 11px;
  white-space: pre-wrap;
}

.sh-button {
  width: max-content;
  min-height: 36px;
  padding: 7px 15px;
  border: 1px solid var(--sh-hairline);
  border-radius: 999px;
  background: var(--sh-brand);
  color: var(--on-brand, #fff);
  font-size: 12px;
  font-weight: 700;
}

.sh-button:hover {
  filter: brightness(1.05);
}

.sh-button:focus-visible {
  outline: 2px solid var(--sh-brand);
  outline-offset: 3px;
}

@container (max-width: 560px) {
  .sh-specs,
  .sh-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .sh-meter-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .sh-mount {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .sh-mount-usage {
    grid-column: 1 / -1;
  }
}

@media (prefers-color-scheme: dark) {
  .sh-view {
    --sh-text: var(--text, #e9eff9);
    --sh-muted: var(--text-muted, #9aa7bc);
    --sh-hairline: var(--hairline, rgba(255, 255, 255, .12));
    --sh-surface: var(--surface, rgba(19, 26, 40, .86));
    --sh-sunken: var(--surface-sunken, rgba(10, 16, 28, .58));
    --sh-good: #45cf99;
    --sh-warn: #f1b455;
    --sh-bad: #ff7f8b;
    --sh-shadow: 0 20px 55px rgba(0, 0, 0, .28);
  }
}

@media (max-width: 1120px) {
  .sh-quick-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }

  .sh-kpis {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 860px) {
  .sh-device-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}

@media (max-width: 760px) {
  .sh-view {
    padding: 12px 10px 42px;
  }

  .sh-page-title {
    font-size: 26px;
  }

  .sh-hero {
    padding: 22px 18px 19px 23px;
  }

  .sh-hero-top {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }

  .sh-grade-block {
    grid-template-columns: auto minmax(0, 1fr);
    justify-items: start;
    align-items: center;
    gap: 13px;
  }

  .sh-grade-ring {
    width: 88px;
    height: 88px;
  }

  .sh-grade-letter {
    font-size: 34px;
  }

  .sh-grade-meta {
    text-align: left;
  }

  .sh-quick-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .sh-section-head {
    align-items: flex-start;
  }

  .sh-device {
    padding: 17px;
  }

  .sh-device-head {
    gap: 9px;
  }

  .sh-specs,
  .sh-metrics {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .sh-meter-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .sh-mount {
    grid-template-columns: minmax(0, 1fr) auto;
  }

  .sh-mount-usage {
    grid-column: 1 / -1;
  }
}

@media (max-width: 520px) {
  .sh-page-head {
    gap: 13px;
  }

  .sh-head-pill {
    font-size: 11px;
  }

  .sh-tabs-shell {
    margin-right: -2px;
    margin-left: -2px;
  }

  .sh-tab {
    padding-right: 11px;
    padding-left: 11px;
  }

  .sh-kpis {
    grid-template-columns: minmax(0, 1fr);
  }

  .sh-specs,
  .sh-metrics {
    grid-template-columns: minmax(0, 1fr);
  }

  .sh-device-head {
    flex-direction: column;
  }
}

@media (prefers-reduced-motion: reduce) {
  .sh-live-dot::after {
    animation: none;
  }

  .sh-tab,
  .sh-bar > span,
  .sh-raw-cue {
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

function clamp(value, minimum, maximum) {
  return Math.min(maximum, Math.max(minimum, value));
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

  if (typeof value === 'boolean')
    return value ? _('是') : _('否');

  return String(value);
}

function esc(value) {
  return display(value, '').replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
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

function formatRate(value) {
  var bytes = num(value);

  if (bytes === null)
    return '—';

  return formatBytes(bytes) + '/s';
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

  return formatInt(hours) + ' ' + _('小时');
}

function formatTemperature(value) {
  var temperature = num(value);

  if (temperature === null)
    return '—';

  return Math.round(temperature) + ' °C';
}

function formatUptime(value) {
  var seconds = num(value);
  var days;
  var hours;
  var minutes;
  var parts = [];

  if (seconds === null)
    return '—';

  seconds = Math.max(0, Math.floor(seconds));
  days = Math.floor(seconds / 86400);
  hours = Math.floor((seconds % 86400) / 3600);
  minutes = Math.floor((seconds % 3600) / 60);

  if (days > 0)
    parts.push(days + ' ' + _('天'));

  if (hours > 0)
    parts.push(hours + ' ' + _('小时'));

  if (minutes > 0 && days === 0)
    parts.push(minutes + ' ' + _('分钟'));

  return parts.length ? parts.slice(0, 2).join(' ') : _('不到 1 分钟');
}

function pad(number) {
  return number < 10 ? '0' + number : String(number);
}

function formatTimestamp(value) {
  var number;
  var date;

  if (value === null || value === undefined || value === '')
    return '—';

  number = num(value);

  if (number !== null) {
    if (number < 100000000000)
      number *= 1000;

    date = new Date(number);
  }
  else {
    date = new Date(String(value));
  }

  if (isNaN(date.getTime()))
    return display(value);

  return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
    ' ' + pad(date.getHours()) + ':' + pad(date.getMinutes()) + ':' + pad(date.getSeconds());
}

function hexValue(value, width) {
  var number = num(value);
  var text;

  if (number === null)
    return display(value);

  text = Math.abs(Math.round(number)).toString(16).toUpperCase();
  width = width || 2;

  while (text.length < width)
    text = '0' + text;

  return '0x' + text;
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

function stringifyRaw(value) {
  var parsed;

  if (value === null || value === undefined || value === '')
    return '';

  if (typeof value === 'string') {
    if (/^[\[{]/.test(value.trim())) {
      try {
        parsed = JSON.parse(value);
        return JSON.stringify(parsed, null, 2);
      }
      catch (ignored) {
        return value;
      }
    }

    return value;
  }

  try {
    return JSON.stringify(value, null, 2);
  }
  catch (ignored) {
    return String(value);
  }
}

function getMounts(item) {
  return asArray(item && item.mounts).filter(isObject);
}

function mountHasNoatime(mount) {
  var options = String(mount && mount.options || '');

  if (truthy(mount && mount.noatime) === true)
    return true;

  return options.split(',').some(function(option) {
    return option.trim().toLowerCase() === 'noatime';
  });
}

function mountUsePercent(mount) {
  var percent = num(mount && mount.use_pct);
  var total = num(mount && mount.total_kb);
  var used = num(mount && mount.used_kb);

  if (percent !== null)
    return clamp(percent, 0, 100);

  if (total !== null && total > 0 && used !== null)
    return clamp(used / total * 100, 0, 100);

  return null;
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
    return { value: 1, tone: 'good', label: _('正常'), fill: 34, raw: display(value) };

  if (number === 2)
    return { value: 2, tone: 'warn', label: _('预警'), fill: 67, raw: display(value) };

  if (number === 3)
    return { value: 3, tone: 'bad', label: _('紧急'), fill: 100, raw: display(value) };

  return { value: null, tone: 'muted', label: _('未知'), fill: 0, raw: display(value) };
}

function decodeLife(value) {
  var raw = display(value);
  var text = value === null || value === undefined ? '' : String(value).trim();
  var number = num(value);
  var percent = null;

  if (number === null)
    return { percent: null, label: _('未报告'), tone: 'muted', raw: raw };

  if (/%$/.test(text)) {
    percent = clamp(number, 0, 100);
  }
  else if (number === 11) {
    percent = 95;
  }
  else if (number >= 1 && number <= 10) {
    percent = number * 10;
  }
  else if (number > 0 && number < 1) {
    percent = number * 100;
  }
  else if (number > 11) {
    percent = clamp(number, 0, 100);
  }

  if (percent === null)
    return { percent: null, label: _('未报告'), tone: 'muted', raw: raw };

  return {
    percent: percent,
    label: number === 11 ? '>90% ' + _('已用') : formatPercent(percent) + ' ' + _('已用'),
    tone: lifeUsedTone(percent),
    raw: raw
  };
}

function lifeUsedTone(percent) {
  if (percent === null)
    return 'muted';

  if (percent >= 90)
    return 'bad';

  if (percent >= 70)
    return 'warn';

  return 'good';
}

function lifeRemainingTone(percent) {
  if (percent === null)
    return 'muted';

  if (percent <= 10)
    return 'bad';

  if (percent <= 30)
    return 'warn';

  return 'good';
}

function decodeRemainingLife(value) {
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
  var health = decodeSmartHealth(item);
  var percentage;

  if (!health.available || !diskLifeApplicable(item))
    return null;

  percentage = decodeRemainingLife(item && item.remaining_life_pct);

  if (percentage === 0 && health.status !== 'fail' && !hasLifeIndicator(item))
    return null;

  return percentage;
}

function diskTemperature(item) {
  var health = decodeSmartHealth(item);
  var temperature = num(item && item.temp_c);

  if (!health.available || temperature === null || temperature === 0)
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

  return decodeRemainingLife(item && item.remaining_life_pct) !== null ||
    num(item && item.temp_c) !== null ||
    num(item && item.power_on_hours) !== null;
}

function decodeSmartHealth(item) {
  var available = smartAvailable(item);
  var raw = item && item.smart_health;
  var text = raw === null || raw === undefined ? '' : String(raw).trim().toLowerCase();

  if (raw === true)
    return { available: true, status: 'pass', tone: 'good', label: 'PASSED' };

  if (raw === false)
    return { available: true, status: 'fail', tone: 'bad', label: 'FAILED' };

  if (text.indexOf('fail') >= 0 || text === 'bad' || text === '0')
    return { available: true, status: 'fail', tone: 'bad', label: 'FAILED' };

  if (text.indexOf('pass') >= 0 || text.indexOf('good') >= 0 || text === 'ok' || text === '1')
    return { available: true, status: 'pass', tone: 'good', label: 'PASSED' };

  if (!available)
    return { available: false, status: 'unavailable', tone: 'muted', label: _('不可用') };

  return { available: true, status: 'unknown', tone: 'muted', label: _('未知') };
}

function eMMCName(item) {
  return display(item && (item.name || item.device), _('eMMC 设备'));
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

function diskMedia(item) {
  var isSsd = truthy(item && item.is_ssd);
  var rotational = truthy(item && item.rotational);

  if (isSsd === true)
    return 'SSD';

  if (isSsd === false)
    return 'HDD';

  if (rotational === true)
    return 'HDD';

  if (rotational === false)
    return 'SSD';

  return '—';
}

function eMMCStatus(item) {
  var preEol = decodePreEol(item && item.pre_eol);
  var lifeA = decodeLife(item && item.life_a);
  var lifeB = decodeLife(item && item.life_b);
  var lifeMax = Math.max(
    lifeA.percent === null ? 0 : lifeA.percent,
    lifeB.percent === null ? 0 : lifeB.percent
  );
  var hasLife = lifeA.percent !== null || lifeB.percent !== null;

  if (preEol.value >= 3 || (hasLife && lifeMax >= 90))
    return { tone: 'bad', label: _('风险') };

  if (preEol.value === 2 || (hasLife && lifeMax >= 70))
    return { tone: 'warn', label: _('关注') };

  if (preEol.tone === 'good' || hasLife)
    return { tone: 'good', label: _('健康') };

  return { tone: 'muted', label: _('未知') };
}

function diskStatus(item) {
  var health = decodeSmartHealth(item);
  var remaining = diskRemainingLife(item);

  if (health.status === 'fail')
    return { tone: 'bad', label: 'FAILED' };

  if (health.status === 'pass' && (remaining === null || remaining > 10))
    return { tone: 'good', label: 'PASSED' };

  if (remaining !== null && remaining <= 10)
    return { tone: 'bad', label: _('寿命偏低') };

  if (remaining !== null && remaining <= 30)
    return { tone: 'warn', label: _('寿命关注') };

  if (health.status === 'unknown')
    return { tone: 'warn', label: _('状态未知') };

  return { tone: 'muted', label: _('SMART 不可用') };
}

function computeGrade(score) {
  if (score === null)
    return { letter: '—', label: _('无数据'), tone: 'muted' };

  if (score >= 90)
    return { letter: 'A', label: _('优秀'), tone: 'good' };

  if (score >= 80)
    return { letter: 'B', label: _('良好'), tone: 'good' };

  if (score >= 70)
    return { letter: 'C', label: _('注意'), tone: 'warn' };

  if (score >= 60)
    return { letter: 'D', label: _('风险'), tone: 'warn' };

  return { letter: 'F', label: _('危险'), tone: 'bad' };
}

function analyze(data) {
  var emmc = asArray(data && data.emmc);
  var disks = asArray(data && data.disks);
  var total = emmc.length + disks.length;
  var score = 100;
  var issues = [];
  var healthyDevices = 0;
  var totalCapacity = 0;
  var totalWrites = 0;
  var allMounts = [];
  var noAtimeMissing = 0;
  var criticalCount;
  var warningCount;
  var infoCount;
  var grade;
  var problemCount;
  var headline;
  var subline;
  var rank = { bad: 0, warn: 1, info: 2, good: 3 };

  function addIssue(tone, title, text) {
    issues.push({ tone: tone, title: title, text: text });
  }

  emmc.forEach(function(item) {
    var name = eMMCName(item);
    var preEol = decodePreEol(item.pre_eol);
    var lifeA = decodeLife(item.life_a);
    var lifeB = decodeLife(item.life_b);
    var lifeMax = Math.max(
      lifeA.percent === null ? 0 : lifeA.percent,
      lifeB.percent === null ? 0 : lifeB.percent
    );
    var hasLife = lifeA.percent !== null || lifeB.percent !== null;
    var mounts = getMounts(item);
    var capacity = num(item.size_bytes);
    var writes = num(item.write_bytes);

    allMounts = allMounts.concat(mounts);

    if (capacity !== null)
      totalCapacity += capacity;

    if (writes !== null)
      totalWrites += writes;

    if (preEol.value === 2) {
      score -= 22;
      addIssue('warn', _('eMMC Pre-EOL 预警'),
        name + _(' 已进入预寿命预警阶段，请立即备份重要数据并规划更换。'));
    }
    else if (preEol.value >= 3) {
      score -= 45;
      addIssue('bad', _('eMMC 寿命紧急'),
        name + _(' 已进入紧急寿命状态，请立即备份并更换存储介质。'));
    }

    if (hasLife && lifeMax >= 90) {
      score -= 32;
      addIssue('bad', _('eMMC 寿命即将耗尽'),
        name + _(' 的寿命估算已超过 90%，继续写入可能导致数据风险。'));
    }
    else if (hasLife && lifeMax >= 78) {
      score -= 15;
      addIssue('warn', _('eMMC 寿命消耗较高'),
        name + _(' 的寿命估算已超过 78%，建议减少写入并准备更换。'));
    }
    else if (hasLife && lifeMax >= 65) {
      score -= 5;
      addIssue('info', _('eMMC 寿命趋势'),
        name + _(' 的寿命估算已超过 65%，建议持续关注 Type A/B 变化。'));
    }

    if (preEol.tone === 'muted' && !hasLife) {
      addIssue('info', _('eMMC 寿命数据缺失'),
        name + _(' 未返回可用的 Pre-EOL 或寿命估算，建议检查 mmc-utils 读取结果。'));
    }

    mounts.forEach(function(mount) {
      if (!mountHasNoatime(mount))
        noAtimeMissing++;
    });

    if (preEol.tone === 'good' && (!hasLife || lifeMax < 70))
      healthyDevices++;
  });

  disks.forEach(function(item) {
    var name = diskName(item);
    var health = decodeSmartHealth(item);
    var remaining = diskRemainingLife(item);
    var reallocated = health.available ? num(item.reallocated_sectors) : null;
    var programFail = health.available ? num(item.program_fail) : null;
    var eraseFail = health.available ? num(item.erase_fail) : null;
    var uncorrectable = health.available ? num(item.uncorrectable_errors) : null;
    var temperature = diskTemperature(item);
    var mounts = getMounts(item);
    var capacity = num(item.size_bytes);
    var writes = num(item.write_bytes);
    var hasErrors = false;

    allMounts = allMounts.concat(mounts);

    if (capacity !== null)
      totalCapacity += capacity;

    if (writes !== null)
      totalWrites += writes;

    if (health.status === 'fail') {
      score -= 50;
      addIssue('bad', _('SMART 健康检测失败'),
        name + _(' 返回 FAILED，请立即备份数据并更换设备。'));
    }
    else if (!health.available) {
      addIssue('info', _('SMART 数据不可用'),
        name + _(' 未能读取 SMART，USB 桥接可能限制透传，请检查 smartctl 支持。'));
    }
    else if (health.status === 'unknown') {
      addIssue('info', _('SMART 健康状态未知'),
        name + _(' 未返回明确的 PASSED/FAILED 状态，建议手动复查。'));
    }

    if (remaining !== null && remaining <= 5) {
      score -= 32;
      addIssue('bad', _('剩余寿命极低'),
        name + _(' 的剩余寿命仅 ') + formatPercent(remaining) + _('，请立即备份并更换。'));
    }
    else if (remaining !== null && remaining <= 15) {
      score -= 17;
      addIssue('warn', _('剩余寿命偏低'),
        name + _(' 的剩余寿命为 ') + formatPercent(remaining) + _('，建议准备更换。'));
    }
    else if (remaining !== null && remaining <= 30) {
      score -= 7;
      addIssue('info', _('剩余寿命趋势'),
        name + _(' 的剩余寿命为 ') + formatPercent(remaining) + _('，建议持续监控。'));
    }

    if (reallocated !== null && reallocated > 0) {
      hasErrors = true;
      score -= reallocated > 100 ? 18 : 9;
      addIssue(reallocated > 100 ? 'bad' : 'warn', _('重分配扇区'),
        name + _(' 检测到 ') + formatInt(reallocated) + _(' 个重分配扇区，请关注增长趋势。'));
    }

    if (programFail !== null && programFail > 0) {
      hasErrors = true;
      score -= 7;
      addIssue('warn', _('程序失败计数'),
        name + _(' 记录到 ') + formatInt(programFail) + _(' 次程序失败。'));
    }

    if (eraseFail !== null && eraseFail > 0) {
      hasErrors = true;
      score -= 9;
      addIssue('warn', _('擦除失败计数'),
        name + _(' 记录到 ') + formatInt(eraseFail) + _(' 次擦除失败。'));
    }

    if (uncorrectable !== null && uncorrectable > 0) {
      hasErrors = true;
      score -= 16;
      addIssue('bad', _('不可纠正错误'),
        name + _(' 记录到 ') + formatInt(uncorrectable) + _(' 个不可纠正错误，数据风险升高。'));
    }

    if (temperature !== null && temperature >= 75) {
      score -= 14;
      addIssue('bad', _('硬盘温度过高'),
        name + _(' 当前温度为 ') + formatTemperature(temperature) + _('，请改善散热。'));
    }
    else if (temperature !== null && temperature >= 65) {
      score -= 7;
      addIssue('warn', _('硬盘温度偏高'),
        name + _(' 当前温度为 ') + formatTemperature(temperature) + _('，建议检查散热。'));
    }

    if (health.status === 'pass' && (remaining === null || remaining > 20) && !hasErrors)
      healthyDevices++;
  });

  allMounts.forEach(function(mount) {
    var percent = mountUsePercent(mount);
    var mountpoint = display(mount.mountpoint, _('未知挂载点'));

    if (percent !== null && percent >= 95) {
      score -= 5;
      addIssue('warn', _('分区空间不足'),
        mountpoint + _(' 已使用 ') + formatPercent(percent) + _('，建议清理或扩容。'));
    }
    else if (percent !== null && percent >= 90) {
      score -= 2;
      addIssue('info', _('分区空间接近上限'),
        mountpoint + _(' 已使用 ') + formatPercent(percent) + _('，请留意可用空间。'));
    }
  });

  if (noAtimeMissing > 0) {
    addIssue('info', _('eMMC 挂载优化'),
      _('检测到 ') + noAtimeMissing + _(' 个 eMMC 挂载点未启用 noatime，可减少元数据写入。'));
  }

  if (!issues.length && total > 0) {
    addIssue('good', _('健康状况良好'),
      _('关键指标均在正常范围，建议定期备份并持续观察写入量。'));
  }

  issues.sort(function(left, right) {
    return (rank[left.tone] === undefined ? 9 : rank[left.tone]) -
      (rank[right.tone] === undefined ? 9 : rank[right.tone]);
  });

  score = total ? clamp(Math.round(score), 0, 100) : null;
  grade = computeGrade(score);
  criticalCount = issues.filter(function(issue) { return issue.tone === 'bad'; }).length;
  warningCount = issues.filter(function(issue) { return issue.tone === 'warn'; }).length;
  infoCount = issues.filter(function(issue) { return issue.tone === 'info'; }).length;
  problemCount = criticalCount + warningCount;

  if (!total) {
    headline = _('未检测到存储设备');
    subline = _('请确认设备已连接，并检查存储健康脚本是否可正常运行。');
  }
  else if (criticalCount > 0) {
    headline = _('发现需要立即处理的存储风险');
    subline = _('检测到 ') + criticalCount + _(' 项高风险指标，请优先备份重要数据并安排维护。');
  }
  else if (warningCount > 0) {
    headline = _('存储健康需要关注');
    subline = _('检测到 ') + warningCount + _(' 项预警指标，建议尽快完成数据备份与检查。');
  }
  else if (infoCount > 0) {
    headline = _('存储系统运行良好');
    subline = _('关键指标正常，同时有 ') + infoCount + _(' 条可选优化建议。');
  }
  else {
    headline = _('存储系统运行良好');
    subline = _('所有关键健康指标均在可接受范围，建议继续保持定期备份。');
  }

  return {
    total: total,
    issues: issues,
    score: score,
    grade: grade,
    healthyDevices: healthyDevices,
    totalCapacity: totalCapacity,
    totalWrites: totalWrites,
    mounts: allMounts,
    problemCount: problemCount,
    criticalCount: criticalCount,
    warningCount: warningCount,
    infoCount: infoCount,
    headline: headline,
    subline: subline
  };
}

function styleNode(css) {
  var node = document.createElement('style');
  node.appendChild(document.createTextNode(css));
  return node;
}

function badgeHtml(label, tone) {
  return '<span class="sh-badge sh-tone-' + esc(tone || 'muted') + '">' + esc(label) + '</span>';
}

function specHtml(label, value) {
  return '<div class="sh-spec"><span>' + esc(label) + '</span><strong>' + esc(value) + '</strong></div>';
}

function metricHtml(label, value, hint, tone) {
  return '<div class="sh-metric">' +
    '<span>' + esc(label) + '</span>' +
    '<strong' + (tone ? ' class="sh-color-' + esc(tone) + '"' : '') + '>' + esc(value) + '</strong>' +
    (hint ? '<small>' + esc(hint) + '</small>' : '') +
    '</div>';
}

function meterHtml(label, percent, valueLabel, tone, hint) {
  var width = percent === null ? 0 : clamp(percent, 0, 100);
  var value = percent === null ? 0 : Math.round(width);
  var valueAttribute = percent === null
    ? ' aria-valuetext="' + esc(valueLabel) + '"'
    : ' aria-valuenow="' + value + '"';

  return '<div class="sh-meter sh-tone-' + esc(tone || 'muted') + '">' +
    '<div class="sh-meter-head"><span>' + esc(label) + '</span><strong>' + esc(valueLabel) + '</strong></div>' +
    '<div class="sh-bar" role="progressbar" aria-valuemin="0" aria-valuemax="100"' + valueAttribute + '>' +
    '<span style="width:' + width.toFixed(1) + '%"></span></div>' +
    (hint ? '<div class="sh-meter-hint">' + esc(hint) + '</div>' : '') +
    '</div>';
}

function issueHtml(issue) {
  var icon = issue.tone === 'good' ? '✓' : (issue.tone === 'info' ? 'i' : '!');

  return '<li class="sh-note sh-tone-' + esc(issue.tone) + '">' +
    '<span class="sh-note-icon" aria-hidden="true">' + icon + '</span>' +
    '<span class="sh-note-copy"><strong>' + esc(issue.title) + '</strong>' +
    '<span>' + esc(issue.text) + '</span></span>' +
    '</li>';
}

function rawPanelHtml(title, raw) {
  var text = stringifyRaw(raw);

  if (!text)
    text = _('未提供原始数据');

  return '<details class="sh-raw">' +
    '<summary><span>' + esc(title) + '</span><span class="sh-raw-cue" aria-hidden="true">⌄</span></summary>' +
    '<pre>' + esc(text) + '</pre>' +
    '</details>';
}

function rateKey(prefix, item, index) {
  var identifier = item && item.device ? String(item.device) : '#' + index;
  return prefix + ':' + identifier;
}

function rateHtml(rates, key) {
  return rates && rates[key] !== null && rates[key] !== undefined ? formatRate(rates[key]) : '—';
}

function renderHero(data, analysis, state) {
  var grade = analysis.grade;
  var score = analysis.score === null ? 0 : analysis.score;
  var notes = analysis.issues.slice(0, 5).map(issueHtml).join('');
  var hiddenNotes = Math.max(0, analysis.issues.length - 5);
  var rateText = state.totalRate === null || state.totalRate === undefined ? '—' : formatRate(state.totalRate);
  var updated = formatTimestamp(state.updated);

  if (hiddenNotes > 0)
    notes += '<li class="sh-note-more">' + _('另有 ') + hiddenNotes + _(' 条提示') + '</li>';

  return '<section class="sh-hero sh-card sh-tone-' + esc(grade.tone) + '">' +
    '<div class="sh-hero-top">' +
    '<div>' +
    '<div class="sh-eyebrow"><span class="sh-eyebrow-dot"></span>' + _('总体健康度') + '</div>' +
    '<h2>' + esc(analysis.headline) + '</h2>' +
    '<p class="sh-hero-subtitle">' + esc(analysis.subline) + '</p>' +
    '<ul class="sh-notes">' + notes + '</ul>' +
    '</div>' +
    '<div class="sh-grade-block">' +
    '<div class="sh-grade-ring" style="--score:' + score + '">' +
    '<div class="sh-grade-inner"><span class="sh-grade-letter">' + esc(grade.letter) + '</span>' +
    '<span class="sh-grade-caption">' + _('总体等级') + '</span></div>' +
    '</div>' +
    '<div class="sh-grade-meta">' + esc(grade.label) +
    (analysis.score === null ? '' : ' · ' + analysis.score + ' / 100') + '</div>' +
    '</div>' +
    '</div>' +
    '<div class="sh-quick-grid">' +
    '<div class="sh-quick"><span>' + _('内置 eMMC') + '</span><strong>' + asArray(data.emmc).length + '</strong></div>' +
    '<div class="sh-quick"><span>' + _('外接硬盘') + '</span><strong>' + asArray(data.disks).length + '</strong></div>' +
    '<div class="sh-quick"><span>' + _('总容量') + '</span><strong>' + esc(formatBytes(analysis.totalCapacity)) + '</strong></div>' +
    '<div class="sh-quick"><span>' + _('挂载分区') + '</span><strong>' + analysis.mounts.length + '</strong></div>' +
    '<div class="sh-quick"><span>' + _('实时写入') + '</span><strong data-sh-total-rate>' + esc(rateText) + '</strong></div>' +
    '<div class="sh-quick"><span>' + _('采集时间') + '</span><strong data-sh-updated>' + esc(updated) + '</strong></div>' +
    '</div>' +
    '</section>';
}

function renderKpis(data, analysis, state) {
  var devices = analysis.total;
  var healthTone = devices && analysis.healthyDevices === devices ? 'good' :
    (analysis.criticalCount > 0 ? 'bad' : (devices ? 'warn' : 'muted'));
  var healthMeta = !devices ? _('暂无设备') :
    (analysis.healthyDevices === devices ? _('所有设备关键指标正常') :
      _('需要关注 ') + (devices - analysis.healthyDevices) + _(' 个设备'));
  var mountPercent = null;
  var mountedUsed = 0;
  var mountedTotal = 0;
  var rateText = state.totalRate === null || state.totalRate === undefined ? '—' : formatRate(state.totalRate);

  analysis.mounts.forEach(function(mount) {
    var used = num(mount.used_kb);
    var total = num(mount.total_kb);

    if (used !== null)
      mountedUsed += used;

    if (total !== null)
      mountedTotal += total;
  });

  if (mountedTotal > 0)
    mountPercent = mountedUsed / mountedTotal * 100;

  return '<div class="sh-kpis">' +
    '<article class="sh-kpi sh-card sh-tone-' + healthTone + '">' +
    '<div class="sh-kpi-label"><span>' + _('健康设备') + '</span><span class="sh-kpi-dot"></span></div>' +
    '<div class="sh-kpi-value">' + analysis.healthyDevices + ' / ' + devices + '</div>' +
    '<div class="sh-kpi-meta">' + esc(healthMeta) + '</div>' +
    '</article>' +
    '<article class="sh-kpi sh-card sh-tone-muted">' +
    '<div class="sh-kpi-label"><span>' + _('总容量') + '</span><span class="sh-kpi-dot"></span></div>' +
    '<div class="sh-kpi-value">' + esc(formatBytes(analysis.totalCapacity)) + '</div>' +
    '<div class="sh-kpi-meta">' + asArray(data.emmc).length + _(' 个 eMMC · ') +
    asArray(data.disks).length + _(' 个外接硬盘') + '</div>' +
    '</article>' +
    '<article class="sh-kpi sh-card sh-tone-good">' +
    '<div class="sh-kpi-label"><span>' + _('实时写入') + '</span><span class="sh-kpi-dot"></span></div>' +
    '<div class="sh-kpi-value" data-sh-total-rate>' + esc(rateText) + '</div>' +
    '<div class="sh-kpi-meta">' + _('累计写入 ') + esc(formatBytes(analysis.totalWrites)) + _(' · 10 秒增量') + '</div>' +
    '</article>' +
    '<article class="sh-kpi sh-card sh-tone-warn">' +
    '<div class="sh-kpi-label"><span>' + _('挂载分区') + '</span><span class="sh-kpi-dot"></span></div>' +
    '<div class="sh-kpi-value">' + analysis.mounts.length + '</div>' +
    '<div class="sh-kpi-meta">' +
    (mountPercent === null ? _('暂无容量数据') : _('已使用 ') + formatPercent(mountPercent)) +
    '</div>' +
    '</article>' +
    '</div>';
}

function renderMounts(mounts) {
  if (!mounts.length)
    return '<div class="sh-subempty">' + _('未检测到已挂载分区') + '</div>';

  return '<div class="sh-mounts">' + mounts.map(function(mount) {
    var percent = mountUsePercent(mount);
    var tone = percent === null ? 'muted' : (percent >= 90 ? 'bad' : (percent >= 75 ? 'warn' : 'good'));
    var noAtime = mountHasNoatime(mount);
    var used = num(mount.used_kb);
    var total = num(mount.total_kb);
    var usedText = used === null ? '—' : formatBytes(used * 1024);
    var totalText = total === null ? '—' : formatBytes(total * 1024);
    var label = noAtime ? 'noatime' : _('未启用 noatime');
    var options = display(mount.options, '');

    return '<div class="sh-mount"' + (options ? ' title="' + esc(options) + '"' : '') + '>' +
      '<div class="sh-mount-main"><strong class="sh-mono">' + esc(display(mount.mountpoint)) + '</strong>' +
      '<span>' + esc(display(mount.device)) + ' · ' + esc(display(mount.fstype)) + '</span></div>' +
      '<div>' + badgeHtml(label, noAtime ? 'good' : 'muted') + '</div>' +
      '<div class="sh-mount-usage"><div class="sh-mount-numbers"><span>' + esc(usedText) + ' / ' +
      esc(totalText) + '</span><span>' + formatPercent(percent) + '</span></div>' +
      '<div class="sh-bar sh-tone-' + tone + '"><span style="width:' +
      (percent === null ? '0' : clamp(percent, 0, 100).toFixed(1)) + '%"></span></div></div>' +
      '</div>';
  }).join('') + '</div>';
}

function renderEmmcCard(item, index, state) {
  var key = rateKey('emmc', item, index);
  var preEol = decodePreEol(item.pre_eol);
  var lifeA = decodeLife(item.life_a);
  var lifeB = decodeLife(item.life_b);
  var status = eMMCStatus(item);
  var name = eMMCName(item);
  var subtitle = [ item.device, item.bus_id, item.vendor ]
    .filter(function(part) { return part !== null && part !== undefined && part !== ''; })
    .map(function(part) { return String(part); })
    .join(' · ');
  var chips = [ badgeHtml('eMMC', 'muted') ];
  var bkops = truthy(item.bkops_en);
  var trimMultiplier = num(item.trim_mult);
  var bootMultiplier = num(item.boot_size_multi);
  var rpmbMultiplier = num(item.rpmb_size_mult);
  var mounts = getMounts(item);
  var currentRate = rateHtml(state.rates, key);

  if (bkops === true)
    chips.push(badgeHtml('BKOPS', 'good'));
  else if (bkops === false)
    chips.push(badgeHtml('BKOPS ' + _('关闭'), 'muted'));

  if (trimMultiplier !== null && trimMultiplier > 0)
    chips.push(badgeHtml('TRIM x' + formatInt(trimMultiplier), 'good'));

  if (bootMultiplier !== null && bootMultiplier > 0)
    chips.push(badgeHtml('BOOT x' + formatInt(bootMultiplier), 'muted'));

  if (rpmbMultiplier !== null && rpmbMultiplier > 0)
    chips.push(badgeHtml('RPMB x' + formatInt(rpmbMultiplier), 'muted'));

  if (item.manfid !== null && item.manfid !== undefined)
    chips.push(badgeHtml('MANFID ' + hexValue(item.manfid, 2), 'muted'));

  if (item.oemid !== null && item.oemid !== undefined)
    chips.push(badgeHtml('OEMID ' + hexValue(item.oemid, 2), 'muted'));

  return '<article class="sh-device sh-card">' +
    '<header class="sh-device-head">' +
    '<div class="sh-device-heading"><div class="sh-device-kicker">' + _('内置闪存') + '</div>' +
    '<h3>' + esc(name) + '</h3>' +
    '<div class="sh-device-sub">' + esc(subtitle || _('eMMC 设备')) + '</div></div>' +
    badgeHtml(status.label, status.tone) +
    '</header>' +
    '<div class="sh-chip-row">' + chips.join('') + '</div>' +
    '<div class="sh-specs">' +
    specHtml(_('容量'), formatBytes(item.size_bytes)) +
    specHtml(_('总线'), display(item.bus_id)) +
    specHtml(_('厂商'), display(item.vendor)) +
    specHtml(_('序列号'), display(item.serial)) +
    specHtml(_('生产日期'), display(item.date)) +
    specHtml(_('CSD 版本'), num(item.ext_csd_rev) !== null ? hexValue(item.ext_csd_rev, 2) : display(item.ext_csd_rev)) +
    specHtml(_('固件 / 硬件'), display(item.fwrev) + ' / ' + display(item.hwrev)) +
    specHtml(_('缓存'), formatBytes(item.cache_size)) +
    '</div>' +
    '<div class="sh-block">' +
    '<div class="sh-block-head"><h4>' + _('寿命与预警') + '</h4><span class="sh-block-note">' +
    _('EXT_CSD 估算') + '</span></div>' +
    '<div class="sh-meter-grid">' +
    meterHtml('Pre-EOL', preEol.fill, preEol.label, preEol.tone, _('原始值 ') + preEol.raw) +
    meterHtml('Type A', lifeA.percent, lifeA.label, lifeA.tone, _('寿命消耗估算')) +
    meterHtml('Type B', lifeB.percent, lifeB.label, lifeB.tone, _('寿命消耗估算')) +
    '</div>' +
    '</div>' +
    '<div class="sh-block">' +
    '<div class="sh-block-head"><h4>' + _('读写活动') + '</h4><span class="sh-block-note">' +
    _('10 秒增量采样') + '</span></div>' +
    '<div class="sh-metrics">' +
    metricHtml(_('累计读取'), formatBytes(item.read_bytes), formatInt(item.read_ios) + ' ' + _('次请求')) +
    metricHtml(_('累计写入'), formatBytes(item.write_bytes), formatInt(item.write_ios) + ' ' + _('次请求')) +
    '<div class="sh-metric"><span>' + _('实时写入') + '</span>' +
    '<strong data-sh-rate="' + esc(key) + '">' + esc(currentRate) + '</strong>' +
    '<small>' + _('字节 / 秒') + '</small></div>' +
    metricHtml(_('Discard / TRIM'), formatInt(item.discard_ios), _('累计请求次数')) +
    '</div>' +
    '</div>' +
    '<div class="sh-block">' +
    '<div class="sh-block-head"><h4>' + _('挂载分区') + '</h4><span class="sh-block-note">' +
    mounts.length + ' ' + _('个分区') + '</span></div>' +
    renderMounts(mounts) +
    '</div>' +
    rawPanelHtml(_('原始 EXT_CSD 数据'), item.raw_extcsd) +
    '</article>';
}

function renderDiskCard(item, index, state) {
  var key = rateKey('disk', item, index);
  var health = decodeSmartHealth(item);
  var status = diskStatus(item);
  var remaining = diskRemainingLife(item);
  var temperature = diskTemperature(item);
  var reallocated = health.available ? num(item.reallocated_sectors) : null;
  var programFail = health.available ? num(item.program_fail) : null;
  var eraseFail = health.available ? num(item.erase_fail) : null;
  var uncorrectable = health.available ? num(item.uncorrectable_errors) : null;
  var powerHours = health.available ? item.power_on_hours : null;
  var powerCycles = health.available ? item.power_cycles : null;
  var mounts = getMounts(item);
  var subtitle = [ diskDeviceLabel(item), item.transport, item.smart_type ]
    .filter(function(part) { return part !== null && part !== undefined && part !== ''; })
    .map(function(part) { return String(part); })
    .join(' · ');
  var media = diskMedia(item);
  var chips = [ badgeHtml(display(item.transport, _('存储')), 'muted') ];
  var trim = truthy(item.trim_available);
  var currentRate = rateHtml(state.rates, key);
  var temperatureTone = temperature === null ? 'muted' :
    (temperature >= 75 ? 'bad' : (temperature >= 65 ? 'warn' : 'good'));
  var reallocatedTone = reallocated === null ? 'muted' : (reallocated > 0 ? 'bad' : 'good');
  var programTone = programFail === null ? 'muted' : (programFail > 0 ? 'warn' : 'good');
  var eraseTone = eraseFail === null ? 'muted' : (eraseFail > 0 ? 'warn' : 'good');
  var uncorrectableTone = uncorrectable === null ? 'muted' : (uncorrectable > 0 ? 'bad' : 'good');

  if (media === 'SSD')
    chips.push(badgeHtml('SSD', 'muted'));
  else if (media === 'HDD')
    chips.push(badgeHtml('HDD', 'muted'));

  if (trim === true)
    chips.push(badgeHtml('TRIM', 'good'));
  else if (trim === false)
    chips.push(badgeHtml('TRIM ' + _('不可用'), 'muted'));

  if (remaining !== null && remaining <= 30)
    chips.push(badgeHtml(_('寿命') + ' ' + formatPercent(remaining), lifeRemainingTone(remaining)));

  return '<article class="sh-device sh-card">' +
    '<header class="sh-device-head">' +
    '<div class="sh-device-heading"><div class="sh-device-kicker">' + _('外接存储') + '</div>' +
    '<h3>' + esc(diskName(item)) + '</h3>' +
    '<div class="sh-device-sub">' + esc(subtitle || _('SMART 存储设备')) + '</div></div>' +
    badgeHtml(status.label, status.tone) +
    '</header>' +
    '<div class="sh-chip-row">' + chips.join('') + '</div>' +
    '<div class="sh-specs">' +
    specHtml(_('容量'), formatBytes(item.size_bytes)) +
    specHtml(_('接口'), display(item.transport)) +
    specHtml('SMART', display(item.smart_type)) +
    specHtml(_('序列号'), display(item.serial)) +
    specHtml(_('固件'), display(item.firmware)) +
    specHtml(_('介质'), media) +
    specHtml('USB ID', display(item.usb_id)) +
    '<div class="sh-spec"><span>' + _('实时写入') + '</span>' +
    '<strong data-sh-rate="' + esc(key) + '">' + esc(currentRate) + '</strong></div>' +
    '</div>' +
    '<div class="sh-block">' +
    '<div class="sh-block-head"><h4>' + _('SMART 健康') + '</h4>' +
    badgeHtml(health.label, health.tone) + '</div>' +
    (!health.available ? '<div class="sh-callout sh-tone-warn">' +
      _('SMART 数据不可用。USB 桥接器可能限制透传，请检查 smartctl 与设备兼容性。') + '</div>' : '') +
    '<div class="sh-meter">' +
    '<div class="sh-meter-head"><span>' + _('剩余寿命') + '</span><strong class="sh-color-' +
    lifeRemainingTone(remaining) + '">' + formatPercent(remaining) + '</strong></div>' +
    '<div class="sh-bar sh-tone-' + lifeRemainingTone(remaining) + '" role="progressbar" aria-valuemin="0" aria-valuemax="100"' +
    (remaining === null ? ' aria-valuetext="' + esc(_('不可用')) + '"' : ' aria-valuenow="' + Math.round(remaining) + '"') + '>' +
    '<span style="width:' + (remaining === null ? '0' : remaining.toFixed(1)) + '%"></span></div>' +
    '<div class="sh-meter-hint">' + _('厂商估算值') + '</div>' +
    '</div>' +
    '<div class="sh-metrics">' +
    metricHtml(_('通电时间'), formatHours(powerHours), _('Power-on hours')) +
    metricHtml(_('通电次数'), formatInt(powerCycles), _('Power cycles')) +
    metricHtml(_('当前温度'), formatTemperature(temperature), _('温度阈值关注 65 °C'), temperatureTone) +
    metricHtml(_('重分配扇区'), formatInt(reallocated), _('Reallocated sectors'), reallocatedTone) +
    metricHtml(_('程序失败'), formatInt(programFail), _('Program fail count'), programTone) +
    metricHtml(_('擦除失败'), formatInt(eraseFail), _('Erase fail count'), eraseTone) +
    metricHtml(_('不可纠正错误'), formatInt(uncorrectable), _('Uncorrectable errors'), uncorrectableTone) +
    '<div class="sh-metric"><span>' + _('实时写入') + '</span>' +
    '<strong data-sh-rate="' + esc(key) + '">' + esc(currentRate) + '</strong>' +
    '<small>' + _('字节 / 秒') + '</small></div>' +
    '</div>' +
    '</div>' +
    '<div class="sh-block">' +
    '<div class="sh-block-head"><h4>' + _('挂载分区') + '</h4><span class="sh-block-note">' +
    mounts.length + ' ' + _('个分区') + '</span></div>' +
    renderMounts(mounts) +
    '</div>' +
    rawPanelHtml(_('原始 SMART 数据'), item.raw_smart) +
    '</article>';
}

function renderSection(key, title, description, cards) {
  if (!cards.length)
    return '';

  return '<section class="sh-section" data-sh-section="' + esc(key) + '">' +
    '<div class="sh-section-head"><div><h2>' + esc(title) + '</h2>' +
    '<p>' + esc(description) + '</p></div>' +
    '<span class="sh-section-count">' + cards.length + ' ' + _('个设备') + '</span></div>' +
    '<div class="sh-device-grid' + (cards.length === 1 ? ' is-single' : '') + '">' + cards.join('') + '</div>' +
    '</section>';
}

function renderEmpty(filtered) {
  var title = filtered ? _('当前筛选下没有设备') : _('未检测到存储设备');
  var text = filtered
    ? _('请切换设备类型，或确认对应设备已连接。')
    : _('请确认 eMMC、USB、SATA 或 NVMe 设备已连接，并检查存储健康脚本。');

  return '<div class="sh-empty sh-card"><div class="sh-empty-mark" aria-hidden="true">◌</div>' +
    '<h2>' + esc(title) + '</h2><p>' + esc(text) + '</p></div>';
}

function buildSnapshot(data, time) {
  var counters = {};
  var total = 0;
  var count = 0;

  function add(prefix, items) {
    asArray(items).forEach(function(item, index) {
      var writes = num(item && item.write_bytes);

      if (writes === null)
        return;

      counters[rateKey(prefix, item, index)] = writes;
      total += writes;
      count++;
    });
  }

  add('emmc', data.emmc);
  add('disk', data.disks);

  return {
    time: time,
    counters: counters,
    total: count > 0 ? total : null
  };
}

return view.extend({
  load: function() {
    return loadInfo();
  },

  render: function(rawData) {
    var self = this;
    var root = E('div', { 'class': 'sh-view' });
    var data;

    root.appendChild(styleNode(CSS));

    if (rawData && rawData.__error) {
      this._renderLoadError(root, rawData.__error);
      return root;
    }

    data = normalizeData(rawData);
    this._data = data;
    this._filter = 'all';
    this._rates = {};
    this._totalRate = null;
    this._latestTimestamp = data.timestamp !== null && data.timestamp !== undefined ? data.timestamp : Date.now();
    this._lastSnapshot = buildSnapshot(data, Date.now());
    this._root = root;

    root.appendChild(this._createHeader(data));

    this._content = E('div', {
      'class': 'sh-content',
      'id': 'sh-storage-panel',
      'role': 'tabpanel',
      'aria-labelledby': 'sh-tab-all'
    });
    root.appendChild(this._content);
    this._renderContent();

    poll.add(function() {
      return self._pollRates();
    }, 10);

    return root;
  },

  _renderLoadError: function(root, message) {
    var self = this;
    var retry = E('button', { 'class': 'sh-button', 'type': 'button' }, [ _('重新加载') ]);

    retry.addEventListener('click', function() {
      window.location.reload();
    });

    root.appendChild(E('div', { 'class': 'sh-page-head' }, [
      E('div', { 'class': 'sh-page-heading' }, [
        E('div', { 'class': 'sh-eyebrow' }, [
          E('span', { 'class': 'sh-eyebrow-dot' }),
          _('状态监控')
        ]),
        E('h1', { 'class': 'sh-page-title' }, [ _('存储健康') ]),
        E('p', { 'class': 'sh-page-subtitle' }, [
          _('读取 eMMC、USB、SATA 与 NVMe 的健康和寿命信息。')
        ])
      ])
    ]));

    root.appendChild(E('div', { 'class': 'sh-error sh-card' }, [
      E('span', { 'class': 'sh-badge sh-tone-bad' }, [ _('读取失败') ]),
      E('h2', {}, [ _('无法读取存储健康数据') ]),
      E('p', {}, [
        _('请确认 ') + INFO_BIN + _(' 存在、可执行，且当前用户拥有执行权限。')
      ]),
      E('pre', {}, [ message || _('未知错误') ]),
      retry
    ]));

    this._pollStateNode = null;
  },

  _createHeader: function(data) {
    var self = this;
    var tabs;
    var buttons = [];
    var counts = {
      all: asArray(data.emmc).length + asArray(data.disks).length,
      emmc: asArray(data.emmc).length,
      disk: asArray(data.disks).length
    };
    var definitions = [
      { key: 'all', label: _('全部设备'), count: counts.all },
      { key: 'emmc', label: _('内置 eMMC'), count: counts.emmc },
      { key: 'disk', label: _('外接硬盘 / USB'), count: counts.disk }
    ];

    this._pollStateNode = E('span', { 'data-sh-poll-state': '' }, [ _('10 秒增量采样') ]);

    definitions.forEach(function(definition) {
      var active = definition.key === self._filter;
      var button = E('button', {
        'class': 'sh-tab' + (active ? ' is-active' : ''),
        'type': 'button',
        'role': 'tab',
        'id': 'sh-tab-' + definition.key,
        'data-sh-filter': definition.key,
        'aria-selected': active ? 'true' : 'false',
        'aria-controls': 'sh-storage-panel',
        'tabindex': active ? '0' : '-1'
      }, [
        E('span', {}, [ definition.label ]),
        E('span', { 'class': 'sh-tab-count' }, [ String(definition.count) ])
      ]);

      buttons.push(button);
    });

    tabs = E('div', {
      'class': 'sh-tabs',
      'role': 'tablist',
      'aria-label': _('设备类型筛选')
    }, buttons);

    this._tabButtons = buttons;

    function findButton(node) {
      while (node && node !== tabs) {
        if (node.nodeType === 1 && node.hasAttribute('data-sh-filter'))
          return node;

        node = node.parentNode;
      }

      return null;
    }

    tabs.addEventListener('click', function(event) {
      var button = findButton(event.target);

      if (!button)
        return;

      self._selectFilter(button.getAttribute('data-sh-filter'));
    });

    tabs.addEventListener('keydown', function(event) {
      var button = findButton(event.target);
      var index;
      var nextIndex;

      if (!button)
        return;

      index = buttons.indexOf(button);

      if (event.key === 'ArrowRight')
        nextIndex = (index + 1) % buttons.length;
      else if (event.key === 'ArrowLeft')
        nextIndex = (index - 1 + buttons.length) % buttons.length;
      else if (event.key === 'Home')
        nextIndex = 0;
      else if (event.key === 'End')
        nextIndex = buttons.length - 1;
      else
        return;

      event.preventDefault();
      self._selectFilter(buttons[nextIndex].getAttribute('data-sh-filter'));
      buttons[nextIndex].focus();
    });

    return E('div', {}, [
      E('div', { 'class': 'sh-page-head' }, [
        E('div', { 'class': 'sh-page-heading' }, [
          E('div', { 'class': 'sh-eyebrow' }, [
            E('span', { 'class': 'sh-eyebrow-dot' }),
            _('状态监控')
          ]),
          E('h1', { 'class': 'sh-page-title' }, [ _('存储健康') ]),
          E('p', { 'class': 'sh-page-subtitle' }, [
            _('集中查看 eMMC、USB、SATA 与 NVMe 的健康、寿命、写入活动及挂载状态。')
          ])
        ]),
        E('div', { 'class': 'sh-head-pills' }, [
          E('span', { 'class': 'sh-head-pill' }, [
            E('span', { 'class': 'sh-live-dot' }),
            this._pollStateNode
          ]),
          E('span', { 'class': 'sh-head-pill' }, [
            _('系统已运行 ') + formatUptime(data.uptime_sec)
          ])
        ])
      ]),
      E('div', { 'class': 'sh-tabs-shell' }, [ tabs ])
    ]);
  },

  _selectFilter: function(filter) {
    var self = this;

    if (filter !== 'all' && filter !== 'emmc' && filter !== 'disk')
      return;

    if (this._filter === filter)
      return;

    this._filter = filter;

    this._tabButtons.forEach(function(button) {
      var active = button.getAttribute('data-sh-filter') === filter;

      if (active)
        button.classList.add('is-active');
      else
        button.classList.remove('is-active');

      button.setAttribute('aria-selected', active ? 'true' : 'false');
      button.setAttribute('tabindex', active ? '0' : '-1');
    });

    if (this._content) {
      this._content.setAttribute('aria-labelledby', 'sh-tab-' + filter);
      this._renderContent();
    }
  },

  _renderContent: function() {
    var data = this._data;
    var showEmmc = this._filter !== 'disk';
    var showDisks = this._filter !== 'emmc';
    var emmc = showEmmc ? asArray(data.emmc) : [];
    var disks = showDisks ? asArray(data.disks) : [];
    var visibleData = {
      timestamp: this._latestTimestamp,
      uptime_sec: data.uptime_sec,
      emmc: emmc,
      disks: disks
    };
    var analysis = analyze(visibleData);
    var state = {
      rates: this._rates,
      totalRate: this._totalRate,
      updated: this._latestTimestamp
    };
    var html = renderHero(visibleData, analysis, state);
    var emmcCards;
    var diskCards;

    if (analysis.total > 0)
      html += renderKpis(visibleData, analysis, state);

    emmcCards = emmc.map(function(item, index) {
      return renderEmmcCard(item, index, state);
    });

    diskCards = disks.map(function(item, index) {
      return renderDiskCard(item, index, state);
    });

    if (this._filter === 'all') {
      html += renderSection('all', _('存储设备明细'), _('内置 eMMC 与外接硬盘 / USB 健康、寿命、写入活动与挂载分区'), emmcCards.concat(diskCards));
    } else {
      html += renderSection('emmc', _('内置 eMMC'), _('Pre-EOL、寿命消耗与写入活动'), emmcCards);
      html += renderSection('disk', _('外接硬盘 / USB'), _('SMART 健康、介质寿命与错误计数'), diskCards);
    }

    if (!analysis.total)
      html += renderEmpty(this._filter !== 'all');

    this._content.innerHTML = html;
    this._applyRates();
  },

  _pollRates: function() {
    var self = this;

    return fs.exec(INFO_BIN).then(parseInfo).then(function(payload) {
      var data = normalizeData(payload);
      var now = Date.now();
      var elapsed = (now - self._lastSnapshot.time) / 1000;
      var current = buildSnapshot(data, now);
      var rates = {};
      var totalRate = null;

      Object.keys(current.counters).forEach(function(key) {
        var next = current.counters[key];
        var previous = self._lastSnapshot.counters[key];

        if (elapsed > 0 && previous !== undefined && next >= previous)
          rates[key] = (next - previous) / elapsed;
        else
          rates[key] = 0;
      });

      if (elapsed > 0 && self._lastSnapshot.total !== null && current.total !== null &&
          current.total >= self._lastSnapshot.total)
        totalRate = (current.total - self._lastSnapshot.total) / elapsed;

      self._rates = rates;
      self._totalRate = totalRate;
      self._lastSnapshot = current;
      self._latestTimestamp = data.timestamp !== null && data.timestamp !== undefined ?
        data.timestamp : now;
      self._applyRates();

      if (self._pollStateNode)
        self._pollStateNode.textContent = _('10 秒增量采样');
    }).catch(function() {
      if (self._pollStateNode)
        self._pollStateNode.textContent = _('采样失败，保留上次数据');
    });
  },

  _applyRates: function() {
    var self = this;
    var rateNodes;
    var totalNodes;
    var updatedNodes;
    var rateText = this._totalRate === null || this._totalRate === undefined ? '—' : formatRate(this._totalRate);
    var updatedText = formatTimestamp(this._latestTimestamp);

    if (!this._root)
      return;

    rateNodes = this._root.querySelectorAll('[data-sh-rate]');
    Array.prototype.forEach.call(rateNodes, function(node) {
      var key = node.getAttribute('data-sh-rate');
      node.textContent = rateHtml(self._rates, key);
    });

    totalNodes = this._root.querySelectorAll('[data-sh-total-rate]');
    Array.prototype.forEach.call(totalNodes, function(node) {
      node.textContent = rateText;
    });

    updatedNodes = this._root.querySelectorAll('[data-sh-updated]');
    Array.prototype.forEach.call(updatedNodes, function(node) {
      node.textContent = updatedText;
    });
  }
});
