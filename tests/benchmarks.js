"use strict";

const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const test = require("node:test");

function journal(fetch) {
  const values = new Map();
  const context = {
    document: { documentElement: { dataset: { storage: fetch ? "mysql" : "local" } } },
    fetch,
    localStorage: {
      getItem: (key) => values.get(key) ?? null,
      setItem: (key, value) => values.set(key, value),
    },
  };
  const script = ["benchmarks.js", "storage.js"]
    .map((file) => fs.readFileSync(path.join(__dirname, "../public", file), "utf8"))
    .join("\n");
  return vm.runInNewContext(
    script +
      "\n({ examples, validate, average, difference, csvContent, readTests, changeTest, filterTests, recentTests, comparisonHint, comparisonSummary })",
    context
  );
}

test("les exemples sont valides et ne remplissent pas le journal", async () => {
  const app = journal();
  const demo = app.examples();
  assert.equal(demo.length, 12);
  for (const row of demo) app.validate(row);
  assert.equal((await app.readTests()).length, 0);
});

test("les calculs respectent le sens des écarts et une référence à zéro", () => {
  const { average, difference } = journal();
  const a = { fps: 80, low: 0, latency: 20 };
  const b = { fps: 100, low: 60, latency: 15 };
  assert.equal(average([a, b], "fps"), 90);
  assert.equal(difference(a, b, "fps").percent, 25);
  assert.equal(difference(a, b, "latency").percent, -25);
  assert.equal(difference(a, b, "latency").better, true);
  assert.equal(difference(b, a, "latency").better, false);
  assert.equal(difference(a, b, "low").percent, null);
  assert.equal(difference(a, b, "low").delta, 60);
});

test("les mesures et les dates impossibles sont refusées", () => {
  const { validate, examples } = journal();
  const row = examples()[0];
  for (const patch of [
    { fps: 0 },
    { low: row.fps + 1 },
    { fps: NaN },
    { latency: -1 },
    { fps: Infinity },
    { fps: 9999.1 },
    { fps: 103.123 },
    { testedAt: "2025-02-29T19:58" },
    { game: "  " },
  ])
    assert.throws(() => validate({ ...row, ...patch }));
  validate({ ...row, testedAt: "2024-02-29T19:58", fps: 111.29, low: 0, latency: 0 });
});

test("le CSV préserve les décimales et protège les cellules de texte", () => {
  const { csvContent, examples } = journal();
  const csv = csvContent([{ ...examples()[0], game: 'Essai "nuit"; bis', notes: "=1+1", latency: 14.5 }]);
  assert.ok(csv.startsWith("\uFEFFJeu;Date;GPU;CPU;"));
  assert.ok(csv.includes('"Essai ""nuit""; bis"'));
  assert.ok(csv.endsWith(`"14,5";"'=1+1"`));
});

test("l’ajout, la modification et la suppression sont persistants", async () => {
  const { readTests, changeTest, examples } = journal();
  const [first, second] = examples();
  const [a] = await changeTest("POST", first);
  const [, b] = await changeTest("POST", second);
  assert.notEqual(a.id, b.id);
  await changeTest("PUT", { ...a, fps: 125 });
  assert.equal((await readTests())[0].fps, 125);
  await changeTest("DELETE", { id: a.id });
  assert.equal((await readTests())[0].id, b.id);
  await assert.rejects(() => changeTest("DELETE", { id: a.id }));
  await changeTest("DELETE", { id: b.id });
  assert.equal((await readTests()).length, 0);
});

test("les anciens benchmarks restent lisibles sans inventer la RAM", async () => {
  const app = journal();
  const old = app.examples()[0];
  for (const key of ["ram", "ddr", "vram", "disk", "speed"]) delete old[key];
  await app.changeTest("POST", old);
  const [saved] = await app.readTests();
  assert.equal(saved.ram, "Non précisé");
  assert.equal(saved.gpu, old.gpu);
  await app.changeTest("PUT", { ...saved, ram: "48 Go", ddr: "DDR5", speed: "6000 MT/s" });
  assert.ok(app.csvContent(await app.readTests()).includes('"48 Go";"DDR5";"6000 MT/s"'));
});

test("la recherche ignore les accents et le tri ne modifie pas le journal", () => {
  const { filterTests, examples } = journal();
  const [a, b] = examples();
  const rows = [
    { ...a, notes: "Forêt enneigée" },
    { ...b, notes: "Forêt tropicale" },
  ];
  assert.equal(filterTests(rows, "ENNEIGEE", "", "recent").length, 1);
  assert.equal(filterTests(rows, "foret", b.game, "recent")[0], rows[1]);
  assert.equal(filterTests(rows, "", "", "latency")[0], rows[1]);
  assert.equal(filterTests(rows, "", "", "fps")[0], rows[1]);
  assert.equal(rows[0].game, a.game);
  const updated = { ...rows[0], notes: "Ville" };
  assert.equal(filterTests([updated], "foret", "", "recent").length, 0);
});

test("la courbe conserve les douze derniers essais du jeu, dans l’ordre chronologique", () => {
  const { recentTests, examples } = journal();
  const [a, b] = examples();
  const rows = Array.from({ length: 30 }, (_, i) => ({ ...(i % 2 ? a : b), id: 30 - i }));
  const recent = recentTests(rows, b.game);
  assert.equal(recent.length, 12);
  assert.equal(recent[0].id, 8);
  assert.equal(recent.at(-1).id, 30);
  assert.equal(rows[0].id, 30);
});

test("la comparaison signale les réglages qui changent", () => {
  const { examples, comparisonHint } = journal();
  const [a, b] = examples();
  assert.match(comparisonHint(a, b), /deux jeux/);
  assert.equal(comparisonHint(a, { ...a, fps: 120 }), "");
  const hint = comparisonHint(a, { ...a, ram: "64 Go", resolution: "1080p" });
  assert.match(hint, /RAM/);
  assert.match(hint, /Résolution/);
});

test("l’API renvoie uniquement le test modifié et conserve le reste du journal", async () => {
  const calls = [];
  const app = journal(async (url, options) => {
    const data = options.body && JSON.parse(options.body);
    calls.push(options);
    const payload = options.method === "GET" ? { tests: [] } : { test: { ...data, id: 7 } };
    return { ok: true, json: async () => ({ ...payload, token: "session-test" }) };
  });
  const [a, b] = app.examples();
  await app.readTests();
  const saved = await app.changeTest("POST", a, [b]);
  assert.equal(calls[1].headers["X-CSRF-Token"], "session-test");
  assert.equal(saved[1].id, 7);
  const updated = await app.changeTest("PUT", { ...saved[1], fps: 150 }, saved);
  assert.equal(updated[1].fps, 150);
  assert.equal(saved[1].fps, a.fps);
  const left = await app.changeTest("DELETE", { id: 7 }, updated);
  assert.equal(left.length, 1);
  assert.equal(left[0], b);
  assert.equal(calls.length, 4);
});

test("le résumé donne les écarts en FPS et en millisecondes dans le bon sens", () => {
  const { comparisonSummary } = journal();
  const a = { fps: 102, latency: 25 };
  const b = { fps: 142, latency: 16 };
  assert.match(comparisonSummary(a, b), /40 FPS de plus.*9 ms de moins/);
  assert.match(comparisonSummary(b, a), /40 FPS de moins.*9 ms de plus/);
  assert.match(comparisonSummary(a, a), /même moyenne.*aucun écart/);
});
