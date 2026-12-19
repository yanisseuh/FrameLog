"use strict";

const palettes = {
  dark: { count: "#60b8ff", fps: "#bbf769", low: "#ae91ff", latency: "#ffa76d", axis: "#9aa0ad", grid: "#30333b" },
  light: {
    count: "#126ab2",
    fps: "#427b08",
    low: "#7245cc",
    latency: "#b7510c",
    axis: "#536072",
    grid: "#dde4ed",
  },
};

// Les petites courbes sont décoratives. Le graphique principal garde les infobulles.
function sparkline(values) {
  const min = Math.min(...values);
  const range = Math.max(...values) - min;
  const points = values
    .map((value, i) => {
      const x = values.length === 1 ? 50 : (i * 100) / (values.length - 1);
      const y = range ? 30 - (24 * (value - min)) / range : 18;
      return x.toFixed(1) + "," + y.toFixed(1);
    })
    .join(" ");
  const line =
    values.length === 1
      ? '<circle cx="50" cy="18" r="3" fill="currentColor"/>'
      : `<polygon points="0,36 ${points} 100,36" fill="currentColor" opacity=".08"/>
       <polyline points="${points}" fill="none" stroke="currentColor" stroke-width="1.8"
         stroke-linejoin="round" vector-effect="non-scaling-stroke"/>`;
  return `<svg aria-hidden="true" class="spark" viewBox="0 0 100 36" preserveAspectRatio="none">${line}</svg>`;
}

function renderMetrics(rows, colors) {
  const recent = recentTests(rows);
  const cards = [
    { key: "count", title: "Tests réalisés", icon: "Layers", unit: "" },
    { key: "fps", title: "FPS moyens", icon: "Gauge", unit: "FPS" },
    { key: "low", title: "1 % low moyen", icon: "Activity", unit: "FPS" },
    { key: "latency", title: "Latence moyenne", icon: "Timer", unit: "ms" },
  ];
  $("metrics").innerHTML = cards
    .map(({ key, title, icon: symbol, unit }) => {
      const series =
        key === "count"
          ? recent.map((_, i) => rows.length - recent.length + i + 1)
          : recent.map((row) => row[key]);
      const value = key === "count" ? rows.length : average(rows, key);
      const rounded = Number(value.toFixed(key === "latency" ? 1 : 0));
      return `<div class="panel metric" style="--color:${colors[key]}">
        <div>${icon(symbol)}${title}</div>
        <strong>${fmt(rounded)} <small>${unit}</small></strong>
        ${sparkline(series)}
      </div>`;
    })
    .join("");
}

function line(data, key, color) {
  return {
    label: labels[key],
    data: data.map((row) => row[key]),
    borderColor: color,
    borderWidth: 2.5,
    pointBorderWidth: 0,
    pointRadius: data.length === 1 ? 4 : 3.2,
    pointHoverRadius: 5,
    pointBackgroundColor: color,
    cubicInterpolationMode: "monotone",
    fill: true,
    backgroundColor({ chart }) {
      const gradient = chart.ctx.createLinearGradient(0, 0, 0, chart.height || 120);
      gradient.addColorStop(0, color + "30");
      gradient.addColorStop(1, color + "00");
      return gradient;
    },
  };
}

let trend = null;

function clearTrend() {
  trend?.destroy();
  trend = null;
}

function renderTrend() {
  const game = $("chart-game").value;
  const data = recentTests(rows, game);
  const colors = palettes[document.documentElement.dataset.theme];
  const count = data.length === 1 ? "1 test" : data.length + " derniers tests";
  $("chart-foot").textContent = count + " · " + (game || "Tous jeux confondus");
  const dates = data.map(shortDate);
  const sameDay = data.length > 1 && data[0].testedAt.slice(0, 10) === data.at(-1).testedAt.slice(0, 10);
  const series = {
    labels: sameDay ? data.map((row) => row.testedAt.slice(11)) : dates,
    datasets: [line(data, "fps", colors.fps), line(data, "low", colors.low)],
  };
  const ticks = { color: colors.axis, font: { size: 11, family: "Inter, sans-serif" } };
  const options = {
    animation: false,
    responsive: true,
    maintainAspectRatio: false,
    interaction: { intersect: false, mode: "index" },
    layout: { padding: { right: 8, top: 5 } },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: { ...ticks, maxRotation: 0, maxTicksLimit: 7, padding: 9 },
      },
      y: {
        beginAtZero: true,
        border: { display: false, dash: [4, 4] },
        grid: { color: colors.grid },
        ticks: { ...ticks, maxTicksLimit: 6, padding: 9 },
      },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#23262e",
        titleColor: "#fff",
        bodyColor: "#edf1f8",
        padding: 12,
        callbacks: {
          title(items) {
            const row = data[items[0].dataIndex];
            return row.game + " · " + fullDate(row);
          },
        },
      },
    },
  };
  if (!trend) {
    trend = new Chart($("trend"), { type: "line", data: series, options });
  } else {
    trend.data = series;
    trend.options = options;
    trend.update("none");
  }
}
