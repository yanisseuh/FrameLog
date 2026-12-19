"use strict";

const gameNames = ["Cyberpunk 2077", "Red Dead Redemption 2", "Forza Horizon 5", "Elden Ring"];
const extraSpecs = { ram: "RAM", ddr: "Type de RAM", speed: "Débit RAM", vram: "VRAM", disk: "Stockage" };
const optionalHardware = Object.keys(extraSpecs);
const unknownSpecs = Object.fromEntries(optionalHardware.map((key) => [key, "Non précisé"]));
const hardware = {
  ...unknownSpecs,
  ram: "32 Go",
  gpu: "RTX 4080 SUPER",
  cpu: "Ryzen 9 7900X",
  resolution: "1440p",
};
const measures = ["fps", "low", "latency"];
const componentLabels = { gpu: "Carte graphique", cpu: "Processeur", ...extraSpecs, resolution: "Résolution" };
const settingsLabels = {
  ...componentLabels,
  preset: "Qualité",
  upscaler: "Mise à l’échelle",
  framegen: "Frame Generation",
};
const labels = { fps: "FPS moyens", low: "1 % low", latency: "Latence" };

// L'ordre des champs suit celui des colonnes du CSV.
const columns = { game: "Jeu", testedAt: "Date", ...settingsLabels, ...labels, notes: "Notes" };
const csvLabels = { ...columns, gpu: "GPU", cpu: "CPU", latency: "Latence (ms)" };
const fields = Object.keys(columns);
const requiredText = fields.filter((key) => key !== "notes" && !measures.includes(key));

const numberFR = new Intl.NumberFormat("fr-FR", { maximumFractionDigits: 2 });
const dayFR = new Intl.DateTimeFormat("fr-FR", { day: "numeric", month: "short" });

function localDate(date = new Date()) {
  const n = (value) => String(value).padStart(2, "0");
  const day = [date.getFullYear(), n(date.getMonth() + 1), n(date.getDate())].join("-");
  return day + "T" + n(date.getHours()) + ":" + n(date.getMinutes());
}

// Série fictive pour essayer l'interface. Les exemples ne sont jamais écrits en base.
function examples() {
  const values = [
    [0, 94, 65, 24],
    [1, 113, 81, 19],
    [0, 86, 56, 27],
    [2, 134, 94, 14],
    [1, 118, 79, 20],
    [2, 145, 105, 13],
    [0, 102, 74, 25],
    [1, 120, 81, 18],
    [3, 60, 44, 31],
    [2, 155, 113, 12],
    [1, 127, 92, 17],
    [0, 142, 106, 16],
  ];
  return values.map(([game, fps, low, latency], index) => {
    const date = new Date();
    date.setDate(date.getDate() - (values.length - index));
    date.setHours(16 + (index % 6), (index * 7 + 5) % 60);
    return {
      id: "demo-" + index,
      ...hardware,
      game: gameNames[game],
      testedAt: localDate(date),
      resolution: [2, 6].includes(index) ? "2160p" : "1440p",
      preset: index % 3 === 1 ? "Élevé" : "Ultra",
      upscaler: game === 3 || index === 0 ? "Natif" : "DLSS Qualité",
      framegen: [5, 9, 11].includes(index) ? "DLSS x2" : "Désactivée",
      fps,
      low,
      latency,
      notes: "",
    };
  });
}

function average(rows, key) {
  return rows.reduce((sum, row) => sum + row[key], 0) / rows.length;
}

function difference(before, after, key) {
  const delta = after[key] - before[key];
  const better = key === "latency" ? delta < 0 : delta > 0;
  const percent = before[key] === 0 ? null : (delta / before[key]) * 100;
  return { delta, better, percent };
}

