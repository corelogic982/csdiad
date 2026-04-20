let panelData = [];
let indicatorMeta = [];
let yearSummary = [];
let stateTimeseries = [];
let config = {};

let barChart = null;
let lineChart = null;

let currentSortKey = "rank_in_year";
let currentSortAsc = true;

async function loadDashboardData() {
  const [panel, meta, summary, series, cfg] = await Promise.all([
    d3.csv("data/dashboard_panel_2020_2023.csv", d3.autoType),
    d3.json("data/dashboard_indicator_meta.json"),
    d3.json("data/dashboard_year_summary.json"),
    d3.json("data/dashboard_state_timeseries.json"),
    d3.json("data/dashboard_config.json")
  ]);

  panelData = panel;
  indicatorMeta = meta;
  yearSummary = summary;
  stateTimeseries = series;
  config = cfg;

  initializeControls();
  renderAll();
  attachEvents();
}

function initializeControls() {
  const yearSelect = document.getElementById("yearSelect");
  const metricSelect = document.getElementById("metricSelect");
  const stateSelect = document.getElementById("stateSelect");

  const years = [...new Set(panelData.map(d => d.year_label))];
  years.forEach(year => {
    const option = document.createElement("option");
    option.value = year;
    option.textContent = year;
    if (year === config.defaultYear) option.selected = true;
    yearSelect.appendChild(option);
  });

  indicatorMeta.forEach(metric => {
    const option = document.createElement("option");
    option.value = metric.key;
    option.textContent = metric.label;
    if (metric.key === config.defaultMetric) option.selected = true;
    metricSelect.appendChild(option);
  });

  const states = [...new Set(panelData.map(d => d.state))].sort((a, b) => a.localeCompare(b));
  states.forEach(state => {
    const option = document.createElement("option");
    option.value = state;
    option.textContent = state;
    stateSelect.appendChild(option);
  });

  if (states.length) stateSelect.value = states[0];
}

function attachEvents() {
  document.getElementById("yearSelect").addEventListener("change", renderAll);
  document.getElementById("metricSelect").addEventListener("change", renderAll);
  document.getElementById("stateSelect").addEventListener("change", renderAll);
  document.getElementById("searchInput").addEventListener("input", renderTable);

  document.querySelectorAll("#rankingTable th").forEach(th => {
    th.addEventListener("click", () => {
      const key = th.dataset.key;
      if (currentSortKey === key) {
        currentSortAsc = !currentSortAsc;
      } else {
        currentSortKey = key;
        currentSortAsc = true;
      }
      renderTable();
    });
  });
}

function getSelectedYear() {
  return document.getElementById("yearSelect").value;
}

function getSelectedMetric() {
  return document.getElementById("metricSelect").value;
}

function getSelectedState() {
  return document.getElementById("stateSelect").value;
}

function getMetricMeta(key) {
  return indicatorMeta.find(m => m.key === key) || null;
}

function formatValue(key, value) {
  if (value === null || value === undefined || Number.isNaN(value)) return "N/A";

  const meta = getMetricMeta(key);

  if (key === "rank_in_year") return String(value);
  if (key.includes("_pct")) return `${Number(value).toFixed(1)}%`;
  if (key === "composite_score" || key === "composite_score_yoy") return Number(value).toFixed(2);
  if (key === "gsdp_current_crore_rs" || key === "gsdp_yoy_crore_rs") {
    return Number(value).toLocaleString("en-IN", { maximumFractionDigits: 0 });
  }

  if (meta?.unit === "percent") return `${Number(value).toFixed(1)}%`;
  return Number(value).toFixed(2);
}

function renderAll() {
  renderKPIs();
  renderBarChart();
  renderLineChart();
  renderTable();
  renderInsights();
}

function renderKPIs() {
  const year = getSelectedYear();
  const metric = getSelectedMetric();
  const selectedState = getSelectedState();

  const rows = panelData
    .filter(d => d.year_label === year)
    .filter(d => d[metric] !== null && d[metric] !== undefined && !Number.isNaN(d[metric]));

  if (!rows.length) return;

  const topRow = [...rows].sort((a, b) => (b[metric] ?? -Infinity) - (a[metric] ?? -Infinity))[0];
  const avgComposite = d3.mean(rows, d => d.composite_score);

  const selectedRow = rows.find(d => d.state === selectedState);

  document.getElementById("topStateValue").textContent = topRow?.state || "-";
  document.getElementById("topStateSub").textContent =
    `${getMetricMeta(metric)?.label || metric}: ${formatValue(metric, topRow?.[metric])}`;

  document.getElementById("avgScoreValue").textContent =
    avgComposite !== undefined ? avgComposite.toFixed(2) : "-";
  document.getElementById("avgScoreSub").textContent = `Across ${rows.length} states`;

  document.getElementById("selectedRankValue").textContent =
    selectedRow?.rank_in_year ? `#${selectedRow.rank_in_year}` : "-";
  document.getElementById("selectedRankSub").textContent =
    selectedRow?.cluster ? `Cluster: ${selectedRow.cluster}` : "-";

  document.getElementById("metricValue").textContent =
    selectedRow ? formatValue(metric, selectedRow[metric]) : "-";
  document.getElementById("metricValueSub").textContent =
    `${selectedState} • ${getMetricMeta(metric)?.label || metric}`;
}

