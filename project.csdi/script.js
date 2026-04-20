* =============================================================
   script.js — CSDI Research Dashboard
============================================================= */

"use strict";

const CSV_PATH = "data/development.csv";

function byId(...ids) {
  for (const id of ids) {
    if (!id) continue;
    const el = document.getElementById(id);
    if (el) return el;
  }
  return null;
}

function queryAny(...selectors) {
  for (const selector of selectors) {
    if (!selector) continue;
    const el = document.querySelector(selector);
    if (el) return el;
  }
  return null;
}

const statusBox      = byId("statusBox", "statusBar");
const stateSelect    = byId("stateSelect");
const yearSlider     = byId("yearSlider");
const yearLabel      = byId("yearLabel", "yearDisplay", "scrubber-year-label");
const chartType      = byId("chartType");
const normMode       = byId("normMode");
const weightMode     = byId("weightMode");
const weightsPanel   = byId("weightsPanel");

const compareBtn     = byId("compareBtn", "openCompareBtn");
const sensitivityBtn = byId("sensitivityBtn");
const downloadCsvBtn = byId("downloadCsvBtn", "exportRankCsvBtn");
const pdfBtn         = byId("pdfBtn", "exportPdfBtn");
const loadCsvBtn     = byId("loadCsvBtn");
const citationBtn    = byId("citationBtn");

const compareModal   = byId("compareModal");
const closeCompare   = byId("closeCompare", "closeCompareBtn");
const cmpStateA      = byId("cmpStateA");
const cmpStateB      = byId("cmpStateB");

const chartNote      = byId("chartNote");
const rankingTable   = byId("rankingTable");
const rankingTbody   = queryAny("#rankingTable tbody");

const kpiComposite   = byId("kpiComposite");
const kpiCI          = byId("kpiCI");
const kpiCluster     = byId("kpiCluster");
const kpiOutliers    = byId("kpiOutliers");
const kpiSlope       = byId("kpiSlope");
const kpiForecast    = byId("kpiForecast");
const insightsList   = byId("insightsList", "insightsPanel");

const chipData       = byId("chipData", "datasetLabel");
const chipNorm       = byId("chipNorm");
const chipWeights    = byId("chipWeights");
const chipYear       = byId("chipYear");

const kpiRankChip       = byId("kpiRankChip");
const kpiPercentileChip = byId("kpiPercentileChip");
const kpiModelChip      = byId("kpiModelChip");
const kpiDeltaScore     = byId("kpiDeltaScore");
const kpiDeltaRank      = byId("kpiDeltaRank");
const kpiMAE            = byId("kpiMAE");

const rankSearch      = byId("rankSearch");
const copyInsightsBtn = byId("copyInsightsBtn");
const copyCitationBtn = byId("copyCitationBtn");
const toastHost       = byId("toastHost");
const themeBtn        = byId("themeBtn", "themeToggle");
const csvFileInput    = byId("csvFileInput", "csvUpload");
const uploadStrip     = byId("uploadStrip");

const heatmapSort   = byId("heatmapSort");
const heatmapWrap   = byId("heatmapWrap", "heatmap1Container");
const heatmapSvg    = d3.select("#heatmapSvg");
const heatmapTip    = byId("heatmapTooltip");
const heatmapLegend = byId("heatmapLegend");

const sectorWrap   = byId("sectorHeatmapWrap", "sectorHeatmapContainer");
const sectorSvg    = d3.select("#sectorHeatmapSvg");
const sectorTip    = byId("sectorTooltip");
const sectorLegend = byId("sectorLegend");
const corrWrap     = byId("corrHeatmapWrap", "correlationHeatmapContainer");
const corrSvg      = d3.select("#corrHeatmapSvg");
const corrTip      = byId("corrTooltip");
const corrLegend   = byId("corrLegend");
const convergenceCanvas = byId("convergenceChart");
const sigmaChip    = byId("sigmaChip");
const betaChip     = byId("betaChip");
const sigmaValue   = byId("sigmaValue");
const sigmaText    = byId("sigmaText");
const betaValue    = byId("betaValue");
const betaText     = byId("betaText");
const convergenceNote = byId("convergenceNote");
const weightsGrid  = byId("weightsGrid", "weightControls");
const chartSub     = byId("chartSub");
const chartMeta    = byId("chartMeta");
const citationOutput = byId("citationOutput");
const simIndicator   = byId("simIndicator");
const simTarget      = byId("simTarget");
const simTargetLabel = byId("simTargetLabel");
const simCurrentScore = byId("simCurrentScore");
const simProjectedComposite = byId("simProjectedComposite");
const simProjectedRank = byId("simProjectedRank");
const simulatorNote = byId("simulatorNote");
const simulatorCurrentMeta = byId("simulatorCurrentMeta");

const INDICATOR_META = [
  { key: "education", label: "Education", hint: "Schooling access and attainment", direction: "positive", aliases: ["education", "edu"] },
  { key: "medical", label: "Medical", hint: "Healthcare capacity and service access", direction: "positive", aliases: ["medical", "health", "healthcare"] },
  { key: "agriculture", label: "Agriculture", hint: "Agrarian productivity and resilience", direction: "positive", aliases: ["agriculture", "agri"] },
  { key: "infrastructure", label: "Infrastructure", hint: "Core public and logistics infrastructure", direction: "positive", aliases: ["infrastructure", "infra"] },
  { key: "income", label: "Income", hint: "Income and per-capita prosperity", direction: "positive", aliases: ["income", "gdp", "percapita", "per capita income"] },
  { key: "literacy", label: "Literacy Rate", hint: "Basic educational attainment", direction: "positive", aliases: ["literacy", "literacy rate"] },
  { key: "imr", label: "Infant Mortality Rate", hint: "Lower IMR should raise the composite", direction: "negative", aliases: ["imr", "infant mortality rate", "infant_mortality_rate"] },
  { key: "electricity", label: "Access to Electricity", hint: "Household electricity coverage", direction: "positive", aliases: ["electricity", "access to electricity", "electricity access"] },
  { key: "road_density", label: "Road Density", hint: "Transport connectivity and reach", direction: "positive", aliases: ["road_density", "road density", "road-density"] },
  { key: "gsdp_growth", label: "GSDP Growth", hint: "Growth momentum in the state economy", direction: "positive", aliases: ["gsdp_growth", "gsdp growth", "growth"] },
  { key: "poverty_ratio", label: "Poverty Ratio", hint: "Lower poverty should raise the composite", direction: "negative", aliases: ["poverty_ratio", "poverty ratio", "poverty"] },
  { key: "women_workforce", label: "Women Workforce Participation", hint: "Female labour force participation", direction: "positive", aliases: ["women_workforce", "women workforce participation", "female workforce participation", "women workforce"] },
  { key: "sanitation", label: "Sanitation Coverage", hint: "Household sanitation access", direction: "positive", aliases: ["sanitation", "sanitation coverage"] },
];

const INDICATOR_INFO = Object.fromEntries(INDICATOR_META.map((item) => [item.key, item]));
const INDICATORS = INDICATOR_META.map((item) => item.key);

let wEls = {};
let wvEls = {};

let rawRows = [];
let stateData = {};
let states = [];
let years = [];

let mainChart = null;
let scatterChart = null;
let radarChart = null;
let compareTrendChart = null;
let convergenceChart = null;

let heatmapOrder = [];
let heatmapBuilt = false;
let currentDataLabel = CSV_PATH;
let _eventsWired = false;

let _normStatsCache = new Map();
let _yearScoresCache = new Map();
let _slopeCache = new Map();
let _avgCompositeCache = new Map();
let _indicatorScaleCache = new Map();
let _lastComputedMAE = null;

function setStatus(msg, isError = false) {
  if (!statusBox) return;
  statusBox.textContent = msg;
  statusBox.classList.toggle("error", isError);
}

function safeGet(state, year) {
  return stateData?.[state]?.[year] ?? null;
}

function hasDataLoaded() {
  return states.length > 0 && years.length > 0;
}

function mean(arr) {
  return arr.length ? arr.reduce((a, b) => a + b, 0) / arr.length : 0;
}

function std(arr) {
  if (!arr.length) return 1;
  const m = mean(arr);
  return Math.sqrt(mean(arr.map((x) => (x - m) ** 2))) || 1;
}

