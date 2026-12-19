"use strict";

const $ = (id) => document.getElementById(id);
const fmt = (value) => numberFR.format(value);
const shortDate = (row) => dayFR.format(new Date(row.testedAt));
const fullDate = (row) => shortDate(row) + " " + row.testedAt.slice(0, 4) + " · " + row.testedAt.slice(11);
const titles = { accueil: "Tableau de bord", historique: "Historique", comparer: "Comparer deux tests" };
const samples = examples().reverse();

const pageSize = 10;
let personal = [];
let rows = [];
let visible = [];
let page = 1;
let route = "accueil";
let demo = true;
let editing = null;
let deleting = null;
let toastTimer;
let unavailable = false;
let config = { ...hardware };

function escapeText(value) {
  return String(value)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function icon(name) {
  return (
    '<svg aria-hidden="true" class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">' +
    icons[name] +
    "</svg>"
  );
}
document.querySelectorAll("[data-icon]").forEach((node) => (node.outerHTML = icon(node.dataset.icon)));

function toast(message) {
  clearTimeout(toastTimer);
  $("toast").textContent = message;
  $("toast").hidden = false;
  toastTimer = setTimeout(() => ($("toast").hidden = true), 3300);
}

function cover(row) {
  const index = gameNames.findIndex((name) => name.toLowerCase() === row.game.toLowerCase());
  return index < 0
    ? '<div class="fallback">' + icon("Gamepad2") + "</div>"
    : '<img src="assets/game-' + index + '.webp" alt="">';
}

function options(select, choices, initial) {
  select.replaceChildren(...choices.map(([value, name]) => new Option(name, value)));
  if (choices.some(([key]) => String(key) === initial)) select.value = initial;
}

function refreshTable() {
  visible =
    route === "historique" ? filterTests(rows, $("query").value, $("filter-game").value, $("sort").value) : rows;
  renderPage();
}

function renderPage() {
  const history = route === "historique";
  const lastPage = Math.max(1, Math.ceil(visible.length / pageSize));
  page = Math.min(page, lastPage);
  const subset = history ? visible.slice((page - 1) * pageSize, page * pageSize) : rows.slice(0, 5);
  $("history-title").textContent = history
    ? visible.length + (visible.length === 1 ? " test" : " tests")
    : "Tests récents";
  $("filters").hidden = !history;
  $("all").hidden = history;
  $("pager").hidden = !history || lastPage === 1;
  $("page").textContent = page + " / " + lastPage;
  $("prev").disabled = page === 1;
  $("next").disabled = page === lastPage;
  $("export").disabled = !visible.length;
  if (!subset.length) {
    $("rows").innerHTML =
      '<div class="empty"><p>Aucun résultat. Essaie le nom du jeu ou de ta carte graphique.</p><button class="btn" data-action="reset">Effacer les filtres</button></div>';
    return;
  }
  $("rows").innerHTML = `<table>
    <thead>
      <tr>
        <th>Jeu</th><th>Résolution</th><th>Qualité</th><th>FPS moy.</th>
        <th>1 % low</th><th>Latence</th><th>Date</th><th aria-label="Détails"></th>
      </tr>
    </thead>
    <tbody>${subset.map((row) => testRow(row, history)).join("")}</tbody>
  </table>`;
}

function testRow(row, showYear) {
  const id = escapeText(row.id);
  const date = showYear ? shortDate(row) + " " + row.testedAt.slice(0, 4) : shortDate(row);
  return `<tr data-row="${id}">
    <td>
      <button class="game" data-action="detail" data-id="${id}">
        <span class="thumb">${cover(row)}</span><span>${escapeText(row.game)}</span>
      </button>
    </td>
    <td>${escapeText(row.resolution)}</td>
    <td>${escapeText(row.preset)}</td>
    <td class="good">${fmt(row.fps)}</td>
    <td>${fmt(row.low)}</td>
    <td>${fmt(row.latency)} ms</td>
    <td>${date}</td>
    <td>${icon("ChevronRight")}</td>
  </tr>`;
}

function results(row) {
  return measures
    .map((key) => {
      const unit = key === "latency" ? "<small> ms</small>" : "";
      return `<div><span>${labels[key]}</span><b>${fmt(row[key])}${unit}</b></div>`;
    })
    .join("");
}

function renderLatest() {
  const row = rows[0];
  $("last").innerHTML = `<div class="feature">${cover(row)}
        <span class="tag">${icon("Clock3")} Dernier test</span>
        <h2>${escapeText(row.game)}</h2></div>
        <div class="latest-body">
            <p>${escapeText(row.resolution)} · ${escapeText(row.preset)} · ${escapeText(row.upscaler)}</p>
            <div class="latest-values">${results(row)}</div>
            <button class="btn" data-action="detail" data-id="${escapeText(row.id)}">Voir les détails ${icon("ArrowUpRight")}</button>
        </div>`;
}

function findRow(id) {
  return rows.find((row) => String(row.id) === id);
}

function storageLabel() {
  if (demo) return "Données fictives · Mode démo";
  if (unavailable) return "Stockage indisponible";
  return useServer ? "Mes tests · Base de données MySQL" : "Mes tests · Enregistrés dans ce navigateur";
}

function render() {
  const hash = location.hash.slice(1);
  route = Object.hasOwn(titles, hash) ? hash : "accueil";
  rows = demo ? samples : personal;
  $("page-title").textContent = titles[route];
  document.title = "FrameLog · " + titles[route];
  document.querySelectorAll("nav a").forEach((link) => {
    if (link.hash === "#" + route) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  $("mode").value = demo ? "demo" : "mine";
  $("storage").textContent = storageLabel();
  $("create").disabled = unavailable;
  $("export").disabled = !rows.length;
  const empty = !rows.length || (route === "comparer" && rows.length < 2);
  $("empty").hidden = !empty;
  $("history").hidden = empty || route === "comparer";
  $("comparison").hidden = empty || route !== "comparer";
  $("overview").hidden = empty || route !== "accueil";
  if ($("overview").hidden) clearTrend();
  if (empty) {
    $("export").disabled = true;
    $("empty").innerHTML = unavailable
      ? "<h2>Stockage indisponible</h2>"
      : `${icon("Gamepad2")}<h2>${rows.length ? "Ajoute un deuxième test" : "Ton journal est vide"}</h2>
            <p>${rows.length ? "Reprends les réglages du premier essai et change une seule option." : "Lance un jeu, relève tes FPS et note ton premier résultat ici."}</p>
            <button class="btn primary" data-action="create">Nouveau test</button>
            <button class="btn" data-action="demo">Voir la démo</button>`;
    return;
  }
  if (route === "comparer") return setupCompare();
  const games = Array.from(new Set(rows.map((r) => r.game))).sort((a, b) => a.localeCompare(b, "fr"));
  const gameOptions = [["", "Tous les jeux"], ...games.map((game) => [game, game])];
  const selector = route === "accueil" ? $("chart-game") : $("filter-game");
  options(selector, gameOptions, selector.value);
  if (route === "accueil") {
    renderMetrics(rows, palettes[document.documentElement.dataset.theme]);
    renderTrend();
    renderLatest();
  }
  refreshTable();
}

function resetFilters() {
  $("filter-game").value = "";
  $("chart-game").value = "";
  $("sort").value = "recent";
  $("query").value = "";
  page = 1;
}

function switchMode(isDemo, goHome = false) {
  demo = isDemo;
  try {
    localStorage.setItem("framelog.mode", demo ? "demo" : "mine");
  } catch {}
  resetFilters();
  if (goHome && route !== "accueil") location.hash = "accueil";
  else render();
}

function details(row) {
  const id = escapeText(row.id);
  $("details").innerHTML = `
        <header><h2 id="detail-title">${escapeText(row.game)}</h2><button class="icon-btn" data-close aria-label="Fermer">${icon("X")}</button></header>
        <div class="dialog-body">
            <div class="detail-cover">${cover(row)}</div>
            <p class="hint">${fullDate(row)}${demo ? " · Exemple fictif" : ""}</p>
            <div class="latest-values">${results(row)}</div>
            <dl>${Object.entries(settingsLabels)
              .map(([key, label]) => `<div><dt>${label}</dt><dd>${escapeText(row[key])}</dd></div>`)
              .join("")}</dl>
            ${row.notes ? '<p class="notes">' + escapeText(row.notes) + "</p>" : ""}
        </div>
        <div class="dialog-actions">
          ${
            demo
              ? ""
              : `<button class="icon-btn danger" title="Supprimer" aria-label="Supprimer" data-action="delete" data-id="${id}">${icon("Trash2")}</button>
              <button class="btn" data-action="edit" data-id="${id}">Modifier</button>`
          }
          <button class="btn" data-action="duplicate" data-id="${id}" ${unavailable ? "disabled" : ""}>${icon("Copy")}Reprendre</button>
          ${rows.length > 1 ? `<button class="btn primary" data-action="compare" data-id="${id}">Comparer</button>` : ""}
        </div>`;
  $("details").showModal();
}

function showEditor(row = null, duplicate = false) {
  editing = duplicate ? null : row?.id;
  const form = $("bench-form");
  form.reset();
  form.querySelector(".error").textContent = "";
  $("edit-title").textContent = editing ? "Modifier le test" : "Nouveau test";
  $("save-hint").textContent = demo
    ? "Ton résultat ira dans « Mes tests ». Les exemples resteront à part."
    : "Pour comparer deux réglages, rejoue la même scène à chaque essai.";
  const values = row ? { ...row } : { ...config, preset: "Ultra", upscaler: "Natif", framegen: "Désactivée" };
  if (!editing) {
    values.testedAt = localDate();
    for (const key of measures) values[key] = "";
    values.notes = "";
  }
  const games = new Set([...gameNames, ...personal.map((r) => r.game)]);
  $("games").replaceChildren(...Array.from(games, (game) => new Option(game, game)));
  fillHardware(form, values);
  for (const key of fields) if (!(key in hardware)) form.elements[key].value = values[key] ?? "";
  $("editor").showModal();
  $("editor").querySelector(".dialog-body").scrollTop = 0;
  form.elements.game.focus();
}

async function submit(form, method, data) {
  const error = form.querySelector(".error");
  const button = form.querySelector('[type="submit"]');
  error.textContent = "";
  if (button.disabled) return;
  button.disabled = true;
  try {
    personal = (await changeTest(method, data, personal)).sort(byNewest);
    form.closest("dialog").close();
    if (method === "POST") switchMode(false, true);
    else render();
    toast(method === "DELETE" ? "Test supprimé" : "Test enregistré");
  } catch (e) {
    error.textContent =
      e.name === "QuotaExceededError"
        ? "Le navigateur n’a plus de place. Exporte tes essais avant d’en supprimer."
        : e.message || "Enregistrement impossible.";
    error.scrollIntoView({ block: "nearest" });
  } finally {
    button.disabled = false;
  }
}

$("bench-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const data = Object.fromEntries(new FormData(event.target));
  for (const key of fields) data[key] = measures.includes(key) ? Number(data[key]) : data[key].trim();
  if (editing) data.id = editing;
  submit(event.target, editing ? "PUT" : "POST", data);
});

$("delete-form").addEventListener("submit", (event) => {
  event.preventDefault();
  submit(event.target, "DELETE", { id: deleting });
});

function settings() {
  const form = $("settings-form");
  form.querySelector(".error").textContent = "";
  fillHardware(form, config);
  $("storage-info").textContent = useServer
    ? "Tes tests personnels sont enregistrés dans MySQL."
    : "Tes tests restent dans ce navigateur. Pense à les exporter avant d’effacer tes données.";
  $("settings").showModal();
  form.querySelector(".dialog-body").scrollTop = 0;
}

$("settings-form").addEventListener("submit", (event) => {
  event.preventDefault();
  const values = Object.fromEntries(new FormData(event.target));
  for (const key of Object.keys(values)) values[key] = values[key].trim();
  const error = event.target.querySelector(".error");
  if (Object.values(values).some((value) => !value)) {
    error.textContent = "Renseigne tous les champs.";
    return;
  }
  try {
    localStorage.setItem("framelog.config", JSON.stringify(values));
    config = values;
    $("settings").close();
    toast("Configuration enregistrée");
  } catch {
    error.textContent = "Stockage local indisponible.";
  }
});

$("create").onclick = () => showEditor();
$("preferences").onclick = settings;
$("profile").onclick = settings;
$("mode").onchange = () => switchMode($("mode").value === "demo");
$("chart-game").onchange = renderTrend;
for (const name of ["query", "filter-game", "sort"]) {
  $(name).oninput = () => {
    page = 1;
    refreshTable();
  };
}
$("prev").onclick = () => {
  page--;
  renderPage();
};
$("next").onclick = () => {
  page++;
  renderPage();
};
$("ref").onchange = $("challenger").onchange = drawCompare;
$("swap").onclick = () => {
  const old = $("ref").value;
  $("ref").value = $("challenger").value;
  $("challenger").value = old;
  drawCompare();
};

$("export").onclick = () => {
  const blob = new Blob([csvContent(visible)], { type: "text/csv;charset=utf-8" });
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = "FrameLog-" + (demo ? "demo-" : "") + localDate().slice(0, 10) + ".csv";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
};

document.addEventListener("click", (event) => {
  const button = event.target.closest("[data-action]");
  const line = event.target.closest("tr[data-row]");
  if (event.target.closest("[data-close]")) event.target.closest("dialog").close();
  if (!button && !line) return;
  const action = button?.dataset.action || "detail";

  if (action === "create") return showEditor();
  if (action === "demo") return switchMode(true);
  if (action === "reset") {
    resetFilters();
    return refreshTable();
  }
  const row = findRow(button?.dataset.id || line?.dataset.row);
  if (!row) return;
  if (action === "detail") return details(row);
  $("details").close();
  if (action === "edit" || action === "duplicate") showEditor(row, action === "duplicate");
  if (action === "delete") {
    deleting = row.id;
    $("delete-name").textContent = row.game + " · " + fullDate(row) + ". Cette action est définitive.";
    $("delete-form").querySelector(".error").textContent = "";
    $("confirm").showModal();
  }
  if (action === "compare") {
    const second = rows.find((r) => r.id !== row.id && r.game === row.game) || rows.find((r) => r.id !== row.id);
    comparisonPair = [String(row.id), String(second.id)];
    if (route === "comparer") setupCompare();
    else location.hash = "comparer";
  }
});

window.addEventListener("hashchange", () => {
  document.querySelectorAll("dialog[open]").forEach((dialog) => dialog.close());
  page = 1;
  render();
  window.scrollTo(0, 0);
});

async function init() {
  try {
    const saved = JSON.parse(localStorage.getItem("framelog.config") || "null");
    if (saved) {
      for (const key of Object.keys(hardware)) {
        const value = saved[key];
        config[key] = typeof value === "string" && value.trim() ? value : (unknownSpecs[key] ?? hardware[key]);
      }
    }
  } catch {}
  try {
    personal = (await readTests()).sort(byNewest);
    demo = !personal.length;
    try {
      const mode = localStorage.getItem("framelog.mode");
      if (mode) demo = mode === "demo";
    } catch {}
  } catch {
    demo = true;
    unavailable = true;
    $("issue").textContent =
      "Tes tests ne sont pas accessibles. Vérifie le stockage et recharge la page. Seule la démo est disponible.";
    $("issue").hidden = false;
  }
  render();
}

let lightMode = false;
try {
  lightMode = localStorage.getItem("framelog.theme") === "light";
} catch {}
function applyTheme() {
  document.documentElement.dataset.theme = lightMode ? "light" : "dark";
  const label = lightMode ? "Mode sombre" : "Mode clair";
  $("theme").title = label;
  $("theme").setAttribute("aria-label", label);
  const symbol = lightMode
    ? '<path d="M21 13A9 9 0 0 1 11 3a9 9 0 1 0 10 10Z"/>'
    : '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/>';
  $("theme").innerHTML =
    '<svg class="icon" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">' +
    symbol +
    "</svg>";
  document.querySelector('meta[name="theme-color"]').content = lightMode ? "#f2f5f9" : "#0d0f12";
}
$("theme").onclick = () => {
  lightMode = !lightMode;
  try {
    localStorage.setItem("framelog.theme", lightMode ? "light" : "dark");
  } catch {}
  applyTheme();
  if (!$("overview").hidden && rows.length) {
    renderMetrics(rows, palettes[document.documentElement.dataset.theme]);
    renderTrend();
  }
};
applyTheme();
init();
