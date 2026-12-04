// DUSTBOUND SURVEY — ui.js
// One job: every DOM panel around the canvas. Title bar with totals, HUD with
// the resource figure, discovery log, current-site card, the one-line rule with
// its arithmetic, route progress, the ATLAS census + standings overlay, banners
// and the mission-complete screen. All text is plain DOM so it stays crisp at
// 384 px wide.

import { SITES, CREWS, HAZARDS, ROUTES, SCAN_RULE, scannedYield, titleTotals } from './data.js';

const $ = (id) => document.getElementById(id);

export function buildUi() {
  document.body.innerHTML = `
  <div id="app">
    <header id="titlebar">
      <div class="title-left">
        <span class="game-title">DUSTBOUND SURVEY</span>
        <span class="planet">· PLANET TARNIS · SOL <b id="sol">1</b></span>
      </div>
      <div class="title-totals" id="totals"></div>
      <div class="title-right"><span id="clock">T+ 00:00</span></div>
    </header>
    <main id="stage">
      <section id="scene-wrap">
        <canvas id="scene" width="860" height="470"></canvas>
        <div id="hud">
          <div class="hud-box"><span class="hud-label">SAMPLES</span><span class="hud-big" id="hud-samples">0</span></div>
          <div class="hud-box"><span class="hud-label">POWER</span><span class="hud-big" id="hud-power">100%</span><div class="bar"><div id="power-fill"></div></div></div>
          <div class="hud-box"><span class="hud-label">SPEED</span><span class="hud-big" id="hud-speed">0 km/h</span></div>
          <div class="hud-box"><span class="hud-label">SITES</span><span class="hud-big" id="hud-sites">0 / 12</span></div>
        </div>
        <div id="banner" class="hidden"></div>
        <div id="scanline" class="hidden"></div>
        <div id="route-dots"></div>
      </section>
      <aside id="side">
        <div class="panel" id="rule-panel">
          <h2>THE RULE</h2>
          <div class="rule-text" id="rule-text"></div>
          <div class="rule-math" id="rule-math"></div>
        </div>
        <div class="panel" id="site-panel">
          <h2>CURRENT SITE</h2>
          <div id="site-card"></div>
        </div>
        <div class="panel" id="log-panel">
          <h2>DISCOVERY LOG</h2>
          <ol id="log"></ol>
        </div>
        <div class="panel" id="controls-panel">
          <h2>DRIVE</h2>
          <div class="controls">← → / A D drive · SPACE scan · E collect · TAB atlas · CLICK a flag to drive there</div>
          <div class="buttons">
            <button id="btn-scan">SCAN (SPACE)</button>
            <button id="btn-collect">COLLECT (E)</button>
            <button id="btn-atlas">ATLAS (TAB)</button>
          </div>
          <div id="hazard-now"></div>
        </div>
      </aside>
    </main>
    <div id="atlas" class="hidden">
      <div id="atlas-inner">
        <div id="atlas-head"><h2>SURVEY ATLAS — PLANET TARNIS</h2><button id="btn-close-atlas">CLOSE ✕</button></div>
        <div id="atlas-cols">
          <div><h3>ALL 12 SITES — CENSUS</h3><table id="census"></table></div>
          <div><h3>ALL 12 CREWS — STANDINGS</h3><table id="standings"></table></div>
        </div>
        <div id="atlas-foot"></div>
      </div>
    </div>
    <div id="complete" class="hidden">
      <div id="complete-inner">
        <h2>TRAVERSE COMPLETE</h2>
        <p id="complete-text"></p>
        <table id="complete-standings"></table>
        <p id="complete-totals" class="brief-rule"></p>
        <button id="btn-again">DRIVE IT AGAIN (R)</button>
      </div>
    </div>
    <div id="brief">
      <div id="brief-inner">
        <h1>DUSTBOUND SURVEY</h1>
        <p class="brief-sub">A rover surface expedition on planet Tarnis · 12 sites · 12 crews · 1 traverse</p>
        <p>Drive the survey rover <b>DUSTBOUND-7</b> across 4,800 m of rust-red desert. At each named site, <b>scan</b> to reveal what is buried, then <b>collect</b> the samples. Scanned ground pays <b>×1.35</b> — the arithmetic is on the panel, not in your head.</p>
        <p>Five named hazards slow you, dim you, or eat your power. Every find goes in the discovery log — and some finds change the map: survey the Old Riverbed and a shortcut route opens.</p>
        <p class="brief-rule">SCAN 120 m AHEAD → YIELD × 1.35 &nbsp;·&nbsp; e.g. 40 × 1.35 = 54 SAMPLES</p>
        <button id="btn-start">START THE TRAVERSE</button>
        <p class="brief-keys">← → / A D drive · SPACE scan · E collect · TAB atlas · CLICK a flag to drive there</p>
      </div>
    </div>
  </div>`;
}