function cap(s) {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

function indicatorLabel(key) {
  return INDICATOR_INFO[key]?.label ?? cap(String(key).replace(/_/g, " "));
}

function indicatorHint(key) {
  return INDICATOR_INFO[key]?.hint ?? "Development indicator";
}

function isInverseIndicator(key) {
  return INDICATOR_INFO[key]?.direction === "negative";
}

function indicatorAction(key) {
  return isInverseIndicator(key) ? `reduce ${indicatorLabel(key)}` : `improve ${indicatorLabel(key)}`;
}

function withAlpha(color, opacity) {
  const parsed = d3.color(color);
  if (!parsed) return color;
  parsed.opacity = opacity;
  return parsed.formatRgb();
}

function buildIndicatorPalette(th) {
  return d3.quantize(
    d3.interpolateRgbBasis([th.accent, th.violet, th.teal, th.accent]),
    INDICATORS.length
  );
}

function fmt(n, d = 2) {
  if (!Number.isFinite(n)) return "—";
  const s = n.toFixed(d);
  return s === "-0" || s === "-0.0" || s === "-0.00" ? s.slice(1) : s;
}

function clamp(n, a, b) {
  return Math.max(a, Math.min(b, n));
}

function debounce(fn, delay = 100) {
  let t = null;
  return (...args) => {
    clearTimeout(t);
    t = setTimeout(() => fn(...args), delay);
  };
}

function toast(msg) {
  if (!toastHost) return;
  const el = document.createElement("div");
  el.className = "toast";
  el.textContent = msg;
  toastHost.appendChild(el);
  requestAnimationFrame(() => el.classList.add("show"));
  setTimeout(() => {
    el.classList.remove("show");
    setTimeout(() => el.remove(), 300);
  }, 2200);
}

function escapeCsv(s) {
  s = String(s ?? "");
  return /[",\n]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

function weightsKey() {
  if (!weightMode || weightMode.value !== "custom") return "";
  return INDICATORS.map((k) => (+wEls[k].value).toFixed(3)).join("|");
}

function invalidateCaches() {
  _yearScoresCache.clear();
  _slopeCache.clear();
  _avgCompositeCache.clear();
  _indicatorScaleCache.clear();
  _lastComputedMAE = null;
}

function updateTopChips(selectedState, year) {
  if (chipData) chipData.textContent = `Data: ${states.length}×${years.length}×${INDICATORS.length}`;
  if (chipNorm) chipNorm.textContent = `Norm: ${normMode?.value ?? "minmax"}`;
  if (chipWeights) chipWeights.textContent = `Weights: ${weightMode?.value ?? "equal"}`;
  if (chipYear) chipYear.textContent = `Year: ${year}`;
}

function focusSection(id) {
  const el = document.getElementById(id);
  if (!el) return;
  el.scrollIntoView({ behavior: "smooth", block: "start" });
}

function getDifferentState(fromState) {
  return states.find((s) => s !== fromState) ?? fromState;
}

function readURLState() {
  const p = new URLSearchParams(location.search);
  return {
    state: p.get("state"),
    year: p.get("year"),
    norm: p.get("norm"),
    weights: p.get("weights"),
    chart: p.get("chart"),
  };
}

function writeURLState() {
  if (!stateSelect || !yearSlider || !normMode || !weightMode || !chartType) return;
  const p = new URLSearchParams(location.search);
  p.set("state", stateSelect.value || "");
  p.set("year", yearSlider.value || "");
  p.set("norm", normMode.value || "");
  p.set("weights", weightMode.value || "");
  p.set("chart", chartType.value || "");
  history.replaceState({}, "", `${location.pathname}?${p}`);
}

function normalizeCsvRow(row) {
  const out = {};
  Object.keys(row || {}).forEach((k) => {
    out[String(k).trim().toLowerCase()] = row[k];
  });

  return {
    state: out.state ?? out["state name"] ?? out.states ?? out.st ?? out.name,
    year: out.year ?? out.yr,
    education: out.education ?? out.edu,
    medical: out.medical ?? out.health ?? out.healthcare,
    agriculture: out.agriculture ?? out.agri,
    infrastructure: out.infrastructure ?? out.infra,
    income: out.income ?? out.gdp ?? out.percapita ?? out["per capita income"],
    literacy: out.literacy ?? out["literacy rate"],
    imr: out.imr ?? out["infant mortality rate"] ?? out.infant_mortality_rate,
    electricity: out.electricity ?? out["access to electricity"] ?? out["electricity access"],
    road_density: out.road_density ?? out["road density"] ?? out["road-density"],
    gsdp_growth: out.gsdp_growth ?? out["gsdp growth"] ?? out.growth,
    poverty_ratio: out.poverty_ratio ?? out["poverty ratio"] ?? out.poverty,
    women_workforce: out.women_workforce ?? out["women workforce participation"] ?? out["female workforce participation"] ?? out["women workforce"],
    sanitation: out.sanitation ?? out["sanitation coverage"],
  };
}

function buildStateData(rows) {
  const sd = {};
  const stateSet = new Set();
  const yearSet = new Set();

  rows.forEach((r) => {
    const state = (r.state || "").trim();
    const year = String((r.year || "").trim());
    if (!state || !year) return;

    const raw = {};
    INDICATORS.forEach((k) => {
      raw[k] = r[k] === "" || r[k] == null ? NaN : +r[k];
    });

    if (!sd[state]) sd[state] = {};
    sd[state][year] = {
      raw,
      imputed: Object.fromEntries(INDICATORS.map((k) => [k, false])),
    };

    stateSet.add(state);
    yearSet.add(year);
  });

  const st = Array.from(stateSet).sort();
  const yr = Array.from(yearSet)
    .map(Number).sort((a, b) => a - b).map(String);

  yr.forEach((y) => {
    INDICATORS.forEach((k) => {
      const vals = st.map((s) => sd?.[s]?.[y]?.raw?.[k]).filter((v) => Number.isFinite(v));
      const m = vals.length ? mean(vals) : 0;
      st.forEach((s) => {
        const cell = sd?.[s]?.[y];
        if (!cell) return;
        if (!Number.isFinite(cell.raw[k])) {
          cell.raw[k] = m;
          cell.imputed[k] = true;
        }
      });
    });
  });

  return { sd, states: st, years: yr };
}

function applyDataset(rows, label = CSV_PATH) {
  const required = ["state", "year", ...INDICATORS];
  const sample = rows[0] || {};
  const missing = required.filter((k) => !(k in sample) || sample[k] == null);
  if (missing.length) {
    throw new Error(`Missing CSV columns after header normalisation: ${missing.join(", ")}`);
  }

  _normStatsCache.clear();
  invalidateCaches();
  heatmapBuilt = false;

  rawRows = rows;
  currentDataLabel = label;

  const built = buildStateData(rawRows);
  stateData = built.sd;
  states = built.states;
  years = built.years;

  if (stateSelect) {
    stateSelect.innerHTML = states.map((s) => `<option value="${s}">${s}</option>`).join("");
  }

  if (yearSlider) {
    yearSlider.min = years[0];
    yearSlider.max = years[years.length - 1];
    yearSlider.value = years[0];
    yearSlider.setAttribute("aria-valuetext", years[0]);
  }
  if (yearLabel) yearLabel.textContent = years[0];

  if (simIndicator && !simIndicator.options.length) {
    simIndicator.innerHTML = INDICATORS.map((k) => `<option value="${k}">${indicatorLabel(k)}</option>`).join("");
  }

  buildHeatmap1();
  renderAll();
}

async function loadCsvFromFile(file) {
  if (!file) return;
  const text = await file.text();
  const rows = d3.csvParse(text).map(normalizeCsvRow);
  if (!rows.length) throw new Error("Uploaded CSV contains 0 rows");
  applyDataset(rows, file.name || "uploaded.csv");
  setStatus(`Loaded ${file.name || "uploaded.csv"} · ${states.length} states × ${years.length} years`);
  toast(`Loaded ${file.name || "CSV"} successfully`);
}

function computeNormStats(year) {
  const key = `${year}`;
  if (_normStatsCache.has(key)) return _normStatsCache.get(key);

  const stats = {};
  INDICATORS.forEach((k) => {
    const vals = states.map((s) => safeGet(s, year)?.raw?.[k]).filter((v) => Number.isFinite(v));
    stats[k] = {
      mn: d3.min(vals) ?? 0,
      mx: d3.max(vals) ?? 1,
      m: mean(vals.length ? vals : [0]),
      s: std(vals.length ? vals : [1]),
    };
  });

  _normStatsCache.set(key, stats);
  return stats;
}

function normalizeValue(v, stat, mode, indicatorKey) {
  let normalized;
  if (mode === "zscore") normalized = (v - stat.m) / stat.s;
  else {
    const denom = (stat.mx - stat.mn) || 1;
    normalized = (v - stat.mn) / denom;
  }

  if (isInverseIndicator(indicatorKey)) {
    return mode === "zscore" ? -normalized : 1 - normalized;
  }
  return normalized;
}

function renderWeightControls() {
  if (!weightsGrid) return;
  weightsGrid.innerHTML = INDICATOR_META.map((item) => `
    <div class="wItem">
      <div class="w-label">
        <span class="w-name">${item.label}</span>
        <span class="w-val" id="wv_${item.key}" aria-live="polite">—</span>
      </div>
      <input id="w_${item.key}" type="range" min="0" max="2" step="0.05" value="1"
        aria-label="${item.label} weight" aria-valuetext="—">
      <span class="w-hint">${item.hint}</span>
    </div>
  `).join("");

  wEls = Object.fromEntries(INDICATORS.map((k) => [k, document.getElementById(`w_${k}`)]));
  wvEls = Object.fromEntries(INDICATORS.map((k) => [k, document.getElementById(`wv_${k}`)]));
}

function getCustomWeights() {
  const w = {};
  let sumW = 0;
  INDICATORS.forEach((k) => {
    w[k] = +(wEls[k]?.value ?? 1);
    sumW += w[k];
  });
  if (sumW <= 0) sumW = 1;
  INDICATORS.forEach((k) => {
    w[k] /= sumW;
  });
  return w;
}

function setWeightLabels() {
  const w = getCustomWeights();
  INDICATORS.forEach((k) => {
    const val = w[k].toFixed(2);
    if (wvEls[k]) wvEls[k].textContent = val;
    if (wEls[k]) wEls[k].setAttribute("aria-valuetext", val);
  });
}

function equalWeights() {
  return Object.fromEntries(INDICATORS.map((k) => [k, 1 / INDICATORS.length]));
}

function pcaWeightsForYear(year, normModeValue) {
  const stats = computeNormStats(year);
  const X = states
    .map((s) => {
      const cell = safeGet(s, year);
      if (!cell) return null;
      return INDICATORS.map((k) => normalizeValue(cell.raw[k], stats[k], normModeValue, k));
    })
    .filter(Boolean);

  if (X.length < 2) return equalWeights();

  const p = INDICATORS.length;
  const colMeans = INDICATORS.map((_, j) => mean(X.map((r) => r[j])));
  const Z = X.map((r) => r.map((v, j) => v - colMeans[j]));

  const C = Array.from({ length: p }, () => new Array(p).fill(0));
  for (const row of Z) {
    for (let a = 0; a < p; a++) {
      for (let b = 0; b < p; b++) {
        C[a][b] += row[a] * row[b];
      }
    }
  }
  const denom = Math.max(1, Z.length - 1);
  for (let a = 0; a < p; a++) {
    for (let b = 0; b < p; b++) {
      C[a][b] /= denom;
    }
  }

  let v = new Array(p).fill(1 / p);
  for (let iter = 0; iter < 60; iter++) {
    const nv = new Array(p).fill(0);
    for (let a = 0; a < p; a++) {
      for (let b = 0; b < p; b++) {
        nv[a] += C[a][b] * v[b];
      }
    }
    const norm = Math.sqrt(nv.reduce((acc, x) => acc + x * x, 0)) || 1;
    v = nv.map((x) => x / norm);
  }

  const abs = v.map(Math.abs);
  const sum = abs.reduce((a, b) => a + b, 0) || 1;
  return Object.fromEntries(INDICATORS.map((k, i) => [k, abs[i] / sum]));
}

function currentWeights(year) {
  const wm = weightMode?.value ?? "equal";
  if (wm === "custom") return getCustomWeights();
  if (wm === "pca") return pcaWeightsForYear(year, normMode?.value ?? "minmax");
  return equalWeights();
}

function computeIndicatorVisualScales(year) {
  const key = `${year}|${normMode?.value ?? "minmax"}`;
  if (_indicatorScaleCache.has(key)) return _indicatorScaleCache.get(key);

  const stats = computeNormStats(year);
  const scales = {};
  INDICATORS.forEach((k) => {
    const vals = states
      .map((s) => {
        const cell = safeGet(s, year);
        if (!cell) return NaN;
        return normalizeValue(cell.raw[k], stats[k], normMode?.value ?? "minmax", k);
      })
      .filter((v) => Number.isFinite(v));
    const mn = d3.min(vals) ?? 0;
    const mx = d3.max(vals) ?? 1;
    scales[k] = { mn, mx, denom: (mx - mn) || 1 };
  });

  _indicatorScaleCache.set(key, scales);
  return scales;
}

function indicatorVisualScore(state, year, indicatorKey) {
  const cell = safeGet(state, year);
  if (!cell) return null;
  const stats = computeNormStats(year);
  const scales = computeIndicatorVisualScales(year);
  const oriented = normalizeValue(cell.raw[indicatorKey], stats[indicatorKey], normMode?.value ?? "minmax", indicatorKey);
  const scale = scales[indicatorKey];
  return 100 * (oriented - scale.mn) / scale.denom;
}

function indicatorProfile(state, year) {
  return Object.fromEntries(
    INDICATORS.map((k) => [k, indicatorVisualScore(state, year, k)])
  );
}

function compositeForStateYear(state, year) {
  const cell = safeGet(state, year);
  if (!cell) return null;

  const stats = computeNormStats(year);
  const mode = normMode?.value ?? "minmax";
  const w = currentWeights(year);

  let scoreRaw = 0;
  INDICATORS.forEach((k) => {
    scoreRaw += w[k] * normalizeValue(cell.raw[k], stats[k], mode, k);
  });

  return { scoreRaw, imputed: cell.imputed };
}

function rescaleScoresTo100(scoreRawMap) {
  const vals = Object.values(scoreRawMap).filter((v) => Number.isFinite(v));
  const mn = d3.min(vals) ?? 0;
  const mx = d3.max(vals) ?? 1;
  const denom = (mx - mn) || 1;
  const score100 = {};
  Object.entries(scoreRawMap).forEach(([s, v]) => {
    score100[s] = 100 * (v - mn) / denom;
  });
  return { score100, mn, mx, denom };
}

function bootstrapCI(state, year, B = 300) {
  const cell = safeGet(state, year);
  if (!cell) return null;

  const stats = computeNormStats(year);
  const mode = normMode?.value ?? "minmax";
  const w = currentWeights(year);
  const p = INDICATORS.length;

  const stateRows = states.map((s) => {
    const c = safeGet(s, year);
    if (!c) return null;
    return INDICATORS.map((k) => normalizeValue(c.raw[k], stats[k], mode, k));
  }).filter(Boolean);

  const n = stateRows.length;
  if (n < 2) return null;

  const wArr = INDICATORS.map((k) => w[k]);
  const colVals = INDICATORS.map((k, j) => stateRows.map((r) => r[j]));
  const stateNorm = INDICATORS.map((k) => normalizeValue(cell.raw[k], stats[k], mode, k));

  const samples = [];
  for (let b = 0; b < B; b++) {
    let score = 0;
    for (let j = 0; j < p; j++) {
      const pool = colVals[j];
      const drawn = pool[Math.floor(Math.random() * pool.length)];
      const base = stateNorm[j];
      score += wArr[j] * (0.7 * base + 0.3 * drawn);
    }
    samples.push(score);
  }

  samples.sort((a, b) => a - b);
  const lo = samples[Math.floor(0.025 * B)];
  const hi = samples[Math.ceil(0.975 * B) - 1] ?? samples[samples.length - 1];
  return { lo, hi };
}

function robustOutlierFlags(score100) {
  const vals = Object.values(score100).slice().sort((a, b) => a - b);
  const mid = Math.floor(vals.length / 2);
  const median = vals[mid] ?? 0;
  const absDev = vals.map((v) => Math.abs(v - median)).sort((a, b) => a - b);
  const mad = absDev[Math.floor(absDev.length / 2)] || 1;

  const flags = {};
  Object.entries(score100).forEach(([s, v]) => {
    const rz = 0.6745 * (v - median) / mad;
    flags[s] = Math.abs(rz) >= 3.5;
  });
  return flags;
}

function clusterCuts(score100) {
  const sorted = Object.values(score100).slice().sort((a, b) => b - a);
  const n = sorted.length || 1;
  return {
    highCut: sorted[Math.floor(n * 0.33)] ?? sorted[0] ?? 0,
    lowCut: sorted[Math.floor(n * 0.66)] ?? sorted[n - 1] ?? 0,
  };
}

function clusterLabel(score, cuts) {
  if (score >= cuts.highCut) return "High";
  if (score <= cuts.lowCut) return "Low";
  return "Medium";
}

function linearRegression(x, y) {
  const n = x.length;
  const sumX = x.reduce((a, b) => a + b, 0);
  const sumY = y.reduce((a, b) => a + b, 0);
  const sumXY = x.reduce((s, xi, i) => s + xi * y[i], 0);
  const sumXX = x.reduce((s, xi) => s + xi * xi, 0);
  const D = n * sumXX - sumX * sumX;
  const slope = D === 0 ? 0 : (n * sumXY - sumX * sumY) / D;
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

function pearsonCorrelation(a, b) {
  if (!a.length || a.length !== b.length) return 0;
  const meanA = mean(a);
  const meanB = mean(b);
  let num = 0;
  let denA = 0;
  let denB = 0;
  for (let i = 0; i < a.length; i++) {
    const da = a[i] - meanA;
    const db = b[i] - meanB;
    num += da * db;
    denA += da * da;
    denB += db * db;
  }
  const den = Math.sqrt(denA * denB) || 1;
  return clamp(num / den, -1, 1);
}

function rankArray(values) {
  const indexed = values.map((value, index) => ({ value, index }));
  indexed.sort((a, b) => a.value - b.value);

  const ranks = new Array(values.length);
  let i = 0;
  while (i < indexed.length) {
    let j = i;
    while (j + 1 < indexed.length && indexed[j + 1].value === indexed[i].value) j++;
    const avgRank = (i + j + 2) / 2;
    for (let k = i; k <= j; k++) ranks[indexed[k].index] = avgRank;
    i = j + 1;
  }
  return ranks;
}

function spearmanCorrelation(a, b) {
  if (!a.length || a.length !== b.length) return 0;
  return pearsonCorrelation(rankArray(a), rankArray(b));
}

function forecastStateYear(state, targetYear) {
  const preds = {};
  INDICATORS.forEach((k) => {
    const xVals = years
      .filter((yy) => Number.isFinite(safeGet(state, yy)?.raw?.[k]))
      .map(Number);
    const yVals = xVals.map((x) => safeGet(state, String(x))?.raw?.[k]);

    if (xVals.length < 2) {
      preds[k] = safeGet(state, years[years.length - 1])?.raw?.[k] ?? 0;
      return;
    }
    const { slope, intercept } = linearRegression(xVals, yVals);
    preds[k] = slope * targetYear + intercept;
  });
  return preds;
}

function evaluateForecastMAE() {
  if (years.length < 3) return null;

  const trainYears = years.slice(0, years.length - 1).map(Number);
  const testYear = Number(years[years.length - 1]);

  const errors = [];
  states.forEach((s) => {
    const pred = {};
    INDICATORS.forEach((k) => {
      const xVals = trainYears.filter((yy) => Number.isFinite(safeGet(s, String(yy))?.raw?.[k]));
      const yVals = xVals.map((yy) => safeGet(s, String(yy))?.raw?.[k]);
      if (xVals.length < 2) {
        pred[k] = safeGet(s, String(trainYears[trainYears.length - 1]))?.raw?.[k] ?? 0;
        return;
      }
      const { slope, intercept } = linearRegression(xVals, yVals);
      pred[k] = slope * testYear + intercept;
    });

    const actual = safeGet(s, String(testYear))?.raw;
    if (!actual) return;

    const testStats = computeNormStats(String(testYear));
    const mode = normMode.value;
    const w = currentWeights(String(testYear));

    let predRaw = 0;
    let actRaw = 0;
    INDICATORS.forEach((k) => {
      predRaw += w[k] * normalizeValue(pred[k], testStats[k], mode, k);
      actRaw += w[k] * normalizeValue(actual[k], testStats[k], mode, k);
    });
    errors.push(Math.abs(predRaw - actRaw));
  });

  return errors.length ? mean(errors) : null;
}

function computeYearScores(year) {
  const key = `${year}|${normMode.value}|${weightMode.value}|${weightsKey()}`;
  if (_yearScoresCache.has(key)) return _yearScoresCache.get(key);

  const raw = {};
  states.forEach((s) => {
    const r = compositeForStateYear(s, year);
    if (r) raw[s] = r.scoreRaw;
  });

  const { score100, mn, mx, denom } = rescaleScoresTo100(raw);
  const cuts = clusterCuts(score100);
  const outliers = robustOutlierFlags(score100);

  const ci100 = {};
  states.forEach((s) => {
    const ci = bootstrapCI(s, year, 300);
    if (!ci || !Number.isFinite(raw[s])) return;
    ci100[s] = {
      lo: 100 * (ci.lo - mn) / denom,
      hi: 100 * (ci.hi - mn) / denom,
    };
  });

  const result = { score100, cuts, outliers, ci100, raw, mn, mx, denom };
  _yearScoresCache.set(key, result);
  return result;
}

function buildInsights(selectedState, year, yearScores) {
  const cell = safeGet(selectedState, year);
  if (!cell) return [];

  const { score100 } = yearScores;
  const ranked = Object.entries(score100).sort((a, b) => b[1] - a[1]).map(([s]) => s);
  const rank = ranked.indexOf(selectedState) + 1;

  const xs = [];
  const ys = [];
  years.forEach((yy) => {
    const comp = compositeForStateYear(selectedState, yy);
    if (!comp) return;
    xs.push(Number(yy));
    ys.push(comp.scoreRaw);
  });

  const slopeText = xs.length >= 2 ? linearRegression(xs, ys).slope.toFixed(4) : "—";

  const profile = indicatorProfile(selectedState, year);
  const indicatorArr = INDICATORS
    .map((k) => ({ k, v: profile[k] }))
    .sort((a, b) => a.v - b.v);
  const weakest = indicatorArr.slice(0, 2).map((x) => indicatorLabel(x.k)).join(" & ");
  const strongest = indicatorArr.slice(-2).reverse().map((x) => indicatorLabel(x.k)).join(" & ");

  const score = score100[selectedState];
  const cluster = clusterLabel(score, yearScores.cuts);

  return [
    `Rank in ${year}: #${rank} out of ${states.length} states (cluster: ${cluster}).`,
    `Trend slope: ${slopeText} composite units/year — ${Number(slopeText) >= 0 ? "improving" : "declining"} trajectory.`,
    `Weakest indicators: ${weakest}. Targeting these offers the fastest composite lift.`,
    `Strongest indicators: ${strongest}. Maintain and leverage these as policy anchors.`,
    `Policy priority: ${indicatorArr[0] ? indicatorAction(indicatorArr[0].k) : "refine the weakest indicator"} for maximum impact.`,
  ];
}

function kendallTau(rankA, rankB) {
  const n = rankA.length;
  let concordant = 0;
  let discordant = 0;
  for (let i = 0; i < n - 1; i++) {
    for (let j = i + 1; j < n; j++) {
      const signA = Math.sign(rankA[i] - rankA[j]);
      const signB = Math.sign(rankB[i] - rankB[j]);
      if (signA * signB > 0) concordant++;
      else if (signA * signB < 0) discordant++;
    }
  }
  const denom = n * (n - 1) / 2;
  return denom ? (concordant - discordant) / denom : 0;
}

function runSensitivity() {
  if (!yearSlider || !weightMode || !normMode) return;
  const year = yearSlider.value;
  const eqW = equalWeights();
  const eqRaw = {};
  states.forEach((s) => {
    const cell = safeGet(s, year);
    if (!cell) return;
    const stats = computeNormStats(year);
    let score = 0;
    INDICATORS.forEach((k) => {
      score += eqW[k] * normalizeValue(cell.raw[k], stats[k], normMode.value, k);
    });
    eqRaw[s] = score;
  });
  const eqSorted = Object.entries(eqRaw).sort((a, b) => b[1] - a[1]).map(([s]) => s);

  const curScores = computeYearScores(year).score100;
  const curSorted = Object.entries(curScores).sort((a, b) => b[1] - a[1]).map(([s]) => s);

  const stateList = states.filter((s) => eqRaw[s] != null && curScores[s] != null);
  const rankEq = stateList.map((s) => eqSorted.indexOf(s));
  const rankCur = stateList.map((s) => curSorted.indexOf(s));

  const tau = kendallTau(rankEq, rankCur);
  toast(`Kendall τ (equal vs ${weightMode.value}): ${tau.toFixed(3)} — ${Math.abs(tau) > 0.8 ? "rankings are stable" : "weight choice affects ranking"}`);
}

function getCSSVar(name) {
  return getComputedStyle(document.documentElement).getPropertyValue(name).trim();
}

function chartTheme() {
  const isLight = document.documentElement.getAttribute("data-theme") === "light";
  return {
    canvasBg: getCSSVar("--surface-0") || (isLight ? "hsl(0,0%,100%)" : "hsl(226,22%,8%)"),
    gridColor: isLight ? "rgba(30,40,80,0.08)" : "rgba(180,200,255,0.07)",
    tickColor: isLight ? "rgba(30,40,80,0.50)" : "rgba(180,200,255,0.45)",
    legendColor: isLight ? "rgba(30,40,80,0.70)" : "rgba(200,210,240,0.75)",
    tooltipBg: isLight ? "rgba(255,255,255,0.96)" : "rgba(14,18,36,0.95)",
    tooltipBorder: isLight ? "rgba(30,40,80,0.14)" : "rgba(150,180,255,0.18)",
    tooltipText: isLight ? "#0d1830" : "#e2e8f8",
    accent: getCSSVar("--accent") || "#4f8ef7",
    violet: getCSSVar("--violet") || "#7c6af7",
    teal: getCSSVar("--teal") || "#22d3c8",
    danger: getCSSVar("--danger") || "#ef4444",
  };
}

function registerCanvasBgPlugin() {
  if (Chart.registry.plugins.get("csdiCanvasBg")) return;
  Chart.register({
    id: "csdiCanvasBg",
    beforeDraw(chart) {
      const { ctx, chartArea } = chart;
      if (!chartArea) return;
      const th = chartTheme();
      ctx.save();
      ctx.fillStyle = th.canvasBg;
      ctx.fillRect(0, 0, chart.width, chart.height);
      ctx.restore();
    },
  });
}

function sharedChartOptions(overrides = {}) {
  const th = chartTheme();
  const scaleDefaults = {
    grid: { color: th.gridColor, drawBorder: false },
    ticks: { color: th.tickColor, font: { family: "'Inter', sans-serif", size: 11 } },
    title: { color: th.legendColor, font: { family: "'Inter', sans-serif", size: 11, weight: "600" } },
  };
  return {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 550, easing: "easeInOutQuart" },
    plugins: {
      legend: {
        labels: {
          color: th.legendColor,
          font: { family: "'Inter', sans-serif", size: 11, weight: "600" },
          boxWidth: 12,
          boxHeight: 12,
          borderRadius: 3,
          useBorderRadius: true,
          padding: 14,
        },
      },
      tooltip: {
        backgroundColor: th.tooltipBg,
        borderColor: th.tooltipBorder,
        borderWidth: 1,
        titleColor: th.tooltipText,
        bodyColor: th.tooltipText,
        padding: 10,
        cornerRadius: 10,
        titleFont: { family: "'Inter', sans-serif", weight: "700", size: 12 },
        bodyFont: { family: "'Inter', sans-serif", size: 11.5 },
      },
    },
    scales: {
      x: { ...scaleDefaults },
      y: { ...scaleDefaults },
    },
    ...overrides,
  };
}

function renderMainChart(selectedState, year, yearScores) {
  const canvas = byId("mainChart");
  if (!canvas || !chartType) return;
  if (mainChart) {
    mainChart.destroy();
    mainChart = null;
  }
  const ctx = canvas.getContext("2d");
  const type = chartType.value;
  const th = chartTheme();
  const palette = buildIndicatorPalette(th);

  if (type === "line") {
    const x = [];
    const y = [];
    years.forEach((yy) => {
      const comp = compositeForStateYear(selectedState, yy);
      if (!comp) return;
      x.push(Number(yy));
      y.push(comp.scoreRaw);
    });

    if (x.length < 2) {
      if (chartNote) chartNote.textContent = "Not enough years to draw trend.";
      return;
    }

    const { slope, intercept } = linearRegression(x, y);
    const trend = x.map((xx) => slope * xx + intercept);

    mainChart = new Chart(ctx, {
      type: "line",
      data: {
        labels: x.map(String),
        datasets: [
          {
            label: `${selectedState} (raw index)`,
            data: y,
            tension: 0.3,
            pointRadius: 5,
            pointHoverRadius: 7,
            borderColor: th.accent,
            backgroundColor: withAlpha(th.accent, 0.13),
            borderWidth: 2,
            fill: true,
          },
          {
            label: "OLS trend",
            data: trend,
            borderDash: [6, 4],
            tension: 0,
            pointRadius: 0,
            borderColor: th.violet,
            borderWidth: 1.5,
          },
        ],
      },
      options: sharedChartOptions(),
    });
    if (chartSub) chartSub.textContent = "Composite trend over time";
    if (chartMeta) chartMeta.textContent = "OLS + yearly composite";
    if (chartNote) chartNote.textContent = `y = ${slope.toFixed(4)}x + ${intercept.toFixed(2)}  (raw composite index)`;
    return;
  }

  const cell = safeGet(selectedState, year);
  if (!cell) {
    if (chartNote) chartNote.textContent = `No data for ${selectedState} in ${year}`;
    return;
  }

  const profile = indicatorProfile(selectedState, year);
  const labels = INDICATORS.map((k) => indicatorLabel(k));
  const values = INDICATORS.map((k) => profile[k]);
  const barColors = palette;

  mainChart = new Chart(ctx, {
    type,
    data: {
      labels,
      datasets: [{
        label: `${selectedState} (${year})`,
        data: values,
        backgroundColor: type === "bar"
          ? barColors
          : barColors,
        borderColor: type === "bar" ? barColors : undefined,
        borderWidth: type === "bar" ? 0 : undefined,
        borderRadius: type === "bar" ? 6 : undefined,
        hoverOffset: type === "pie" ? 6 : undefined,
      }],
    },
    options: sharedChartOptions(type === "pie" ? { scales: {} } : {}),
  });

  if (chartSub) chartSub.textContent = "Direction-corrected indicator scores (0–100)";
  if (chartMeta) chartMeta.textContent = `${INDICATORS.length} indicators`;
  const s100 = yearScores.score100[selectedState];
  const ci = yearScores.ci100[selectedState];
  if (chartNote) {
    chartNote.textContent =
      `Composite (${year}) = ${fmt(s100, 2)} / 100` +
      (ci ? ` · 95% CI: ${fmt(ci.lo, 1)}–${fmt(ci.hi, 1)}` : "") +
      " · Indicator bars are normalized and direction-corrected.";
  }
}

function renderScatter(year, yearScores) {
  const canvas = byId("scatterChart");
  if (!canvas) return;
  if (scatterChart) {
    scatterChart.destroy();
    scatterChart = null;
  }
  const ctx = canvas.getContext("2d");
  const th = chartTheme();
  const { score100, cuts } = yearScores;

  const groups = { High: [], Medium: [], Low: [] };
  states.forEach((s) => {
    const literacy = indicatorVisualScore(s, year, "literacy");
    const income = indicatorVisualScore(s, year, "income");
    if (!Number.isFinite(literacy) || !Number.isFinite(income)) return;
    const cl = clusterLabel(score100[s], cuts);
    groups[cl].push({ x: literacy, y: income, state: s });
  });

  const colours = {
    High: th.teal,
    Medium: th.violet,
    Low: th.danger,
  };

  const baseOptions = sharedChartOptions();
  const datasets = Object.entries(groups).map(([name, pts]) => ({
    label: name,
    data: pts,
    backgroundColor: withAlpha(colours[name], 0.8),
    borderColor: colours[name],
    borderWidth: 1.5,
    pointRadius: 7,
    pointHoverRadius: 9,
  }));

  scatterChart = new Chart(ctx, {
    type: "scatter",
    data: { datasets },
    options: {
      ...baseOptions,
      parsing: false,
      plugins: {
        ...baseOptions.plugins,
        tooltip: {
          ...baseOptions.plugins.tooltip,
          callbacks: {
            label: (c) => `${c.raw.state}: Literacy ${fmt(c.raw.x, 1)}, Income ${fmt(c.raw.y, 1)}`,
          },
        },
      },
      scales: {
        x: {
          ...baseOptions.scales.x,
          suggestedMin: 0,
          suggestedMax: 100,
          grace: "8%",
          title: { display: true, text: "Literacy Score", color: chartTheme().tickColor }
        },
        y: {
          ...baseOptions.scales.y,
          suggestedMin: 0,
          suggestedMax: 100,
          grace: "8%",
          title: { display: true, text: "Income Score", color: chartTheme().tickColor }
        },
      },
    },
  });
}

function buildHeatmap1() {
  if (!heatmapLegend || !heatmapTip || !heatmapWrap || heatmapSvg.empty()) return;
  const all = [];
  years.forEach((y) => Object.values(computeYearScores(y).score100).forEach((v) => all.push(v)));

  const gmin = d3.min(all) ?? 0;
  const gmax = d3.max(all) ?? 100;
  const color = d3.scaleSequential().domain([gmin, gmax]).interpolator(d3.interpolateYlGnBu);

  heatmapLegend.textContent = `Composite scale: ${gmin.toFixed(1)} → ${gmax.toFixed(1)}`;

  const cellW = 44;
  const cellH = 22;
  const leftPad = 180;
  const topPad = 40;
  const rightPad = 12;
  const width = leftPad + years.length * cellW + rightPad;
  const height = topPad + states.length * cellH + 12;

  heatmapSvg.attr("width", width).attr("height", height);
  heatmapSvg.selectAll("*").remove();

  heatmapSvg.selectAll(".yearLabel")
    .data(years).enter().append("text")
    .attr("x", (d, i) => leftPad + i * cellW + cellW / 2)
    .attr("y", 26)
    .attr("text-anchor", "middle")
    .attr("fill", "#cfe0ff")
    .attr("font-size", 12)
    .text((d) => d);

  heatmapSvg.selectAll(".stateLabel")
    .data(states).enter().append("text")
    .attr("class", "stateLabel")
    .attr("x", leftPad - 10)
    .attr("y", (d, i) => topPad + i * cellH + cellH / 2 + 4)
    .attr("text-anchor", "end")
    .attr("fill", "#cbd5e1")
    .attr("font-size", 12)
    .text((d) => d);

  heatmapOrder = states.slice();

  const cells = [];
  years.forEach((y, c) => {
    const ys = computeYearScores(y);
    heatmapOrder.forEach((s, r) => {
      const v = ys.score100[s];
      const imp = safeGet(s, y)?.imputed || {};
      const anyImp = INDICATORS.some((k) => imp[k] === true);
      cells.push({ s, y, r, c, v, anyImp });
    });
  });

  heatmapSvg.selectAll(".cell")
    .data(cells).enter().append("rect")
    .attr("class", "cell")
    .attr("x", (d) => leftPad + d.c * cellW)
    .attr("y", (d) => topPad + d.r * cellH)
    .attr("width", cellW - 2)
    .attr("height", cellH - 2)
    .attr("rx", 4)
    .attr("fill", (d) => Number.isFinite(d.v) ? color(d.v) : "#1c2432")
    .attr("stroke", "rgba(255,255,255,0.08)")
    .attr("stroke-width", 1)
    .attr("stroke-dasharray", (d) => d.anyImp ? "3,2" : null)
    .style("cursor", "pointer")
    .on("mousemove", (event, d) => {
      heatmapTip.classList.remove("hidden");
      heatmapTip.setAttribute("aria-hidden", "false");
      heatmapTip.innerHTML = `<b>${d.s}</b> · ${d.y}<br/>Composite: ${fmt(d.v, 2)}`;
      const rect = heatmapWrap.getBoundingClientRect();
      heatmapTip.style.left = `${event.clientX - rect.left}px`;
      heatmapTip.style.top = `${event.clientY - rect.top}px`;
    })
    .on("mouseleave", () => {
      heatmapTip.classList.add("hidden");
      heatmapTip.setAttribute("aria-hidden", "true");
    })
    .on("click", (event, d) => {
      if (stateSelect) stateSelect.value = d.s;
      if (yearSlider) {
        yearSlider.value = d.y;
        yearSlider.setAttribute("aria-valuetext", d.y);
      }
      if (yearLabel) yearLabel.textContent = d.y;
      renderAll();
    });

  heatmapBuilt = true;
}

function updateHeatmap1Highlight() {
  if (!heatmapBuilt || !stateSelect || !yearSlider || heatmapSvg.empty()) return;
  const selS = stateSelect.value;
  const selY = yearSlider.value;

  heatmapSvg.selectAll(".cell")
    .attr("stroke", (d) => {
      if (d.s === selS && d.y === selY) return "rgba(255,255,255,0.92)";
      if (d.s === selS || d.y === selY) return "rgba(255,255,255,0.38)";
      return "rgba(255,255,255,0.08)";
    })
    .attr("stroke-width", (d) => {
      if (d.s === selS && d.y === selY) return 2;
      if (d.s === selS || d.y === selY) return 1.5;
      return 1;
    });
}

function stateSlopeRaw(state) {
  if (_slopeCache.has(state)) return _slopeCache.get(state);
  const xs = [];
  const ys = [];
  years.forEach((yy) => {
    const comp = compositeForStateYear(state, yy);
    if (!comp) return;
    xs.push(Number(yy));
    ys.push(comp.scoreRaw);
  });
  const slope = xs.length >= 2 ? linearRegression(xs, ys).slope : 0;
  _slopeCache.set(state, slope);
  return slope;
}

function avgComposite100(state) {
  if (_avgCompositeCache.has(state)) return _avgCompositeCache.get(state);
  const vals = years
    .map((y) => computeYearScores(y).score100[state])
    .filter((v) => Number.isFinite(v));
  const a = vals.length ? mean(vals) : -Infinity;
  _avgCompositeCache.set(state, a);
  return a;
}

function sortHeatmapRows(year, yearScores) {
  if (!heatmapSort || heatmapSvg.empty()) return;
  const mode = heatmapSort.value;
  const yearScore = (s) => yearScores.score100[s] ?? -Infinity;
  const clusterKey = (s) => ({ High: 3, Medium: 2, Low: 1 })[clusterLabel(yearScore(s), yearScores.cuts)] ?? 0;

  let ordered = states.slice();
  if (mode === "yearScore") ordered.sort((a, b) => yearScore(b) - yearScore(a));
  else if (mode === "avg") ordered.sort((a, b) => avgComposite100(b) - avgComposite100(a));
  else if (mode === "slope") ordered.sort((a, b) => stateSlopeRaw(b) - stateSlopeRaw(a));
  else if (mode === "cluster") ordered.sort((a, b) => clusterKey(b) - clusterKey(a));
  else ordered.sort((a, b) => a.localeCompare(b));

  heatmapOrder = ordered;

  const cellH = 22;
  const topPad = 40;
  const leftPad = 180;

  heatmapSvg.selectAll(".stateLabel")
    .data(heatmapOrder, (d) => d)
    .join("text")
    .attr("class", "stateLabel")
    .attr("x", leftPad - 10)
    .attr("y", (d, i) => topPad + i * cellH + cellH / 2 + 4)
    .attr("text-anchor", "end")
    .attr("fill", "#cbd5e1")
    .attr("font-size", 12)
    .text((d) => d);

  const rowIndex = Object.fromEntries(heatmapOrder.map((s, i) => [s, i]));

  heatmapSvg.selectAll(".cell")
    .transition().duration(320)
    .attr("y", (d) => {
      d.r = rowIndex[d.s];
      return topPad + d.r * cellH;
    });

  updateHeatmap1Highlight();
}

function buildSectorHeatmap(year) {
  if (!sectorWrap || !sectorLegend || !sectorTip || sectorSvg.empty()) return;
  const cellW = 130;
  const cellH = 22;
  const leftPad = 180;
  const topPad = 40;
  const width = leftPad + INDICATORS.length * cellW + 12;
  const height = topPad + states.length * cellH + 12;
  const color = d3.scaleSequential().domain([0, 100]).interpolator(d3.interpolatePuBuGn);
  sectorLegend.textContent = `Indicator score (${year}): 0.0 → 100.0`;

  sectorSvg.attr("width", width).attr("height", height);
  sectorSvg.selectAll("*").remove();

  sectorSvg.selectAll(".colLabel")
    .data(INDICATORS).enter().append("text")
    .attr("x", (d, i) => leftPad + i * cellW + cellW / 2)
    .attr("y", 26)
    .attr("text-anchor", "middle")
    .attr("fill", "#cfe0ff")
    .attr("font-size", 12)
    .text((d) => indicatorLabel(d));

  const rowStates = heatmapOrder.length ? heatmapOrder : states;

  sectorSvg.selectAll(".rowLabel")
    .data(rowStates).enter().append("text")
    .attr("x", leftPad - 10)
    .attr("y", (d, i) => topPad + i * cellH + cellH / 2 + 4)
    .attr("text-anchor", "end")
    .attr("fill", "#cbd5e1")
    .attr("font-size", 12)
    .text((d) => d);

  const cells = [];
  rowStates.forEach((s, r) => {
    INDICATORS.forEach((k, c) => {
      const cell = safeGet(s, year);
      cells.push({
        s,
        k,
        year,
        r,
        c,
        raw: cell?.raw?.[k],
        v: indicatorVisualScore(s, year, k),
        imp: cell?.imputed?.[k] === true,
      });
    });
  });

  sectorSvg.selectAll(".scell")
    .data(cells).enter().append("rect")
    .attr("class", "scell")
    .attr("x", (d) => leftPad + d.c * cellW)
    .attr("y", (d) => topPad + d.r * cellH)
    .attr("width", cellW - 2)
    .attr("height", cellH - 2)
    .attr("rx", 4)
    .attr("fill", (d) => Number.isFinite(d.v) ? color(d.v) : "#1c2432")
    .attr("stroke", "rgba(255,255,255,0.08)")
    .attr("stroke-width", 1)
    .attr("stroke-dasharray", (d) => d.imp ? "3,2" : null)
    .on("mousemove", (event, d) => {
      sectorTip.classList.remove("hidden");
      sectorTip.setAttribute("aria-hidden", "false");
      sectorTip.innerHTML =
        `<b>${d.s}</b> · ${d.year}<br/>${indicatorLabel(d.k)} score: ${fmt(d.v, 2)} / 100<br/>Raw: ${fmt(d.raw, 2)}${d.imp ? " (imputed)" : ""}`;
      const rect = sectorWrap.getBoundingClientRect();
      sectorTip.style.left = `${event.clientX - rect.left}px`;
      sectorTip.style.top = `${event.clientY - rect.top}px`;
    })
    .on("mouseleave", () => {
      sectorTip.classList.add("hidden");
      sectorTip.setAttribute("aria-hidden", "true");
    });
}

function buildCorrelationHeatmap(year) {
  if (!corrWrap || !corrLegend || !corrTip || corrSvg.empty()) return;
  const labels = INDICATORS.slice();
  const stats = computeNormStats(year);
  const vectors = Object.fromEntries(labels.map((k) => [
    k,
    states
      .map((s) => {
        const cell = safeGet(s, year);
        if (!cell) return NaN;
        return normalizeValue(cell.raw[k], stats[k], normMode.value, k);
      })
      .filter((v) => Number.isFinite(v)),
  ]));

  const cells = [];
  labels.forEach((rowKey, r) => {
    labels.forEach((colKey, c) => {
      cells.push({
        rowKey,
        colKey,
        r,
        c,
        corr: rowKey === colKey ? 1 : spearmanCorrelation(vectors[rowKey], vectors[colKey]),
      });
    });
  });

  corrLegend.textContent = "Spearman ρ: -1.00 → +1.00";

  const cellSize = 34;
  const topPad = 110;
  const leftPad = 170;
  const width = leftPad + labels.length * cellSize + 16;
  const height = topPad + labels.length * cellSize + 16;
  const color = d3.scaleSequential().domain([-1, 1]).interpolator(d3.interpolateRdYlBu);

  corrSvg.attr("width", width).attr("height", height);
  corrSvg.selectAll("*").remove();

  corrSvg.selectAll(".corrCol")
    .data(labels).enter().append("text")
    .attr("x", (d, i) => leftPad + i * cellSize + cellSize / 2)
    .attr("y", 92)
    .attr("text-anchor", "start")
    .attr("transform", (d, i) => `rotate(-38 ${leftPad + i * cellSize + cellSize / 2} 92)`)
    .attr("fill", "#cfe0ff")
    .attr("font-size", 11)
    .text((d) => indicatorLabel(d));

  corrSvg.selectAll(".corrRow")
    .data(labels).enter().append("text")
    .attr("x", leftPad - 10)
    .attr("y", (d, i) => topPad + i * cellSize + cellSize / 2 + 4)
    .attr("text-anchor", "end")
    .attr("fill", "#cbd5e1")
    .attr("font-size", 11)
    .text((d) => indicatorLabel(d));

  corrSvg.selectAll(".corrCell")
    .data(cells).enter().append("rect")
    .attr("class", "corrCell")
    .attr("x", (d) => leftPad + d.c * cellSize)
    .attr("y", (d) => topPad + d.r * cellSize)
    .attr("width", cellSize - 2)
    .attr("height", cellSize - 2)
    .attr("rx", 4)
    .attr("fill", (d) => color(d.corr))
    .attr("stroke", "rgba(255,255,255,0.08)")
    .on("mousemove", (event, d) => {
      corrTip.classList.remove("hidden");
      corrTip.setAttribute("aria-hidden", "false");
      corrTip.innerHTML = `<b>${indicatorLabel(d.rowKey)}</b> × <b>${indicatorLabel(d.colKey)}</b><br/>ρ = ${fmt(d.corr, 2)} · ${year}`;
      const rect = corrWrap.getBoundingClientRect();
      corrTip.style.left = `${event.clientX - rect.left}px`;
      corrTip.style.top = `${event.clientY - rect.top}px`;
    })
    .on("mouseleave", () => {
      corrTip.classList.add("hidden");
      corrTip.setAttribute("aria-hidden", "true");
    });
}

function describeWeights(year) {
  const w = currentWeights(year);
  if ((weightMode?.value ?? "equal") === "equal") return "Equal weights across all indicators.";
  if ((weightMode?.value ?? "equal") === "pca") return "PCA-derived weights from the first principal component.";
  return `Custom weights: ${INDICATORS.map((k) => `${indicatorLabel(k)} ${fmt(100 * w[k], 1)}%`).join("; ")}.`;
}

function buildCitationText(selectedState, year) {
  const weightText = describeWeights(year);
  return [
    `Composite State Development Index (CSDI) dashboard extract for ${selectedState}, ${year}.`,
    `Dataset: ${currentDataLabel}. Coverage in current file: ${states.length} states/UTs across ${years.length} years with ${INDICATORS.length} indicators.`,
    `Method: ${(normMode?.value ?? "minmax") === "minmax" ? "Min-Max normalization" : "Z-score normalization"}; ${weightText}`,
    `Composite features included in this dashboard: clustering, bootstrap 95% confidence interval, OLS trend/forecasting, sensitivity testing, and indicator heatmaps.`,
    `Suggested citation note: "Author-generated CSDI dashboard analysis based on compiled state development indicators, processed in the CSDI research dashboard using ${normMode?.value ?? "minmax"} normalization and ${weightMode?.value ?? "equal"} weighting for year ${year}."`,
  ].join("\n");
}

function updateCitationOutput(selectedState, year) {
  if (!citationOutput) return;
  citationOutput.value = buildCitationText(selectedState, year);
}

function updateSimulator(selectedState, year, yearScores) {
  if (!simIndicator || !simTarget) return;
  const key = simIndicator.value || INDICATORS[0];
  const current = indicatorVisualScore(selectedState, year, key);
  const target = clamp(+simTarget.value, 0, 100);

  if (simTargetLabel) simTargetLabel.textContent = `${fmt(target, 0)} / 100`;
  if (simCurrentScore) simCurrentScore.textContent = Number.isFinite(current) ? `${fmt(current, 1)} / 100` : "—";
  if (simulatorCurrentMeta) simulatorCurrentMeta.textContent = `State: ${selectedState} · Year: ${year}`;

  const cell = safeGet(selectedState, year);
  if (!cell) {
    if (simProjectedComposite) simProjectedComposite.textContent = "—";
    if (simProjectedRank) simProjectedRank.textContent = "—";
    if (simulatorNote) simulatorNote.textContent = "No state-year data available for simulation.";
    return;
  }

  const stats = computeNormStats(year);
  const scales = computeIndicatorVisualScales(year);
  const weights = currentWeights(year);
  const scale = scales[key];
  const targetOriented = scale.mn + (target / 100) * scale.denom;

  let hypoRaw = 0;
  INDICATORS.forEach((indicatorKey) => {
    const oriented = indicatorKey === key
      ? targetOriented
      : normalizeValue(cell.raw[indicatorKey], stats[indicatorKey], normMode?.value ?? "minmax", indicatorKey);
    hypoRaw += weights[indicatorKey] * oriented;
  });

  const rawEntries = Object.entries(yearScores.raw)
    .filter(([, v]) => Number.isFinite(v))
    .map(([state, value]) => [state, state === selectedState ? hypoRaw : value]);

  rawEntries.sort((a, b) => b[1] - a[1]);
  const projectedRank = rawEntries.findIndex(([state]) => state === selectedState) + 1;
  const projected100 = clamp(100 * (hypoRaw - yearScores.mn) / yearScores.denom, 0, 100);
  const currentRank = computeRankAndPercentile(selectedState, yearScores).rank;
  const rankDelta = currentRank && projectedRank ? currentRank - projectedRank : null;
  const indicatorDelta = Number.isFinite(current) ? target - current : null;

  if (simProjectedComposite) simProjectedComposite.textContent = Number.isFinite(projected100) ? fmt(projected100, 1) : "—";
  if (simProjectedRank) simProjectedRank.textContent = projectedRank ? `#${projectedRank}` : "—";
  if (simulatorNote) {
    simulatorNote.textContent = [
      `Hypothesis: raise ${indicatorLabel(key)} from ${Number.isFinite(current) ? fmt(current, 1) : "—"} to ${fmt(target, 0)} on the dashboard's 0-100 scale.`,
      rankDelta == null
        ? "Projected rank change is unavailable."
        : rankDelta > 0
          ? `Projected improvement: up ${rankDelta} rank positions.`
          : rankDelta < 0
            ? `Projected decline: down ${Math.abs(rankDelta)} rank positions.`
            : "Projected rank remains unchanged.",
      indicatorDelta == null || Math.abs(indicatorDelta) < 0.5
        ? "Set a different target score to test a stronger scenario."
        : "This is a simulation only and does not overwrite the live dataset.",
    ].join(" ");
  }
}

function computeConvergenceMetrics() {
  if (years.length < 2) return null;

  const yearlyDispersion = years.map((year) => {
    const values = states
      .map((state) => computeYearScores(year).score100[state])
      .filter((v) => Number.isFinite(v));
    return {
      year: Number(year),
      sigma: std(values),
    };
  });

  const firstYear = years[0];
  const lastYear = years[years.length - 1];
  const period = Math.max(1, Number(lastYear) - Number(firstYear));

  const betaPoints = states
    .map((state) => {
      const start = computeYearScores(firstYear).score100[state];
      const end = computeYearScores(lastYear).score100[state];
      if (!Number.isFinite(start) || !Number.isFinite(end)) return null;
      return {
        state,
        x: start,
        y: (end - start) / period,
      };
    })
    .filter(Boolean);

  if (betaPoints.length < 2) {
    return {
      yearlyDispersion,
      betaPoints,
      regression: { slope: 0, intercept: 0 },
      sigmaDelta: null,
    };
  }

  const regression = linearRegression(
    betaPoints.map((d) => d.x),
    betaPoints.map((d) => d.y)
  );

  const sigmaDelta = yearlyDispersion[yearlyDispersion.length - 1].sigma - yearlyDispersion[0].sigma;

  return {
    yearlyDispersion,
    betaPoints,
    regression,
    sigmaDelta,
    firstYear,
    lastYear,
  };
}

function renderConvergenceAnalysis() {
  if (!convergenceCanvas) return;
  const metrics = computeConvergenceMetrics();
  if (!metrics) return;

  const th = chartTheme();
  const ctx = convergenceCanvas.getContext("2d");
  if (convergenceChart) {
    convergenceChart.destroy();
    convergenceChart = null;
  }

  const xs = metrics.betaPoints.map((d) => d.x);
  const minX = d3.min(xs) ?? 0;
  const maxX = d3.max(xs) ?? 100;
  const lineX = [minX, maxX];
  const lineY = lineX.map((x) => metrics.regression.slope * x + metrics.regression.intercept);
  const sigmaStart = metrics.yearlyDispersion[0]?.sigma ?? null;
  const sigmaEnd = metrics.yearlyDispersion[metrics.yearlyDispersion.length - 1]?.sigma ?? null;
  const sigmaImproved = metrics.sigmaDelta != null ? metrics.sigmaDelta < 0 : null;
  const betaConverging = metrics.regression.slope < 0;

  convergenceChart = new Chart(ctx, {
    type: "scatter",
    data: {
      datasets: [
        {
          label: `States (${metrics.firstYear}→${metrics.lastYear})`,
          data: metrics.betaPoints,
          parsing: false,
          backgroundColor: withAlpha(th.accent, 0.78),
          borderColor: th.accent,
          borderWidth: 1.2,
          pointRadius: 5,
          pointHoverRadius: 7,
        },
        {
          label: "OLS fit",
          type: "line",
          data: lineX.map((x, i) => ({ x, y: lineY[i] })),
          parsing: false,
          borderColor: th.violet,
          borderWidth: 2,
          pointRadius: 0,
          tension: 0,
          borderDash: [6, 4],
        },
      ],
    },
    options: {
      ...sharedChartOptions({
        parsing: false,
        scales: {
          x: {
            ...sharedChartOptions().scales.x,
            suggestedMin: 0,
            suggestedMax: 100,
            grace: "8%",
            title: { display: true, text: `Initial composite (${metrics.firstYear})`, color: chartTheme().tickColor },
          },
          y: {
            ...sharedChartOptions().scales.y,
            grace: "10%",
            title: { display: true, text: "Annualized composite change", color: chartTheme().tickColor },
          },
        },
        plugins: {
          ...sharedChartOptions().plugins,
          tooltip: {
            ...sharedChartOptions().plugins.tooltip,
            callbacks: {
              label: (ctx0) => {
                if (ctx0.dataset.type === "line" || ctx0.dataset.label === "OLS fit") {
                  return `OLS fit: ${fmt(ctx0.raw.y, 2)}`;
                }
                return `${ctx0.raw.state}: initial ${fmt(ctx0.raw.x, 1)}, annualized change ${fmt(ctx0.raw.y, 2)}`;
              },
            },
          },
        },
      }),
    },
  });

  if (sigmaChip) sigmaChip.textContent = metrics.sigmaDelta == null ? "Sigma: —" : `Sigma: ${sigmaImproved ? "falling" : "rising"}`;
  if (betaChip) betaChip.textContent = `Beta slope: ${fmt(metrics.regression.slope, 3)}`;
  if (sigmaValue) sigmaValue.textContent = metrics.sigmaDelta == null ? "—" : fmt(sigmaEnd, 2);
  if (sigmaText) {
    sigmaText.textContent = metrics.sigmaDelta == null
      ? "Not enough years to evaluate dispersion."
      : `Std. deviation moved from ${fmt(sigmaStart, 2)} in ${metrics.firstYear} to ${fmt(sigmaEnd, 2)} in ${metrics.lastYear}. ${sigmaImproved ? "Lower dispersion suggests sigma-convergence." : "Higher dispersion suggests divergence."}`;
  }
  if (betaValue) betaValue.textContent = fmt(metrics.regression.slope, 3);
  if (betaText) {
    betaText.textContent = `${betaConverging ? "Negative" : "Positive"} beta slope from OLS regression of annualized score change on initial composite. ${betaConverging ? "This supports catch-up by initially weaker states." : "This suggests leaders are still pulling away."}`;
  }
  if (convergenceNote) {
    convergenceNote.textContent = `Sigma uses the standard deviation of composite scores across years. Beta uses OLS regression for ${metrics.firstYear} to ${metrics.lastYear} under the current normalization and weighting settings.`;
  }
}

function closeCompareModal() {
  compareModal?.classList.add("hidden");
}

closeCompare?.addEventListener("click", (e) => {
  e.preventDefault();
  e.stopPropagation();
  closeCompareModal();
});
compareModal?.addEventListener("click", (e) => {
  if (e.target === compareModal) closeCompareModal();
});
document.querySelector("#compareModal .modalContent")?.addEventListener("click", (e) => e.stopPropagation());
document.addEventListener("keydown", (e) => {
  if (e.key === "Escape" && compareModal && !compareModal.classList.contains("hidden")) closeCompareModal();
});

function openCompare() {
  if (!states.length || !cmpStateA || !cmpStateB || !compareModal) {
    toast("Data not loaded yet.");
    return;
  }

  const opts = states.map((s) => `<option value="${s}">${s}</option>`).join("");
  cmpStateA.innerHTML = opts;
  cmpStateB.innerHTML = opts;

  const a = stateSelect?.value || states[0];
  const b = getDifferentState(a);
  cmpStateA.value = a;
  cmpStateB.value = b;

  compareModal.classList.remove("hidden");
  requestAnimationFrame(() => requestAnimationFrame(() => renderCompare(true)));
}

function renderCompare(forceResize = false) {
  if (!cmpStateA || !cmpStateB || !yearSlider) return;
  let a = cmpStateA.value;
  let b = cmpStateB.value;
  const year = yearSlider.value;
  const radarCanvas = byId("radarChart");
  const trendCanvas = byId("compareTrendChart");
  if (!radarCanvas || !trendCanvas) return;

  if (a === b) {
    b = getDifferentState(a);
    cmpStateB.value = b;
  }

  if (radarChart) {
    radarChart.destroy();
    radarChart = null;
  }
  const rctx = radarCanvas.getContext("2d");
  const ca = safeGet(a, year)?.raw;
  const cb = safeGet(b, year)?.raw;

  const th = chartTheme();

  if (ca && cb) {
    const profileA = indicatorProfile(a, year);
    const profileB = indicatorProfile(b, year);
    radarChart = new Chart(rctx, {
      type: "radar",
      data: {
        labels: INDICATORS.map((k) => indicatorLabel(k)),
        datasets: [
          {
            label: `${a} (${year})`,
            data: INDICATORS.map((k) => profileA[k]),
            borderColor: th.accent,
            backgroundColor: withAlpha(th.accent, 0.16),
            pointBackgroundColor: th.accent,
            borderWidth: 2,
          },
          {
            label: `${b} (${year})`,
            data: INDICATORS.map((k) => profileB[k]),
            borderColor: th.violet,
            backgroundColor: withAlpha(th.violet, 0.16),
            pointBackgroundColor: th.violet,
            borderWidth: 2,
          },
        ],
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        animation: { duration: 550 },
        plugins: {
          legend: {
            labels: {
              color: th.legendColor,
              font: { family: "'Inter',sans-serif", size: 11, weight: "600" },
              boxWidth: 12,
              boxHeight: 12,
            },
          },
          tooltip: {
            backgroundColor: th.tooltipBg,
            borderColor: th.tooltipBorder,
            borderWidth: 1,
            titleColor: th.tooltipText,
            bodyColor: th.tooltipText,
            cornerRadius: 10,
          },
        },
        scales: {
          r: {
            min: 0,
            max: 100,
            grid: { color: th.gridColor },
            angleLines: { color: th.gridColor },
            pointLabels: { color: th.tickColor, font: { family: "'Inter',sans-serif", size: 11 } },
            ticks: { color: th.tickColor, backdropColor: "transparent", font: { size: 9 } },
          },
        },
      },
    });
  }

  if (compareTrendChart) {
    compareTrendChart.destroy();
    compareTrendChart = null;
  }
  const tctx = trendCanvas.getContext("2d");
  const aData = years.map((yy) => compositeForStateYear(a, yy)?.scoreRaw ?? null);
  const bData = years.map((yy) => compositeForStateYear(b, yy)?.scoreRaw ?? null);

  compareTrendChart = new Chart(tctx, {
    type: "line",
    data: {
      labels: years.map(String),
      datasets: [
        { label: `${a} (raw)`, data: aData, tension: 0.3, borderColor: th.accent, backgroundColor: withAlpha(th.accent, 0.09), fill: true, pointRadius: 4, borderWidth: 2 },
        { label: `${b} (raw)`, data: bData, tension: 0.3, borderColor: th.violet, backgroundColor: withAlpha(th.violet, 0.09), fill: true, pointRadius: 4, borderWidth: 2 },
      ],
    },
    options: sharedChartOptions(),
  });

  if (forceResize) {
    setTimeout(() => {
      radarChart?.resize();
      compareTrendChart?.resize();
    }, 80);
  }
}

function downloadComputedCSV() {
  const lines = ["state,year,composite,cluster,ci_lo,ci_hi,outlier"];
  years.forEach((y) => {
    const { score100, cuts, outliers, ci100 } = computeYearScores(y);
    states.forEach((s) => {
      const v = score100[s];
      if (!Number.isFinite(v)) return;
      const cl = clusterLabel(v, cuts);
      const ci = ci100[s];
      lines.push([
        escapeCsv(s),
        y,
        v.toFixed(4),
        cl,
        ci ? ci.lo.toFixed(4) : "",
        ci ? ci.hi.toFixed(4) : "",
        outliers[s] ? "1" : "0",
      ].join(","));
    });
  });

  const blob = new Blob([lines.join("\n")], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = Object.assign(document.createElement("a"), { href: url, download: "csdi_computed.csv" });
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(url);
  toast("Downloaded computed CSV");
}

async function exportPDF() {
  const { jsPDF } = window.jspdf;
  const pdf = new jsPDF("p", "mm", "a4");
  const pageW = pdf.internal.pageSize.getWidth();
  const pageH = pdf.internal.pageSize.getHeight();

  const sections = [
    "reportHeader", "reportControls", "reportKPIs",
    "reportInsights", "reportMainChart", "reportScatter",
    "reportHeatmap1", "reportHeatmap2", "reportCorrelation", "reportConvergence", "reportRanking",
  ].map((id) => document.getElementById(id)).filter(Boolean);

  let isFirstPage = true;

  for (const el of sections) {
    let canvas;
    try {
      canvas = await html2canvas(el, { scale: 2, useCORS: true, logging: false });
    } catch (e) {
      console.warn("html2canvas failed for", el.id, e);
      continue;
    }

    const imgW = pageW;
    const imgH = canvas.height * imgW / canvas.width;

    if (!isFirstPage) pdf.addPage();
    isFirstPage = false;

    let yOffset = 0;
    let remaining = imgH;

    while (remaining > 0) {
      const srcY = yOffset / imgH * canvas.height;
      const sliceH = Math.min(remaining, pageH);
      const canvasSliceH = sliceH * canvas.height / imgH;

      const slice = document.createElement("canvas");
      slice.width = canvas.width;
      slice.height = canvasSliceH;
      const sctx = slice.getContext("2d");
      sctx.drawImage(canvas, 0, -srcY, canvas.width, canvas.height);
      const sliceData = slice.toDataURL("image/png");

      pdf.addImage(sliceData, "PNG", 0, 0, pageW, sliceH);

      remaining -= pageH;
      yOffset += pageH;
      if (remaining > 0) pdf.addPage();
    }
  }

  pdf.save("CSDI_Report.pdf");
  toast("PDF exported");
}

function setWeightsPanelVisibility() {
  if (!weightsPanel || !weightMode) return;
  const isCustom = weightMode.value === "custom";
  weightsPanel.classList.toggle("weights-open", isCustom);
  weightsPanel.setAttribute("aria-hidden", String(!isCustom));
}

function updateWeightUI() {
  setWeightsPanelVisibility();
  setWeightLabels();
}

function computeRankAndPercentile(state, yearScores) {
  const entries = Object.entries(yearScores.score100)
    .filter(([, v]) => Number.isFinite(v))
    .sort((a, b) => b[1] - a[1]);
  const idx = entries.findIndex(([s]) => s === state);
  const rank = idx >= 0 ? idx + 1 : null;
  const pctl = idx >= 0 && entries.length > 1
    ? Math.round(100 * (1 - idx / (entries.length - 1)))
    : null;
  return { rank, pctl, total: entries.length };
}

function updateKPIs(selectedState, year, yearScores) {
  const v = yearScores.score100[selectedState];
  if (kpiComposite) kpiComposite.textContent = Number.isFinite(v) ? v.toFixed(2) : "—";

  const ci = yearScores.ci100[selectedState];
  if (kpiCI) kpiCI.textContent = ci ? `CI: ${fmt(ci.lo, 1)}–${fmt(ci.hi, 1)}` : "CI: —";

  const cl = Number.isFinite(v) ? clusterLabel(v, yearScores.cuts) : "—";
  if (kpiCluster) kpiCluster.textContent = cl;
  if (kpiOutliers) kpiOutliers.textContent = `Outlier: ${yearScores.outliers[selectedState] ? "Yes ⚠" : "No"}`;

  const slope = stateSlopeRaw(selectedState);
  if (kpiSlope) kpiSlope.textContent = Number.isFinite(slope) ? slope.toFixed(4) : "—";

  const pred = forecastStateYear(selectedState, 2026);
  const stats = computeNormStats(year);
  const mode = normMode?.value ?? "minmax";
  const w = currentWeights(year);
  let predRaw = 0;
  INDICATORS.forEach((k) => {
    predRaw += w[k] * normalizeValue(pred[k], stats[k], mode, k);
  });

  const rawVals = Object.values(yearScores.raw).filter(Number.isFinite);
  const rmn = d3.min(rawVals) ?? 0;
  const rmx = d3.max(rawVals) ?? 1;
  const pred100 = 100 * (predRaw - rmn) / ((rmx - rmn) || 1);
  if (kpiForecast) kpiForecast.textContent = `Forecast 2026: ${pred100.toFixed(1)}`;

  const { rank, pctl, total } = computeRankAndPercentile(selectedState, yearScores);
  if (kpiRankChip) kpiRankChip.textContent = rank ? `Rank: #${rank}/${total}` : "Rank: —";
  if (kpiPercentileChip) kpiPercentileChip.textContent = pctl != null ? `Pctl: ${pctl}` : "Pctl: —";
  if (kpiModelChip) kpiModelChip.textContent = "Model: OLS";

  const prevYear = String(Number(year) - 1);
  const prevScores = years.includes(prevYear) ? computeYearScores(prevYear) : null;

  if (!prevScores) {
    if (kpiDeltaScore) kpiDeltaScore.textContent = "Δ YoY: —";
    if (kpiDeltaRank) kpiDeltaRank.textContent = "Δ Rank: —";
  } else {
    const v0 = prevScores.score100[selectedState];
    const delta = Number.isFinite(v) && Number.isFinite(v0) ? (v - v0) : null;
    if (kpiDeltaScore) {
      kpiDeltaScore.textContent = delta == null
        ? "Δ YoY: —"
        : `Δ YoY: ${delta >= 0 ? "+" : ""}${delta.toFixed(2)}`;
    }
    const { rank: r0 } = computeRankAndPercentile(selectedState, prevScores);
    const dRank = rank && r0 ? (r0 - rank) : null;
    if (kpiDeltaRank) {
      kpiDeltaRank.textContent =
        dRank == null ? "Δ Rank: —"
        : dRank > 0 ? `Δ Rank: ↑ ${dRank}`
        : dRank < 0 ? `Δ Rank: ↓ ${Math.abs(dRank)}`
        : "Δ Rank: —";
    }
  }

  if (kpiMAE) {
    if (_lastComputedMAE == null) _lastComputedMAE = evaluateForecastMAE();
    kpiMAE.textContent = `MAE: ${_lastComputedMAE != null ? _lastComputedMAE.toFixed(4) : "—"}`;
  }
}

function updateRanking(year, yearScores) {
  if (!rankingTbody && !rankingTable) return;
  const { score100, cuts, outliers, ci100 } = yearScores;
  const q = (rankSearch?.value || "").trim().toLowerCase();

  const rows = states
    .map((s) => ({ state: s, score: score100[s] }))
    .filter((r) => Number.isFinite(r.score))
    .filter((r) => !q || r.state.toLowerCase().includes(q))
    .sort((a, b) => b.score - a.score);

  const tableRows = rows.map((r, i) => {
    const cl = clusterLabel(r.score, cuts);
    const ci = ci100[r.state];
    const out = outliers[r.state] ? "⚠ Yes" : "";
    return `<tr data-state="${escapeCsv(r.state)}">
      <td>${i + 1}</td>
      <td>${r.state}</td>
      <td>${r.score.toFixed(2)}</td>
      <td>${ci ? `${fmt(ci.lo, 1)}–${fmt(ci.hi, 1)}` : "—"}</td>
      <td>${cl}</td>
      <td>${out}</td>
    </tr>`;
  }).join("");

  if (rankingTbody) {
    rankingTbody.innerHTML = tableRows;
    return;
  }

  if (rankingTable) {
    rankingTable.innerHTML = `
      <table aria-label="State development ranking">
        <thead>
          <tr>
            <th scope="col">Rank</th>
            <th scope="col">State</th>
            <th scope="col">Composite</th>
            <th scope="col">95% CI</th>
            <th scope="col">Cluster</th>
            <th scope="col">Outlier</th>
          </tr>
        </thead>
        <tbody>${tableRows}</tbody>
      </table>
    `;
  }
}

rankingTable?.addEventListener("click", (e) => {
  const tr = e.target.closest("tr");
  const raw = tr?.getAttribute("data-state");
  if (!raw) return;
  const state = raw.replace(/^"|"$/g, "");
  if (states.includes(state) && stateSelect) {
    stateSelect.value = state;
    renderAll();
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
});

function updateInsights(selectedState, year, yearScores) {
  const insights = buildInsights(selectedState, year, yearScores);
  if (!insightsList) return;
  const isList = insightsList.tagName === "UL" || insightsList.tagName === "OL";
  insightsList.innerHTML = isList
    ? insights.map((t) => `<li>${t}</li>`).join("")
    : insights.map((t) => `<div>${t}</div>`).join("");
}

function renderAll() {
  if (!hasDataLoaded()) {
    setStatus("Load the default CSV or drag and drop your own file to begin.");
    return;
  }

  const selectedState = stateSelect?.value || states[0];
  const year = yearSlider?.value || years[0];

  if (yearLabel) yearLabel.textContent = year;
  if (yearSlider) yearSlider.setAttribute("aria-valuetext", year);

  updateTopChips(selectedState, year);
  const yearScores = computeYearScores(year);

  updateKPIs(selectedState, year, yearScores);
  updateInsights(selectedState, year, yearScores);
  renderMainChart(selectedState, year, yearScores);
  renderScatter(year, yearScores);

  if (!heatmapBuilt) buildHeatmap1();
  sortHeatmapRows(year, yearScores);
  updateHeatmap1Highlight();
  buildSectorHeatmap(year);
  buildCorrelationHeatmap(year);
  renderConvergenceAnalysis();
  updateRanking(year, yearScores);
  updateCitationOutput(selectedState, year);
  updateSimulator(selectedState, year, yearScores);

  if (_lastComputedMAE == null) _lastComputedMAE = evaluateForecastMAE();

  setStatus(
    `${states.length} states × ${years.length} years × ${INDICATORS.length} indicators  ·  Norm: ${normMode?.value ?? "minmax"}  ·  Weights: ${weightMode?.value ?? "equal"}  ·  Forecast MAE ≈ ${_lastComputedMAE != null ? _lastComputedMAE.toFixed(4) : "—"} (raw index units)`
  );

  writeURLState();
}

const renderAllDebounced = debounce(renderAll, 80);

let _themeTransitioning = false;

async function smoothThemeToggle() {
  if (_themeTransitioning) return;
  _themeTransitioning = true;

  const cur = document.documentElement.getAttribute("data-theme") || "dark";
  const next = cur === "dark" ? "light" : "dark";

  if (document.startViewTransition) {
    const transition = document.startViewTransition(() => {
      document.documentElement.setAttribute("data-theme", next);
      if (states.length) renderAll();
    });
    await transition.finished.catch(() => {});
    toast(`${next === "light" ? "☀️" : "🌙"} ${next.charAt(0).toUpperCase() + next.slice(1)} theme`);
    _themeTransitioning = false;
    return;
  }

  const DURATION = 400;

  let snapImg = null;
  try {
    const canvas = await html2canvas(document.body, {
      scale: Math.min(window.devicePixelRatio, 1.5),
      useCORS: true,
      logging: false,
      backgroundColor: null,
      ignoreElements: (el) => el.id === "toastHost",
    });
    snapImg = canvas.toDataURL("image/webp", 0.90);
  } catch (e) {
    document.documentElement.setAttribute("data-theme", next);
    if (states.length) setTimeout(() => renderAll(), 50);
    toast(`${next === "light" ? "☀️" : "🌙"} ${next.charAt(0).toUpperCase() + next.slice(1)} theme`);
    _themeTransitioning = false;
    return;
  }

  const overlay = document.createElement("div");
  Object.assign(overlay.style, {
    position: "fixed",
    inset: "0",
    zIndex: "999999",
    backgroundImage: `url(${snapImg})`,
    backgroundSize: "cover",
    backgroundPosition: "top left",
    pointerEvents: "none",
    opacity: "1",
    transition: `opacity ${DURATION}ms cubic-bezier(0.4, 0, 0.2, 1)`,
  });
  document.body.appendChild(overlay);

  document.documentElement.setAttribute("data-theme", next);
  if (states.length) renderAll();

  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
  overlay.style.opacity = "0";

  overlay.addEventListener("transitionend", () => {
    overlay.remove();
    _themeTransitioning = false;
  }, { once: true });

  setTimeout(() => {
    overlay.remove();
    _themeTransitioning = false;
  }, DURATION + 100);

  toast(`${next === "light" ? "☀️" : "🌙"} ${next.charAt(0).toUpperCase() + next.slice(1)} theme`);
}

function wireEvents() {
  if (_eventsWired) return;
  _eventsWired = true;

  stateSelect?.addEventListener("change", renderAllDebounced);

  yearSlider?.addEventListener("input", () => {
    if (yearLabel) yearLabel.textContent = yearSlider.value;
    yearSlider.setAttribute("aria-valuetext", yearSlider.value);
    renderAllDebounced();
  });

  chartType?.addEventListener("change", renderAllDebounced);

  normMode?.addEventListener("change", () => {
    invalidateCaches();
    renderAllDebounced();
  });

  weightMode?.addEventListener("change", () => {
    updateWeightUI();
    invalidateCaches();
    renderAllDebounced();
  });

  INDICATORS.forEach((k) => {
    wEls[k]?.addEventListener("input", () => {
      setWeightLabels();
      if ((weightMode?.value ?? "equal") === "custom") {
        invalidateCaches();
        renderAllDebounced();
      }
    });
  });

  heatmapSort?.addEventListener("change", renderAllDebounced);

  compareBtn?.addEventListener("click", openCompare);
  cmpStateA?.addEventListener("change", () => renderCompare(false));
  cmpStateB?.addEventListener("change", () => renderCompare(false));

  downloadCsvBtn?.addEventListener("click", downloadComputedCSV);
  pdfBtn?.addEventListener("click", exportPDF);
  loadCsvBtn?.addEventListener("click", () => csvFileInput?.click());
  citationBtn?.addEventListener("click", () => focusSection("reportCitation"));

  rankSearch?.addEventListener("input", renderAllDebounced);
  simIndicator?.addEventListener("change", renderAllDebounced);
  simTarget?.addEventListener("input", renderAllDebounced);

  copyInsightsBtn?.addEventListener("click", async () => {
    const text = insightsList
      ? [...insightsList.querySelectorAll("li, div")].map((item) => item.textContent.trim()).join("\n")
      : "";
    try {
      await navigator.clipboard.writeText(text);
      toast("Insights copied to clipboard");
    } catch {
      toast("Copy failed — check browser permissions");
    }
  });

  copyCitationBtn?.addEventListener("click", async () => {
    try {
      await navigator.clipboard.writeText(citationOutput?.value || "");
      toast("Citation copied to clipboard");
    } catch {
      toast("Copy failed — check browser permissions");
    }
  });

  csvFileInput?.addEventListener("change", async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      await loadCsvFromFile(file);
    } catch (err) {
      setStatus(err.message || String(err), true);
      toast("CSV load failed");
    } finally {
      csvFileInput.value = "";
    }
  });

  ["dragenter", "dragover"].forEach((eventName) => {
    uploadStrip?.addEventListener(eventName, (e) => {
      e.preventDefault();
      uploadStrip.classList.add("dragover");
    });
  });
  ["dragleave", "dragend", "drop"].forEach((eventName) => {
    uploadStrip?.addEventListener(eventName, (e) => {
      e.preventDefault();
      if (eventName === "drop") {
        const file = e.dataTransfer?.files?.[0];
        if (file) {
          loadCsvFromFile(file).catch((err) => {
            setStatus(err.message || String(err), true);
            toast("CSV load failed");
          });
        }
      }
      uploadStrip.classList.remove("dragover");
    });
  });
  uploadStrip?.addEventListener("click", () => csvFileInput?.click());
  uploadStrip?.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") {
      e.preventDefault();
      csvFileInput?.click();
    }
  });

  themeBtn?.addEventListener("click", () => smoothThemeToggle());
  sensitivityBtn?.addEventListener("click", runSensitivity);
}