function renderBarChart() {
  const year = getSelectedYear();
  const metric = getSelectedMetric();

  const rows = panelData
    .filter(d => d.year_label === year)
    .filter(d => d[metric] !== null && d[metric] !== undefined && !Number.isNaN(d[metric]))
    .sort((a, b) => b[metric] - a[metric])
    .slice(0, 10);

  const labels = rows.map(d => d.state);
  const values = rows.map(d => d[metric]);

  if (barChart) barChart.destroy();

  const ctx = document.getElementById("barChart").getContext("2d");
  barChart = new Chart(ctx, {
    type: "bar",
    data: {
      labels,
      datasets: [{
        label: getMetricMeta(metric)?.label || metric,
        data: values,
        borderWidth: 1
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { labels: { color: "#e2e8f0" } }
      },
      scales: {
        x: { ticks: { color: "#cbd5e1" }, grid: { color: "#334155" } },
        y: { ticks: { color: "#cbd5e1" }, grid: { color: "#334155" } }
      }
    }
  });
}

function renderLineChart() {
  const selectedState = getSelectedState();
  const stateRow = stateTimeseries.find(d => d.state === selectedState);

  if (!stateRow) return;

  if (lineChart) lineChart.destroy();

  const ctx = document.getElementById("lineChart").getContext("2d");
  lineChart = new Chart(ctx, {
    type: "line",
    data: {
      labels: stateRow.years,
      datasets: [{
        label: "Composite Score",
        data: stateRow.composite_score,
        tension: 0.3,
        fill: false
      }]
    },
    options: {
      responsive: true,
      plugins: {
        legend: { labels: { color: "#e2e8f0" } }
      },
      scales: {
        x: { ticks: { color: "#cbd5e1" }, grid: { color: "#334155" } },
        y: { ticks: { color: "#cbd5e1" }, grid: { color: "#334155" } }
      }
    }
  });
}

function renderTable() {
  const year = getSelectedYear();
  const searchText = document.getElementById("searchInput").value.toLowerCase().trim();
  const tbody = document.querySelector("#rankingTable tbody");

  let rows = panelData.filter(d => d.year_label === year);

  if (searchText) {
    rows = rows.filter(d => d.state.toLowerCase().includes(searchText));
  }

  rows.sort((a, b) => {
    const aVal = a[currentSortKey];
    const bVal = b[currentSortKey];

    if (typeof aVal === "string" && typeof bVal === "string") {
      return currentSortAsc
        ? aVal.localeCompare(bVal)
        : bVal.localeCompare(aVal);
    }

    return currentSortAsc
      ? (aVal ?? -Infinity) - (bVal ?? -Infinity)
      : (bVal ?? -Infinity) - (aVal ?? -Infinity);
  });

  tbody.innerHTML = rows.map(row => `
    <tr>
      <td>${row.rank_in_year ?? "N/A"}</td>
      <td>${row.state ?? "N/A"}</td>
      <td>${formatValue("composite_score", row.composite_score)}</td>
      <td>${formatValue("gsdp_current_crore_rs", row.gsdp_current_crore_rs)}</td>
      <td>${clusterBadge(row.cluster)}</td>
      <td>${formatValue("composite_score_yoy", row.composite_score_yoy)}</td>
    </tr>
  `).join("");
}

function clusterBadge(cluster) {
  if (!cluster) return `<span class="badge na">NA</span>`;

  const value = String(cluster).toLowerCase();

  if (value === "high") return `<span class="badge high">High</span>`;
  if (value === "medium") return `<span class="badge medium">Medium</span>`;
  if (value === "low") return `<span class="badge low">Low</span>`;
  return `<span class="badge na">${cluster}</span>`;
}

function renderInsights() {
  const year = getSelectedYear();
  const metric = getSelectedMetric();
  const selectedState = getSelectedState();

  const rows = panelData
    .filter(d => d.year_label === year)
    .filter(d => d[metric] !== null && d[metric] !== undefined && !Number.isNaN(d[metric]));

  const selectedRow = rows.find(d => d.state === selectedState);
  const sortedByComposite = [...rows].sort((a, b) => b.composite_score - a.composite_score);
  const top3 = sortedByComposite.slice(0, 3).map(d => d.state).join(", ");

  let rankText = "N/A";
  let clusterText = "N/A";
  let metricText = "N/A";
  let yoyText = "N/A";

  if (selectedRow) {
    rankText = selectedRow.rank_in_year ? `#${selectedRow.rank_in_year}` : "N/A";
    clusterText = selectedRow.cluster || "N/A";
    metricText = formatValue(metric, selectedRow[metric]);
    yoyText = formatValue("composite_score_yoy", selectedRow.composite_score_yoy);
  }

  const summaryObj = yearSummary.find(d => d.year === year);
  const avgText = summaryObj?.avg_composite_score ?? "N/A";

  document.getElementById("insightsBox").innerHTML = `
    <strong>${year} snapshot:</strong> Top composite performers are ${top3}. The average composite score is ${avgText}.<br><br>
    <strong>${selectedState}:</strong> Rank ${rankText}, cluster ${clusterText}, selected metric value ${metricText}, and YoY composite change ${yoyText}.<br><br>
    <strong>Selected metric:</strong> ${getMetricMeta(metric)?.label || metric}. Use the metric dropdown to switch between economic, health, sanitation, and development indicators.
  `;
}

loadDashboardData();