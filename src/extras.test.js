import assert from "node:assert/strict";
import { DAYS } from "./dias.js";
import { previewSrc } from "./clips.js";
import { diaUnico, tieneCargaAxial } from "./rutina.js";
import { EXTRAS_IDS, agregarExtra, elegirCuantos, extraCargaAxial, extrasDelDia, logsDeCierre, ponerExtra, quitarExtra, siguienteExtra } from "./extras.js";

for (const id of ["A", "B", "C"]) {
  const day = diaUnico(id);
  const enRutina = new Set(day.ex.map((e) => e.id));
  const extras = extrasDelDia(id);
  assert.deepEqual(extras.map((e) => e.id), EXTRAS_IDS[id], id);
  assert.equal(extras.length, 2, id);
  extras.forEach((ex) => {
    assert.equal(enRutina.has(ex.id), false, ex.id + " ya está en la hora");
    assert.equal(ex.nSets, 2, ex.id);
    assert.equal(ex.maxSets, 2, ex.id);
    assert.equal(ex.extra, true);
    assert.equal(extraCargaAxial(ex), false, ex.n);
    assert.equal(tieneCargaAxial(ex), false, ex.n);
    const src = previewSrc(ex, "main");
    const alt = previewSrc(ex, "alt");
    assert.ok(src && /\.gif($|\?)/.test(src), ex.id + " sin gif");
    assert.ok(alt && alt !== src, ex.id + " variante sin gif propio");
    const catalogo = DAYS[id].ex.find((e) => e.id === ex.id);
    assert.ok(catalogo, ex.id);
    ex.prev.forEach((par, i) => {
      const origen = catalogo.prev[Math.min(i, catalogo.prev.length - 1)];
      assert.equal(par[0], origen[0], ex.id + " peso");
      assert.equal(par[1], origen[1], ex.id + " reps");
    });
  });
}

const logs = {
  a1: { v: "main", sets: [{ w: 100, r: 8, done: true }] },
  a4: { v: "main", sets: [{ w: 35, r: 12, done: true }, { w: 30, r: 12, done: false }] },
  a7: { v: "main", sets: [{ w: 25, r: 12, done: false }] },
};
const snap = JSON.stringify(logs);
const si = logsDeCierre(logs, "A", true);
assert.equal(si.a1.sets[0].done, true);
assert.equal(si.a4.sets[0].w, 35);
assert.equal(si.a7, undefined, "sin serie marcada no se guarda");
const no = logsDeCierre(logs, "A", false);
assert.equal(no.a4, undefined);
assert.equal(no.a7, undefined);
assert.equal(no.a1.sets[0].w, 100);
assert.equal(JSON.stringify(logs), snap, "no muta el log");
assert.deepEqual(extrasDelDia("X"), []);

assert.equal(siguienteExtra("A", []).id, "a4");
assert.equal(siguienteExtra("A", ["a4"]).id, "a7");
assert.equal(siguienteExtra("A", ["a4", "a7"]), null);
assert.deepEqual(agregarExtra([], "A"), ["a4"]);
assert.deepEqual(agregarExtra(["a4"], "A"), ["a4", "a7"]);
assert.deepEqual(agregarExtra(["a4", "a7"], "A"), ["a4", "a7"]);
assert.deepEqual(quitarExtra(["a4", "a7"], "a4"), ["a7"]);
assert.deepEqual(quitarExtra(["a7"], "a1"), ["a7"], "un ejercicio base no sale de esta lista");
const antes = ["a4"];
assert.notEqual(agregarExtra(antes, "A"), antes);
assert.deepEqual(antes, ["a4"], "no muta la lista");

assert.deepEqual(elegirCuantos("C", 0), []);
assert.deepEqual(elegirCuantos("C", 1), ["c6"]);
assert.deepEqual(elegirCuantos("C", 2), ["c6", "c10"]);
assert.deepEqual(elegirCuantos("C", 9), ["c6", "c10"]);
assert.deepEqual(ponerExtra([], "C", "c10"), ["c10"]);
assert.deepEqual(ponerExtra(["c10"], "C", "c10"), ["c10"]);
assert.deepEqual(ponerExtra(["c6"], "C", "c1"), ["c6"], "un ejercicio de la rutina no entra como extra");
assert.deepEqual(quitarExtra(elegirCuantos("A", 2), "a4"), ["a7"]);

console.log("extras ok", ["A", "B", "C"].map((id) => id + ":" + extrasDelDia(id).map((e) => e.n).join("+")).join(" · "));
