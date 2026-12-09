import assert from "node:assert/strict";
import { DAYS } from "./dias.js";
import { MODOS, dayForModo } from "./modo.js";
import { diaDeSesion } from "./escala.js";
import { rehabEx } from "./hombro.js";
import { CLIPS_CDN, previewSrc } from "./clips.js";
import {
  MODOS_RETIRADOS, catalogoHistorial, diaUnico, esIsometrico, minutosDe, sesionLegible, tieneCargaAxial,
} from "./rutina.js";

assert.deepEqual(MODOS_RETIRADOS, ["relajado", "normal", "intermedio", "espartano"]);

for (const id of ["A", "B", "C"]) {
  const day = diaUnico(id);
  assert.equal(day.modo, null, id + " ya no trae modo");
  assert.equal(day.molestia, false);
  assert.equal(day.rutina, "unica");
  assert.equal(day.secs[0].t, "Calentamiento");
  const warm = day.ex.filter((e) => e.warm);
  assert.ok(warm.length >= 3, id);
  warm.forEach((e) => {
    assert.equal(esIsometrico(e), true, e.n);
    assert.equal(tieneCargaAxial(e), false, e.n);
    assert.ok(e.alt && e.alt.n, e.id + " se puede cambiar solo ese");
    assert.equal(tieneCargaAxial({ n: e.alt.n, cues: e.alt.cues }), false, e.alt.n);
  });
  day.ex.forEach((e) => assert.equal(tieneCargaAxial(e), false, e.id));
  day.ex.forEach((e) => assert.ok(e.nSets >= 2, e.id + " no puede quedar en una sola serie"));
  const ids = day.ex.map((e) => e.id);
  assert.equal(new Set(ids).size, ids.length, id + " sin repetidos");
  assert.equal(ids.some((x) => /r$/.test(x) && x !== "wEsc" && !x.startsWith("w")), false);
  assert.equal(ids.includes("a1r") || ids.includes("b1r") || ids.includes("a5r"), false);
  const min = minutosDe(day);
  assert.ok(min.calentamiento >= 8 && min.calentamiento <= 10, id + " calentamiento " + min.calentamiento);
  assert.ok(min.trabajo >= 48 && min.trabajo <= 54, id + " trabajo " + min.trabajo);
  assert.ok(min.total >= 56 && min.total <= 64, id + " total " + min.total);
  day.ex.filter((e) => e.warm).forEach((e) => {
    const src = previewSrc(e, "main");
    const alt = previewSrc(e, "alt");
    assert.ok(src && /\.gif/.test(src), e.id + " sin gif de calentamiento");
    assert.ok(alt && alt !== src, e.id + " la variante queda sin gif");
    assert.equal(/dumbbell-side-lying|cable-rear-delt-row-with-rope/.test(src), false, e.id);
  });
}
assert.equal(previewSrc(diaUnico("A").ex.find((e) => e.id === "wA1"), "main"), CLIPS_CDN + "pectorals/isometric-chest-squeeze.gif");
assert.equal(previewSrc(diaUnico("C").ex.find((e) => e.id === "wC1"), "main"), CLIPS_CDN + "glutes/low-glute-bridge-on-floor.gif");
assert.equal(previewSrc(diaUnico("A").ex.find((e) => e.id === "h4"), "main"), "/previews/h4.gif");

assert.equal(diaUnico("A").ex.some((e) => e.id === "a1"), true);
assert.equal(diaUnico("A").ex.some((e) => e.id === "a2"), true);
assert.equal(diaUnico("B").ex.some((e) => e.id === "b5"), true);
assert.equal(diaUnico("C").ex.some((e) => e.id === "c1"), true);
assert.equal(diaUnico("C").ex.some((e) => e.id === "c8"), true);
assert.equal(diaUnico("C").ex.some((e) => e.id === "c12"), true);

/* Sesiones viejas de modo o de dolor siguen leyéndose. No se reescriben. */
const vieja = {
  date: "2026-10-14T18:00:00",
  day: "A",
  energy: "espartano",
  hombro: { dolor: true, intensidad: 3, semana: 1 },
  logs: {
    a1r: { v: "main", sets: [{ w: 105, r: 10, done: true }] },
    h4: { v: "main", sets: [{ w: 0, r: 10, done: true }] },
    a1: { v: "main", sets: [{ w: 155, r: 8, done: true }] },
  },
};
const copia = JSON.stringify(vieja);
const legible = sesionLegible(vieja);
assert.equal(legible.ok, true);
assert.deepEqual(legible.faltan, []);
assert.equal(JSON.stringify(vieja), copia);
assert.equal(catalogoHistorial().a1r.n.includes("Chest"), true);
assert.equal(catalogoHistorial().h5.n.includes("Face"), true);

/* El catálogo y los modos viejos siguen en el código para el historial,
   pero la rutina de hoy no sale de ellos. */
assert.equal(DAYS.A.ex.length > diaUnico("A").ex.filter((e) => !e.warm).length, true);
assert.ok(MODOS.includes("relajado"));
assert.notEqual(dayForModo(DAYS.A, "A", "relajado").ex.map((e) => e.id).join(), diaUnico("A").ex.map((e) => e.id).join());
const dolor = diaDeSesion("A", "relajado", { molestia: true, semana: 1 });
assert.ok(dolor.ex.some((e) => e.id === "a1r"));
assert.equal(diaUnico("A").ex.some((e) => e.id === "a1r"), false);
assert.ok(rehabEx().a1r);

console.log("rutina ok", ["A", "B", "C"].map((id) => {
  const m = minutosDe(diaUnico(id));
  return id + " " + m.calentamiento + "+" + m.trabajo + "=" + m.total;
}).join(" · "));
