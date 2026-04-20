"use strict";
const CSV_PATH = "development.csv";
const INDICATOR_META = [
  {key:"education",     label:"Education Index",      unit:"score", dir:"positive", icon:"📚", hint:"School enrolment, infrastructure & quality composite"},
  {key:"medical",       label:"Medical Facilities",   unit:"score", dir:"positive", icon:"🏥", hint:"Healthcare access, hospitals per lakh population"},
  {key:"agriculture",   label:"Agriculture",          unit:"score", dir:"positive", icon:"🌾", hint:"Crop yield, irrigation coverage, farm income"},
  {key:"infrastructure",label:"Infrastructure",       unit:"score", dir:"positive", icon:"🏗️", hint:"Road length, power supply reliability, connectivity"},
  {key:"income",        label:"Per Capita Income",    unit:"score", dir:"positive", icon:"💰", hint:"State per-capita income relative to national average"},
  {key:"literacy",      label:"Literacy Rate",        unit:"%",     dir:"positive", icon:"📖", hint:"Percentage of population aged 7+ who can read & write"},
  {key:"imr",           label:"Infant Mortality Rate",unit:"‰",    dir:"negative", icon:"👶", hint:"Deaths per 1,000 live births — lower is better"},
  {key:"electricity",   label:"Electricity Access",   unit:"%",     dir:"positive", icon:"⚡", hint:"Percentage of households with electricity connection"},
  {key:"road_density",  label:"Road Density",         unit:"km/km²",dir:"positive", icon:"🛣️", hint:"Total road length per sq km of state area"},
  {key:"gsdp_growth",   label:"GSDP Growth Rate",     unit:"%",     dir:"positive", icon:"📈", hint:"Gross State Domestic Product annual growth rate"},
  {key:"poverty_ratio", label:"Poverty Ratio",        unit:"%",     dir:"negative", icon:"📉", hint:"Headcount poverty ratio — lower is better"},
  {key:"women_workforce",label:"Women Workforce",     unit:"%",     dir:"positive", icon:"👩‍💼",hint:"Female labour force participation rate"},
  {key:"sanitation",    label:"Sanitation Coverage",  unit:"%",     dir:"positive", icon:"🚿", hint:"Households with access to improved sanitation"},
];
const INDICATORS = INDICATOR_META.map(m => m.key);

let stateData = {}, states = [], years = [];
let trendChart = null, distChart = null, radarChart = null;
let activeYear = "2023", latestScores = {};

/* ── Maths ───────────────────────────────────────────────────────────────── */
function mean(a) { return a.length ? a.reduce((s, v) => s + v, 0) / a.length : 0; }
function isNeg(k) { return INDICATOR_META.find(m => m.key === k)?.dir === "negative"; }

function computeScores(year) {
  const w = 1 / INDICATORS.length, raw = {};
  states.forEach(s => {
    const cell = stateData[s]?.[year]; if (!cell) return;
    let sc = 0;
    INDICATORS.forEach(k => {
      const v = cell[k]; if (!Number.isFinite(v)) return;
      const vals = states.map(x => stateData[x]?.[year]?.[k]).filter(Number.isFinite);
      const mn = Math.min(...vals), mx = Math.max(...vals), d = (mx - mn) || 1;
      sc += w * (isNeg(k) ? 1 - (v - mn) / d : (v - mn) / d);
    });
    raw[s] = sc;
  });
  const vals = Object.values(raw).filter(Number.isFinite);
  const mn = Math.min(...vals), mx = Math.max(...vals), d = (mx - mn) || 1;
  const s100 = {};
  Object.entries(raw).forEach(([s, v]) => { s100[s] = 100 * (v - mn) / d; });
  return s100;
}

function normIndicator(state, year, key) {
  const v = stateData[state]?.[year]?.[key];
  if (!Number.isFinite(v)) return 0;
  const vals = states.map(x => stateData[x]?.[year]?.[key]).filter(Number.isFinite);
  const mn = Math.min(...vals), mx = Math.max(...vals), d = (mx - mn) || 1;
  const n = (v - mn) / d; return isNeg(key) ? 1 - n : n;
}

function computeGini(scores) {
  const s = scores.slice().sort((a, b) => a - b), n = s.length, T = s.reduce((a, v) => a + v, 0) || 1;
  let num = 0; for (let i = 0; i < n; i++) num += (2 * (i + 1) - n - 1) * s[i];
  return Math.abs(num / (n * T));
}