export function renderTotals(samples) {
  $('totals').textContent = titleTotals(samples);
}

export function renderHud(state) {
  $('hud-samples').textContent = String(state.samples);
  $('hud-power').textContent = `${Math.round(state.rover.power)}%`;
  $('power-fill').style.width = `${Math.max(0, Math.min(100, state.rover.power))}%`;
  $('hud-speed').textContent = `${Math.round(Math.abs(state.rover.speed) * 3.6)} km/h`;
  $('hud-sites').textContent = `${state.surveyed.size} / 12`;
  $('sol').textContent = String(state.sol);
  $('clock').textContent = `T+ ${String(Math.floor(state.elapsedSec / 60)).padStart(2, '0')}:${String(Math.floor(state.elapsedSec % 60)).padStart(2, '0')}`;
}

export function renderRule(site) {
  $('rule-text').textContent = SCAN_RULE.text;
  if (site) {
    const scanned = scannedYield(site);
    $('rule-math').textContent = `${site.name}: ${site.baseYield} × 1.35 = ${scanned} SAMPLES`;
  } else {
    $('rule-math').textContent = 'Reach a site, scan it, collect it. Example: 40 × 1.35 = 54 SAMPLES.';
  }
}

export function renderSiteCard(site, state) {
  const card = $('site-card');
  if (!site) {
    card.innerHTML = '<p class="muted">Open ground. No site within 90 m — keep driving.</p>';
    return;
  }
  const surveyed = state.surveyed.has(site.id);
  const collected = state.collected.has(site.id);
  const scanned = scannedYield(site);
  const status = collected ? '✓ COLLECTED' : surveyed ? '✓ SURVEYED — COLLECT NOW (E)' : '○ UNSURVEYED — SCAN (SPACE)';
  card.innerHTML = `
    <div class="site-name">${site.id}. ${site.name}</div>
    <div class="site-shape">${site.shape.toUpperCase()} · ${site.resource} · ${Math.round(Math.abs(site.positionMetres - state.rover.positionMetres))} m ${site.positionMetres >= state.rover.positionMetres ? 'AHEAD' : 'BEHIND'}</div>
    <div class="site-note">${site.note}</div>
    <div class="site-yield">BASE ${site.baseYield} → SCANNED ${scanned} SAMPLES</div>
    <div class="site-status">${status}</div>`;
}

export function renderLog(entries) {
  const log = $('log');
  log.innerHTML = entries.slice(-7).map((e) => `<li><b>${e.time}</b> ${e.text}</li>`).join('');
}

export function renderRouteDots(state) {
  const dots = $('route-dots');
  dots.innerHTML = SITES.map((site) => {
    const cls = state.collected.has(site.id) ? 'done' : state.surveyed.has(site.id) ? 'surveyed' : state.nextSite && state.nextSite.id === site.id ? 'next' : '';
    return `<span class="dot ${cls}" title="${site.id}. ${site.name}">${site.id}</span>`;
  }).join('') + '<span class="dots-label">TRAVERSE 0 ——— 4,800 m</span>';
}

export function renderHazardNow(hazard) {
  $('hazard-now').innerHTML = hazard
    ? `<span class="hazard-warn">⚠ ${hazard.name}: ${hazard.effect}</span>`
    : '<span class="muted">No hazard here. Open ground.</span>';
}