async function init() {
  if (!stateSelect || !yearSlider || !normMode || !weightMode) {
    setStatus("Missing required dashboard controls in the page markup.", true);
    return;
  }

  registerCanvasBgPlugin();
  renderWeightControls();
  if (simIndicator) {
    simIndicator.innerHTML = INDICATORS.map((k) => `<option value="${k}">${indicatorLabel(k)}</option>`).join("");
  }
  wireEvents();
  try {
    setStatus(`Loading ${CSV_PATH} …`);

    const defaultRows = await d3.csv(CSV_PATH);
    if (!defaultRows || defaultRows.length === 0) {
      setStatus(`CSV loaded but contains 0 rows. Check ${CSV_PATH}`, true);
      return;
    }

    const normalizedRows = defaultRows.map(normalizeCsvRow);
    applyDataset(normalizedRows, CSV_PATH);

    const u = readURLState();
    if (u.chart && chartType && ["bar", "pie", "line"].includes(u.chart)) chartType.value = u.chart;
    if (u.norm && ["minmax", "zscore"].includes(u.norm)) normMode.value = u.norm;
    if (u.weights && ["equal", "custom", "pca"].includes(u.weights)) weightMode.value = u.weights;
    updateWeightUI();
    if (u.state && states.includes(u.state)) stateSelect.value = u.state;
    if (u.year && years.includes(String(u.year))) {
      yearSlider.value = String(u.year);
      if (yearLabel) yearLabel.textContent = String(u.year);
    }

    renderAll();
  } catch (e) {
    console.error(e);
    updateWeightUI();
    setStatus(`Default CSV unavailable. Use Load CSV or drag and drop a file to start. Error: ${e.message || e}`, true);
  }
}

init();