/* ── Counter animation ───────────────────────────────────────────────────── */
function animateCount(el, target, dec = 0, dur = 1000) {
  if (!el) return;
  const t0 = performance.now(), from = parseFloat(el.textContent) || 0;
  const step = now => {
    const p = Math.min((now - t0) / dur, 1), e = 1 - Math.pow(1 - p, 4);
    el.textContent = (from + (target - from) * e).toFixed(dec);
    if (p < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}

/* ── Rankings ────────────────────────────────────────────────────────────── */
function buildTopGrid(scores, year) {
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const clusterOf = sc => sc >= 66 ? "high" : sc >= 33 ? "med" : "low";
  const clusterLbl = sc => sc >= 66 ? "High" : sc >= 33 ? "Medium" : "Low";
  const grid = document.getElementById("topStatesGrid");
  if (!grid) return;
  grid.innerHTML = sorted.map(([s, sc], i) => `
    <div class="rank-row" data-state="${s}" data-year="${year}" tabindex="0" role="button" aria-label="${s}, score ${sc.toFixed(1)}">
      <div class="rank-num">${i === 0 ? "🥇" : i === 1 ? "🥈" : i === 2 ? "🥉" : "#" + (i + 1)}</div>
      <div class="rank-info">
        <div class="rank-name">${s}</div>
        <div class="rank-bar-track"><div class="rank-bar-fill" style="width:${sc.toFixed(1)}%"></div></div>
      </div>
      <div class="rank-right">
        <div class="rank-score">${sc.toFixed(1)}</div>
        <span class="rank-cluster cluster-${clusterOf(sc)}">${clusterLbl(sc)}</span>
      </div>
    </div>
  `).join("");
  grid.querySelectorAll(".rank-row").forEach(row => {
    const open = () => openStateModal(row.dataset.state, row.dataset.year, scores);
    row.addEventListener("click", open);
    row.addEventListener("keydown", e => { if (e.key === "Enter") open(); });
  });
}

/* ── Year tabs ───────────────────────────────────────────────────────────── */
function initYearTabs() {
  document.querySelectorAll(".year-tab").forEach(btn => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".year-tab").forEach(b => b.classList.remove("active"));
      btn.classList.add("active");
      activeYear = btn.dataset.y;
      const sc = computeScores(activeYear);
      latestScores = sc;
      buildTopGrid(sc, activeYear);
    });
  });
}

/* ── Modal ───────────────────────────────────────────────────────────────── */
function openStateModal(state, year, scores) {
  const sc = scores[state];
  const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
  const rank = sorted.findIndex(([s]) => s === state) + 1;
  const cluster = sc >= 66 ? "High" : sc >= 33 ? "Medium" : "Low";
  document.getElementById("modalStateName").textContent = state;
  document.getElementById("modalScore").textContent = sc?.toFixed(1) || "—";
  document.getElementById("modalMeta").innerHTML =
    `Rank <strong>${rank}</strong> of ${sorted.length} &nbsp;·&nbsp; <strong>${cluster}</strong> cluster &nbsp;·&nbsp; ${year}`;
  document.getElementById("modalBarFill").style.width = (sc || 0).toFixed(1) + "%";
  document.getElementById("modalIndList").innerHTML = INDICATOR_META.map(({ key, icon, label, unit }) => {
    const raw = stateData[state]?.[year]?.[key];
    const disp = Number.isFinite(raw) ? raw.toFixed(1) + " " + unit : "—";
    const norm = (normIndicator(state, year, key) * 100).toFixed(0);
    return `<div class="modal-ind-row">
      <span>${icon}</span><span>${label}</span>
      <span class="modal-ind-val">${disp} <span class="modal-norm">(${norm}%)</span></span>
    </div>`;
  }).join("");
  document.getElementById("stateModal").classList.add("open");
}
document.getElementById("modalClose")?.addEventListener("click", () => document.getElementById("stateModal").classList.remove("open"));
document.getElementById("stateModal")?.addEventListener("click", e => { if (e.target === e.currentTarget) e.target.classList.remove("open"); });

/* ── Charts ──────────────────────────────────────────────────────────────── */
function isDarkMode() { return document.documentElement.dataset.theme !== "light"; }
function tickColor() { return isDarkMode() ? "#4a4f72" : "#6b7280"; }
function gridColor() { return isDarkMode() ? "rgba(255,255,255,.06)" : "rgba(0,0,0,.07)"; }

