"use strict";

let comparisonPair = null;

function setupCompare() {
  let [a, b] = comparisonPair || [$("ref").value, $("challenger").value];
  comparisonPair = null;
  const choices = rows.map((r) => [String(r.id), r.game + " · " + fmt(r.fps) + " FPS · " + fullDate(r)]);
  if (!choices.some(([id]) => id === a)) {
    const previous = rows.find((r) => r !== rows[0] && r.game === rows[0].game) || rows[1];
    a = String(previous.id);
  }
  if (!choices.some(([id]) => id === b && id !== a)) b = choices.find(([id]) => id !== a)[0];
  options($("ref"), choices, a);
  options($("challenger"), choices, b);
  drawCompare();
}

function drawCompare() {
  const a = findRow($("ref").value);
  const b = findRow($("challenger").value);
  const wrap = $("comparison-body");
  if (a === b) {
    wrap.innerHTML = '<p class="notice">Tu as choisi le même test deux fois. Change A ou B pour les comparer.</p>';
    $("export").disabled = true;
    return;
  }
  visible = [a, b];
  $("export").disabled = false;
  const warning = comparisonHint(a, b);
  const cards = [a, b]
    .map(
      (r, i) => `<button class="panel compared" data-action="detail" data-id="${escapeText(r.id)}">
        <span class="thumb">${cover(r)}</span><span><b>${i === 0 ? "A" : "B"} · ${escapeText(r.game)}</b><small>${fullDate(r)}</small></span>${icon("ChevronRight")}</button>`
    )
    .join("");
  const bars = measures.map((key) => comparisonBars(a, b, key)).join("");
  wrap.innerHTML = `<div class="compare-cards">${cards}</div>
        ${warning ? `<p class="notice">${warning}</p>` : ""}
        <section class="panel compare"><h2>Ce qui change entre A et B</h2>
        ${bars}<p class="hint">${comparisonSummary(a, b)}</p></section>
        <section class="panel compare"><h2>Configurations</h2>
        <div class="spec"><strong>Réglage</strong><strong>A</strong><strong>B</strong></div>
        ${Object.entries(settingsLabels)
          .map(
            ([key, label]) =>
              `<div class="spec"><span>${label}</span><span>${escapeText(a[key])}</span><span class="${a[key] !== b[key] ? "changed" : ""}">${escapeText(b[key])}</span></div>`
          )
          .join("")}</section>`;
}

function comparisonBars(a, b, key) {
  const { delta, percent, better } = difference(a, b, key);
  const unit = key === "latency" ? " ms" : " FPS";
  const sign = delta > 0 ? "+" : "";
  const change = percent === null ? sign + fmt(delta) + unit : sign + fmt(Number(percent.toFixed(1))) + " %";
  const color = delta === 0 ? "" : better ? "good" : "bad";
  const max = Math.max(a[key], b[key]);

  function bar(label, value) {
    const width = max > 0 ? (value / max) * 100 : 0;
    return `<div class="bar">
      <span>${label}</span>
      <div><i style="width:${width}%"></i></div>
      <b>${fmt(value)}${unit}</b>
    </div>`;
  }

  return `<div class="measure">
    <h3>${labels[key]}<span class="${color}">${change}</span></h3>
    ${bar("A", a[key])}
    ${bar("B", b[key])}
  </div>`;
}
