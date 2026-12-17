import assert from "node:assert/strict";
import { DAYS } from "./dias.js";
import { diaUnico } from "./rutina.js";
import { aclaracionExtremidad } from "./lado.js";

const de = (day, id) => diaUnico(day).ex.find((e) => e.id === id);

assert.match(aclaracionExtremidad(de("C", "c15")), /De cada lado/);
assert.match(aclaracionExtremidad(de("C", "c15")), /tiempo es de cada lado/);
assert.match(aclaracionExtremidad(de("C", "c12")), /De cada lado/);
assert.match(aclaracionExtremidad(de("C", "c12")), /peso y las reps/);
assert.match(aclaracionExtremidad(de("C", "c13")), /reps son de cada lado/);
assert.match(aclaracionExtremidad(de("C", "c1")), /dos lados/);
assert.match(aclaracionExtremidad(de("C", "c2")), /dos lados/);
assert.match(aclaracionExtremidad(de("A", "a3")), /De cada lado/);
assert.match(aclaracionExtremidad(de("A", "a1")), /dos lados/);
assert.match(aclaracionExtremidad(de("A", "wRotE")), /tiempo es de cada lado/);
assert.match(aclaracionExtremidad(DAYS.C.ex.find((e) => e.id === "c9")), /no de cada lado/);
assert.match(aclaracionExtremidad(de("C", "wC1")), /no de cada lado/);

for (const dayId of ["A", "B", "C"]) {
  for (const ex of diaUnico(dayId).ex) {
    const texto = aclaracionExtremidad(ex);
    assert.equal(texto.length > 0, true, ex.id);
    assert.equal(/cada lado|dos lados/.test(texto), true, ex.id + " " + texto);
  }
}

console.log("lado ok");