function buildTrendChart() {
  const ctx = document.getElementById("trendChart")?.getContext("2d"); if (!ctx) return;
  if (trendChart) trendChart.destroy();
  const avgs = years.map(y => { const sc = computeScores(y), v = Object.values(sc).filter(Number.isFinite); return v.length ? mean(v) : null; });
  trendChart = new Chart(ctx, {
    type: "line", data: { labels: years, datasets: [{ label: "National Avg", data: avgs,
      borderColor: "#818cf8", backgroundColor: "rgba(129,140,248,.12)",
      fill: true, tension: .45, borderWidth: 2.5, pointRadius: 5,
      pointBackgroundColor: "#818cf8", pointBorderColor: "var(--bg)",
      pointBorderWidth: 2, pointHoverRadius: 7
    }] },
    options: { responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { backgroundColor: "rgba(7,8,15,.9)", bodyColor: "#8b90b8", titleColor: "#f0f1ff", padding: 10, cornerRadius: 8 } },
      scales: {
        x: { ticks: { color: tickColor(), font: { size: 11 } }, grid: { color: gridColor() } },
        y: { min: 0, max: 100, ticks: { color: tickColor(), font: { size: 11 } }, grid: { color: gridColor() },
          title: { display: true, text: "CSDI Score", color: tickColor(), font: { size: 11 } } }
      }
    }
  });
}

function buildDistChart(scores) {
  const ctx = document.getElementById("distChart")?.getContext("2d"); if (!ctx) return;
  if (distChart) distChart.destroy();
  const vals = Object.values(scores).filter(Number.isFinite);
  const buckets = Array(10).fill(0);
  vals.forEach(v => { buckets[Math.min(9, Math.floor(v / 10))]++; });
  const palette = buckets.map((_, i) => {
    const t = i / 9, r = Math.round(99 + t * (239 - 99)), g = Math.round(102 + t * (68 - 102)), b = Math.round(241 + t * (68 - 241));
    return `rgba(${r},${g},${b},.85)`;
  });
  distChart = new Chart(ctx, {
    type: "bar", data: {
      labels: buckets.map((_, i) => `${i * 10}–${i * 10 + 9}`),
      datasets: [{ label: "States", data: buckets, backgroundColor: palette, borderRadius: 6, borderSkipped: false }]
    },
    options: { responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false }, tooltip: { backgroundColor: "rgba(7,8,15,.9)", bodyColor: "#8b90b8", titleColor: "#f0f1ff", padding: 10, cornerRadius: 8, callbacks: { label: c => `${c.parsed.y} state(s)` } } },
      scales: {
        x: { ticks: { color: tickColor(), font: { size: 10 } }, grid: { display: false }, title: { display: true, text: "Score Band", color: tickColor(), font: { size: 10 } } },
        y: { ticks: { color: tickColor() }, grid: { color: gridColor() }, title: { display: true, text: "Count", color: tickColor(), font: { size: 11 } } }
      }
    }
  });
}

function buildRadarChart(sA, sB, year) {
  const ctx = document.getElementById("radarChart")?.getContext("2d"); if (!ctx) return;
  if (radarChart) radarChart.destroy();
  const labels = INDICATOR_META.map(m => m.label.replace(/ (Index|Rate|Coverage|Access|Ratio)$/, ""));
  const dataA = INDICATORS.map(k => +(normIndicator(sA, year, k) * 100).toFixed(1));
  const dataB = INDICATORS.map(k => +(normIndicator(sB, year, k) * 100).toFixed(1));
  radarChart = new Chart(ctx, {
    type: "radar", data: { labels, datasets: [
      { label: sA, data: dataA, borderColor: "#818cf8", backgroundColor: "rgba(129,140,248,.18)", borderWidth: 2, pointRadius: 3, pointBackgroundColor: "#818cf8" },
      { label: sB, data: dataB, borderColor: "#a78bfa", backgroundColor: "rgba(167,139,250,.12)", borderWidth: 2, pointRadius: 3, pointBackgroundColor: "#a78bfa" },
    ] },
    options: { responsive: true, maintainAspectRatio: false,
      plugins: { legend: { labels: { color: tickColor(), font: { size: 11 }, padding: 16 } },
        tooltip: { backgroundColor: "rgba(7,8,15,.9)", bodyColor: "#8b90b8", titleColor: "#f0f1ff", padding: 10, cornerRadius: 8, callbacks: { label: c => `${c.dataset.label}: ${c.parsed.r.toFixed(1)}%` } } },
      scales: { r: { min: 0, max: 100, ticks: { display: false }, grid: { color: gridColor() }, angleLines: { color: gridColor() }, pointLabels: { color: tickColor(), font: { size: 9 } } } }
    }
  });
}