export function showBanner(text, ms) {
  const banner = $('banner');
  banner.textContent = text;
  banner.classList.remove('hidden');
  if (showBanner.timer) clearTimeout(showBanner.timer);
  // In a staged screenshot (?shot=) the message must stay on screen: the
  // headless capture fast-forwards virtual time past any short timeout.
  if (window.__dustboundShot) return;
  showBanner.timer = setTimeout(() => banner.classList.add('hidden'), ms || 3600);
}

export function showScanline(text) {
  const line = $('scanline');
  line.textContent = text;
  line.classList.remove('hidden');
  if (showScanline.timer) clearTimeout(showScanline.timer);
  if (window.__dustboundShot) return;
  showScanline.timer = setTimeout(() => line.classList.add('hidden'), 4200);
}

export function renderAtlas(state) {
  const census = $('census');
  census.innerHTML = `<tr><th>#</th><th>SITE</th><th>SHAPE</th><th>RESOURCE</th><th>BASE → SCAN</th><th>STATUS</th></tr>` +
    SITES.map((site) => {
      const status = state.collected.has(site.id) ? '✓ COLLECTED' : state.surveyed.has(site.id) ? '✓ SURVEYED' : '○ OPEN';
      return `<tr><td>${site.id}</td><td><b>${site.name}</b></td><td>${site.shape}</td><td>${site.resource}</td><td>${site.baseYield} → ${scannedYield(site)}</td><td>${status}</td></tr>`;
    }).join('');

  const standings = $('standings');
  const rows = [...state.crews].sort((a, b) => b.samples - a.samples || a.rank - b.rank);
  standings.innerHTML = `<tr><th>POS</th><th>CREW</th><th>ROVER</th><th>SITES</th><th>SAMPLES</th></tr>` +
    rows.map((crew, i) => {
      const you = crew.player ? ' ← YOU' : '';
      return `<tr class="${crew.player ? 'you-row' : ''}"><td>P${i + 1}</td><td><b>${crew.crew}</b>${you}</td><td>${crew.rover}</td><td>${crew.sites} / 12</td><td>${crew.samples}</td></tr>`;
    }).join('');

  const routesOpen = ROUTES.filter((r) => state.unlockedRoutes.has(r.id)).length;
  $('atlas-foot').textContent =
    `CENSUS: 12 SITES · 6 ROUTES (${routesOpen} OPEN) · 12 ROVERS · 5 HAZARDS (${HAZARDS.map((h) => h.name).join(' · ')}) · ${state.samples} SAMPLES BANKED`;
}

export function toggleAtlas(show, state) {
  $('atlas').classList.toggle('hidden', !show);
  if (show) renderAtlas(state);
}

export function showComplete(state) {
  const el = $('complete');
  const rows = [...state.crews].sort((a, b) => b.samples - a.samples || a.rank - b.rank);
  const playerPos = rows.findIndex((c) => c.player) + 1;
  $('complete-text').innerHTML =
    `All 12 sites surveyed on planet Tarnis. <b>${state.samples} SAMPLES</b> banked in ${Math.round(state.elapsedSec)} s. ` +
    `DUSTBOUND-7 finishes <b>P${playerPos} of 12</b> crews — ${playerPos <= 3 ? 'a podium finish on the traverse.' : 'the traverse is yours either way.'}`;
  $('complete-standings').innerHTML = `<tr><th>POS</th><th>CREW</th><th>ROVER</th><th>SITES</th><th>SAMPLES</th></tr>` +
    rows.map((crew, i) => `<tr class="${crew.player ? 'you-row' : ''}"><td>P${i + 1}</td><td><b>${crew.crew}</b>${crew.player ? ' ← YOU' : ''}</td><td>${crew.rover}</td><td>${crew.sites} / 12</td><td>${crew.samples}</td></tr>`).join('');
  $('complete-totals').textContent =
    `12 SITES × 6 ROUTES × 12 ROVERS × 5 HAZARDS × ${state.samples} SAMPLES — SCAN 120 m AHEAD → YIELD × 1.35`;
  el.classList.remove('hidden');
}

export function hideBrief() {
  $('brief').classList.add('hidden');
}

export function showBrief() {
  $('brief').classList.remove('hidden');
}

export function hideComplete() {
  $('complete').classList.add('hidden');
}
