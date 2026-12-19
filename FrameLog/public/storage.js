"use strict";

const useServer = document.documentElement.dataset.storage === "mysql";
const storageKey = "framelog.tests.v1";
let token = "";

async function request(method, data) {
  const response = await fetch("api.php", {
    method,
    cache: "no-store",
    headers: { "Content-Type": "application/json", "X-CSRF-Token": token },
    body: data ? JSON.stringify(data) : null,
  });
  const body = await response.json();
  if (!response.ok) throw new Error(body.error || "La requête a échoué.");
  token = body.token;
  return body;
}

function readLocalTests() {
  const rows = JSON.parse(localStorage.getItem(storageKey) || "[]");
  if (!Array.isArray(rows)) throw new Error("Format des données locales invalide.");
  for (const row of rows) {
    if (!Number.isSafeInteger(row?.id) || row.id < 1) throw new Error("Identifiant invalide.");
    // Les premiers tests ne contenaient pas encore les infos de mémoire et de stockage.
    for (const key of optionalHardware) row[key] ??= unknownSpecs[key];
    row.notes ??= "";
    validate(row);
  }
  return rows;
}

async function readTests() {
  if (useServer) return (await request("GET")).tests;
  return readLocalTests();
}

async function changeTest(method, data, current = []) {
  if (!["POST", "PUT", "DELETE"].includes(method)) throw new Error("Action inconnue.");
  if (method !== "DELETE") {
    data = { ...unknownSpecs, notes: "", ...data };
    validate(data);
  }

  let rows;
  if (useServer) {
    const response = await request(method, data);
    rows = current.slice();
    data = response.test;
  } else {
    // Relire le journal évite d'effacer un ajout fait dans un autre onglet.
    rows = readLocalTests();
    if (method === "POST") {
      const lastId = rows.reduce((max, row) => Math.max(max, row.id), 0);
      data.id = Math.max(Date.now(), lastId + 1);
    }
  }

  if (method === "POST") {
    rows.push(data);
  } else {
    const index = rows.findIndex((row) => row.id === data.id);
    if (index < 0) throw new Error("Ce test n’existe plus. Recharge la page.");
    if (method === "PUT") rows[index] = data;
    else rows.splice(index, 1);
  }
  if (!useServer) localStorage.setItem(storageKey, JSON.stringify(rows));
  return rows;
}