/* ── Compare ─────────────────────────────────────────────────────────────── */
function populateCompareSelects() {
  const opts = states.map(s => `<option value="${s}">${s}</option>`).join("");
  ["cmpA", "cmpB"].forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = opts; });
  const defA = states.find(s => s.includes("Kerala")) || states[0];
  const defB = states.find(s => s.includes("Maharashtra")) || states[1];
  const a = document.getElementById("cmpA"), b = document.getElementById("cmpB");
  if (a) a.value = defA; if (b) b.value = defB;
}

function renderCompare() {
  const sA = document.getElementById("cmpA")?.value;
  const sB = document.getElementById("cmpB")?.value;
  const y = document.getElementById("cmpYear")?.value || "2023";
  const grid = document.getElementById("compareGrid");
  if (!grid || !sA || !sB) return;
  const scores = computeScores(y);
  const scA = scores[sA], scB = scores[sB];
  const elA = document.getElementById("cmpScoreA"), elB = document.getElementById("cmpScoreB");
  if (elA) animateCount(elA, scA || 0, 1, 600);
  if (elB) animateCount(elB, scB || 0, 1, 600);
  buildRadarChart(sA, sB, y);
  grid.innerHTML = INDICATOR_META.map(({ key, label, unit, dir }) => {
    const cA = stateData[sA]?.[y]?.[key], cB = stateData[sB]?.[y]?.[key];
    const fmt = v => Number.isFinite(v) ? v.toFixed(1) + ` ${unit}` : "—";
    let wA = false, wB = false;
    if (Number.isFinite(cA) && Number.isFinite(cB)) {
      if (dir === "negative") { wA = cA < cB; wB = cB < cA; } else { wA = cA > cB; wB = cB > cA; }
    }
    return `<div class="compare-row">
      <div class="val-a ${wA ? "val-win" : wB ? "val-lose" : ""}">${fmt(cA)}</div>
      <div class="ind-label">${label}</div>
      <div class="val-b ${wB ? "val-win" : wA ? "val-lose" : ""}">${fmt(cB)}</div>
    </div>`;
  }).join("");
}

/* ── Indicators grid ─────────────────────────────────────────────────────── */
function buildIndicatorsGrid() {
  const grid = document.getElementById("indicatorsGrid"); if (!grid) return;
  grid.innerHTML = INDICATOR_META.map(({ icon, label, hint, dir }) => `
    <div class="ind-item">
      <div class="ind-icon-wrap">${icon}</div>
      <div class="ind-body">
        <div class="ind-name">${label}</div>
        <div class="ind-hint">${hint}</div>
        <span class="ind-badge ${dir === "positive" ? "dir-pos" : "dir-neg"}">${dir === "positive" ? "↑ Higher = Better" : "↓ Lower = Better"}</span>
      </div>
    </div>
  `).join("");
}

/* ── Summary stats ───────────────────────────────────────────────────────── */
function updateSummaryStats(scores) {
  const vals = Object.entries(scores).filter(([, v]) => Number.isFinite(v)).sort((a, b) => b[1] - a[1]);
  if (vals[0]) {
    animateCount(document.getElementById("sTopScore"), vals[0][1], 1);
    const el = document.getElementById("sTopState");
    if (el) el.textContent = vals[0][0].length > 12 ? vals[0][0].split(" ")[0] : vals[0][0];
  }
  animateCount(document.getElementById("sGini"), computeGini(vals.map(([, v]) => v)), 3);
}

/* ── Full-page particle canvas ───────────────────────────────────────────── */
function initParticles() {
  const canvas = document.getElementById("particleCanvas");
  if (!canvas) return;
  const ctx = canvas.getContext("2d");
  let W, H, pts = [];
  const CONNECT_DIST = 175;     // longer lines → denser web across full page
  const COUNT = 130;            // more nodes to fill the whole viewport

  function resize() {
    W = canvas.width  = window.innerWidth;
    H = canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener("resize", resize, { passive: true });

  // Seed particles spread across entire viewport
  for (let i = 0; i < COUNT; i++) pts.push({
    x: Math.random() * (W || window.innerWidth),
    y: Math.random() * (H || window.innerHeight),
    vx: (Math.random() - .5) * .28,
    vy: (Math.random() - .5) * .28,
    r: Math.random() * 1.8 + .4,
    o: Math.random() * .55 + .08
  });

  function draw() {
    ctx.clearRect(0, 0, W, H);
    const isDark = document.documentElement.dataset.theme !== "light";
    const dotClr  = isDark ? [129, 140, 248] : [79, 70, 229];
    const lineClr = isDark ? [129, 140, 248] : [79, 70, 229];

    pts.forEach(p => {
      p.x = (p.x + p.vx + W) % W;
      p.y = (p.y + p.vy + H) % H;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      const a = isDark ? p.o : p.o * .45;
      ctx.fillStyle = `rgba(${dotClr[0]},${dotClr[1]},${dotClr[2]},${a})`;
      ctx.fill();
    });

    // Connect nearby nodes — draws the web
    for (let i = 0; i < pts.length; i++) {
      for (let j = i + 1; j < pts.length; j++) {
        const dx = pts[i].x - pts[j].x;
        const dy = pts[i].y - pts[j].y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist < CONNECT_DIST) {
          const alpha = (1 - dist / CONNECT_DIST) * (isDark ? .13 : .06);
          ctx.beginPath();
          ctx.moveTo(pts[i].x, pts[i].y);
          ctx.lineTo(pts[j].x, pts[j].y);
          ctx.strokeStyle = `rgba(${lineClr[0]},${lineClr[1]},${lineClr[2]},${alpha})`;
          ctx.lineWidth = .7;
          ctx.stroke();
        }
      }
    }
    requestAnimationFrame(draw);
  }
  draw();
}

