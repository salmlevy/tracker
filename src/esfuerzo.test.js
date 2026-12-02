import assert from "node:assert/strict";
import { OPCION_NORMAL, OPCION_SI, PREGUNTA_EMPUJE, aplicarEmpuje, empujePendiente } from "./esfuerzo.js";
import { pasoSiguiente } from "./progresion.js";

const press = { id: "a1", step: 5, rng: [8, 12], type: "weight" };
const base = [{ w: 130, r: 10 }, { w: 130, r: 10 }, { w: 130, r: 10 }];
const snap = JSON.stringify(base);

assert.equal(PREGUNTA_EMPUJE, "¿Hoy quieres empujarle un poco más?");
assert.equal(OPCION_SI, "Sí");
assert.equal(OPCION_NORMAL, "Hoy normal");

const quieto = aplicarEmpuje(base, press, { si: false });
assert.deepEqual(quieto, base);
assert.equal(JSON.stringify(base), snap);

const reps = aplicarEmpuje(base, press, { si: true });
assert.deepEqual(reps, [{ w: 130, r: 11 }, { w: 130, r: 11 }, { w: 130, r: 11 }]);
assert.equal(JSON.stringify(base), snap, "no toca la serie de origen");

const alTope = [{ w: 130, r: 12 }, { w: 130, r: 12 }];
const peso = aplicarEmpuje(alTope, press, { si: true, serieExtra: false });
assert.deepEqual(peso, [{ w: 135, r: 12 }, { w: 135, r: 12 }]);
const extra = aplicarEmpuje(alTope, press, { si: true, serieExtra: true });
assert.equal(extra.length, 3);
assert.equal(extra[2].w, 130);
assert.ok(extra.length <= 4);

const cuatro = [{ w: 100, r: 12 }, { w: 100, r: 12 }, { w: 100, r: 12 }, { w: 100, r: 12 }];
const sinQuinta = aplicarEmpuje(cuatro, press, { si: true, serieExtra: true });
assert.equal(sinQuinta.length, 4);
assert.equal(sinQuinta[0].w, 105);

const warm = aplicarEmpuje([{ w: 0, r: 20 }], { id: "h4", warm: true, type: "time", rng: [20, 20] }, { si: true });
assert.deepEqual(warm, [{ w: 0, r: 20 }]);

/* Si hoy empuja y completa 11, la siguiente sube desde 11.
   Si completa las 10 de siempre, la siguiente sube desde 10.
   La pregunta no queda pegada. */
const hechoConEmpuje = reps[0];
assert.deepEqual(pasoSiguiente(hechoConEmpuje.w, hechoConEmpuje.r, { lo: 8, hi: 12, step: 5 }), { w: 130, r: 12 });
assert.deepEqual(pasoSiguiente(130, 10, { lo: 8, hi: 12, step: 5 }), { w: 130, r: 11 });
assert.equal(pasoSiguiente.length <= 3, true);

const raro = aplicarEmpuje([{ w: 132.5, r: 12 }], { step: 5, rng: [8, 12], type: "weight" }, { si: true });
assert.equal(raro[0].w % 5, 0);
assert.equal(Number.isInteger(raro[0].w), true);

const hecho = (day, empuje, date) => ({
  date,
  day,
  empuje,
  logs: { a1: { v: "main", sets: [{ w: 100, r: 8, done: true }] } },
});
const marca = [hecho("A", true, "2026-11-01"), hecho("A", false, "2026-11-20")];
const copia = JSON.stringify(marca);
assert.equal(empujePendiente([], "A"), false);
assert.equal(empujePendiente(marca, "A"), false);
assert.equal(empujePendiente([hecho("A", true, "2026-11-20"), hecho("B", false, "2026-11-21")], "A"), true);
assert.equal(empujePendiente([hecho("A", true, "2026-11-20")], "B"), false);
assert.equal(empujePendiente([{ date: "2026-11-20", day: "A", empuje: true, logs: {} }], "A"), false);
assert.equal(JSON.stringify(marca), copia);

console.log("esfuerzo ok");