function validate(data) {
  for (const key of requiredText) {
    if (typeof data[key] !== "string" || !data[key].trim()) {
      throw new Error("Champ à compléter — " + columns[key]);
    }
  }
  if (typeof data.notes !== "string" || data.notes.length > 500)
    throw new Error("Limite tes notes à 500 caractères.");
  for (const key of measures) {
    const value = data[key];
    if (
      !Number.isFinite(value) ||
      value < 0 ||
      value > 9999 ||
      (key === "fps" && value === 0) ||
      Math.abs(value * 100 - Math.round(value * 100)) > 1e-7
    ) {
      throw new Error("Vérifie les mesures. Deux décimales au maximum.");
    }
  }
  if (data.low > data.fps) throw new Error("Le 1 % low ne peut pas dépasser les FPS moyens.");
  // La date est une heure locale sans fuseau, comme le DATETIME en base.
  const time = new Date(data.testedAt + "Z");
  if (
    !/^20\d\d-\d\d-\d\dT\d\d:\d\d$/.test(data.testedAt) ||
    !Number.isFinite(time.getTime()) ||
    time.toISOString().slice(0, 16) !== data.testedAt
  ) {
    throw new Error("Vérifie la date et l’heure du test.");
  }
}

function csvContent(rows) {
  const headers = Object.values(csvLabels);
  function cell(value) {
    let text = typeof value === "number" ? String(value).replace(".", ",") : String(value);
    if (/^\s*[=+@-]/.test(text)) text = "'" + text;
    return '"' + text.replaceAll('"', '""') + '"';
  }
  const lines = rows.map((row) => fields.map((key) => cell(row[key])).join(";"));
  return "\uFEFF" + [headers.join(";"), ...lines].join("\r\n");
}

// Une modification remplace l’objet entier. Son ancien index peut donc être libéré.
const searchIndex = new WeakMap();

function normalize(text) {
  return text
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");
}

function searchText(row) {
  if (!searchIndex.has(row)) {
    const values = fields.map((key) => row[key]);
    searchIndex.set(row, normalize(values.join("\n")));
  }
  return searchIndex.get(row);
}

function filterTests(rows, query, game, sort) {
  const term = normalize(query.trim());
  const matches = rows.filter((row) => (!game || row.game === game) && (!term || searchText(row).includes(term)));
  if (sort === "old") matches.reverse();
  if (sort === "latency") matches.sort((a, b) => a.latency - b.latency);
  if (sort === "fps" || sort === "low") matches.sort((a, b) => b[sort] - a[sort]);
  return matches;
}

function byNewest(a, b) {
  return b.testedAt.localeCompare(a.testedAt) || b.id - a.id;
}

function recentTests(rows, game, limit = 12) {
  const result = [];
  for (const row of rows) {
    if (!game || row.game === game) result.push(row);
    if (result.length === limit) break;
  }
  return result.reverse();
}

function comparisonHint(a, b) {
  if (a.game !== b.game)
    return "Ces deux jeux ne sollicitent pas le PC de la même façon. Pour tester un réglage, choisis le même jeu des deux côtés.";
  const changes = Object.keys(settingsLabels).filter((key) => a[key] !== b[key]);
  if (!changes.length) return "";
  if (changes.length === 1 && !(changes[0] in componentLabels)) return "";
  const names = changes.map((key) => settingsLabels[key]);
  const list = new Intl.ListFormat("fr").format(names);
  if (changes.length === 1) return "Un réglage diffère (" + list + "). Vérifie que tu as joué la même scène.";
  return (
    "Plusieurs paramètres changent entre les deux essais (" +
    list +
    "). Difficile de savoir lequel explique l’écart."
  );
}

function comparisonSummary(a, b) {
  function describe(delta, unit, unchanged) {
    if (delta === 0) return unchanged;
    const value = numberFR.format(Math.abs(delta));
    return value + unit + (delta > 0 ? " de plus" : " de moins");
  }
  const fps = describe(b.fps - a.fps, " FPS", "la même moyenne de FPS");
  const latency = describe(b.latency - a.latency, " ms", "aucun écart");
  return "Par rapport à A, le test B affiche " + fps + ". Côté latence, " + latency + ".";
}