/* ── Theme ───────────────────────────────────────────────────────────────── */
document.getElementById("themeBtn")?.addEventListener("click", () => {
  const r = document.documentElement, btn = document.getElementById("themeBtn");
  if (r.dataset.theme === "dark") { r.dataset.theme = "light"; btn.textContent = "🌙"; }
  else { r.dataset.theme = "dark"; btn.textContent = "☀️"; }
  buildTrendChart(); buildDistChart(latestScores);
  const sA = document.getElementById("cmpA")?.value, sB = document.getElementById("cmpB")?.value;
  if (sA && sB) buildRadarChart(sA, sB, document.getElementById("cmpYear")?.value || "2023");
});

/* ── Scroll features ─────────────────────────────────────────────────────── */
window.addEventListener("scroll", () => {
  const bar = document.getElementById("scrollProgress");
  const scrolled = document.documentElement.scrollTop;
  const total = document.documentElement.scrollHeight - document.documentElement.clientHeight;
  if (bar) bar.style.width = (total > 0 ? scrolled / total * 100 : 0) + "%";
  const bt = document.getElementById("backTop");
  if (bt) bt.classList.toggle("visible", scrolled > 400);
}, { passive: true });

document.getElementById("backTop")?.addEventListener("click", () => window.scrollTo({ top: 0, behavior: "smooth" }));

/* ── Navbar highlight ────────────────────────────────────────────────────── */
(() => {
  const links = document.querySelectorAll(".navbar-links a");
  const sections = [...links].map(a => document.querySelector(a.getAttribute("href"))).filter(Boolean);
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => {
      if (e.isIntersecting) links.forEach(l => l.classList.toggle("active", l.getAttribute("href") === "#" + e.target.id));
    });
  }, { threshold: .3 });
  sections.forEach(s => obs.observe(s));
})();

/* ── Scroll reveal ───────────────────────────────────────────────────────── */
function initReveal() {
  const obs = new IntersectionObserver(entries => {
    entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add("visible"); obs.unobserve(e.target); } });
  }, { threshold: .07 });
  document.querySelectorAll(".reveal").forEach(el => obs.observe(el));
}

/* ── Init ────────────────────────────────────────────────────────────────── */
async function init() {
  initParticles();
  try {
    const raw = await d3.csv(CSV_PATH);
    raw.forEach(row => {
      const s = row.state?.trim(), y = row.year?.trim(); if (!s || !y) return;
      if (!states.includes(s)) states.push(s);
      if (!years.includes(y)) years.push(y);
      if (!stateData[s]) stateData[s] = {};
      const cell = {};
      INDICATORS.forEach(k => { const v = parseFloat(row[k]); cell[k] = Number.isFinite(v) ? v : null; });
      stateData[s][y] = cell;
    });
    years.sort(); states.sort();
    activeYear = years[years.length - 1] || "2023";
    document.querySelectorAll(".year-tab").forEach(b => {
      b.classList.toggle("active", b.dataset.y === activeYear);
    });
    latestScores = computeScores(activeYear);
    updateSummaryStats(latestScores);
    buildTopGrid(latestScores, activeYear);
    buildTrendChart();
    buildDistChart(latestScores);
    buildIndicatorsGrid();
    populateCompareSelects();
    renderCompare();
    initYearTabs();
    initReveal();
    ["cmpA", "cmpB", "cmpYear"].forEach(id => document.getElementById(id)?.addEventListener("change", renderCompare));
  } catch (e) {
    console.error(e);
    const lm = document.getElementById("loadingMsg");
    if (lm) lm.textContent = "Could not load development.csv — ensure all files are in the same folder.";
  }
}
init();
