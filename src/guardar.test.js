import assert from "node:assert/strict";
import { anexarSesion, cacheCon, fusionarDatos, fusionarHistorial, HIST_KEY, TROTE_KEY, leerLocal, payloadEstado, escribirLocal } from "./guardar.js";
import { diasDesdeEjercicio, fechaUltimoHecho, historialReal } from "./planDia.js";
import { aplicarHuecoAlPlan, frenoPorHueco } from "./pausa.js";
import { pasoSiguiente } from "./progresion.js";

const ex = { id: "b1", step: 5, rng: [8, 12], type: "weight", u: "lb" };

function pull(date, w, r) {
  return {
    date,
    savedAt: date + "T18:00:00.000Z",
    day: "B",
    logs: {
      b1: {
        v: "main",
        sets: [
          { w, r, f: true, done: true },
          { w, r, f: true, done: true },
          { w, r, f: true, done: true },
        ],
      },
    },
  };
}

const mem = new Map();
const storage = {
  setItem: (k, v) => mem.set(k, String(v)),
  getItem: (k) => (mem.has(k) ? mem.get(k) : null),
};

let hist = [];
const primera = pull("2026-11-01", 100, 10);
({ hist } = anexarSesion(hist, primera));
escribirLocal(storage, HIST_KEY, hist);
assert.equal(leerLocal(storage, HIST_KEY).length, 1);
assert.equal(leerLocal(storage, HIST_KEY)[0].day, "B");
assert.equal(leerLocal(storage, HIST_KEY)[0].logs.b1.sets[0].w, 100);
assert.equal(leerLocal(storage, HIST_KEY)[0].logs.b1.sets[0].r, 10);

const segunda = anexarSesion(hist, pull("2026-12-01", 105, 8));
assert.equal(segunda.duplicada, false);
assert.equal(segunda.hist.length, 2);
assert.equal(segunda.hist[0].date, "2026-11-01");
assert.equal(segunda.hist[0].logs.b1.sets[0].w, 100);
assert.equal(segunda.hist[1].logs.b1.sets[0].w, 105);
hist = segunda.hist;

const mismosNumeros = anexarSesion(hist, pull("2026-12-10", 100, 10));
assert.equal(mismosNumeros.duplicada, false, "otra fecha con los mismos pesos sí entra");
assert.equal(mismosNumeros.hist.length, 3);
assert.equal(mismosNumeros.hist[0].date, "2026-11-01");
hist = mismosNumeros.hist;

const repetida = anexarSesion(hist, pull("2026-12-10", 100, 10));
assert.equal(repetida.duplicada, true);
assert.equal(repetida.hist.length, 3);
assert.equal(repetida.hist[0].logs.b1.sets[0].w, 100);

const trote = { runs: [{ id: "r1", date: "2026-12-02", min: 20 }], weeks: { "2026-12-01": { res: { p: { nota: "trote" } } } } };
const payload = payloadEstado("simon", cacheCon(cacheCon({}, HIST_KEY, hist), TROTE_KEY, trote), "2026-12-16T12:00:00.000Z");
assert.equal(payload.usuario, "simon");
assert.equal(payload.actualizado, "2026-12-16T12:00:00.000Z");
const enNube = JSON.parse(payload.datos[HIST_KEY]);
assert.equal(enNube.length, 3);
assert.equal(enNube[0].date, "2026-11-01");
assert.equal(enNube[1].date, "2026-12-01");
assert.equal(enNube[2].date, "2026-12-10");
assert.equal(enNube[1].logs.b1.sets[0].w, 105);
assert.equal(JSON.parse(payload.datos[TROTE_KEY]).runs[0].id, "r1");

assert.equal(historialReal(hist).length, 3);
assert.equal(fechaUltimoHecho(hist, "B", "b1", "main"), "2026-12-10");
assert.equal(diasDesdeEjercicio(hist, "B", "b1", "main", "2026-12-16"), 6);
const sube = pasoSiguiente(100, 12, { lo: 8, hi: 12, step: 5, type: "weight" });
assert.ok(sube.w > 100, "sin hueco la doble progresión sube el peso");
assert.equal(frenoPorHueco(6), null);
assert.equal(aplicarHuecoAlPlan([{ w: 100, r: 12 }], ex, 6, false), null);

/* Push reciente, Pull de hace más de tres semanas. La propuesta de Pull no sube. */
const hueco = [
  pull("2026-11-01", 100, 12),
  {
    date: "2026-12-14",
    savedAt: "2026-12-14T18:00:00.000Z",
    day: "A",
    logs: { a1: { v: "main", sets: [{ w: 80, r: 10, done: true }] } },
  },
];
assert.equal(historialReal(hueco).length, 2);
assert.equal(fechaUltimoHecho(hueco, "B", "b1", "main"), "2026-11-01");
const dias = diasDesdeEjercicio(hueco, "B", "b1", "main", "2026-12-16");
assert.ok(dias >= 21, "varias semanas " + dias);
const base = [{ w: 100, r: 12 }, { w: 100, r: 12 }, { w: 100, r: 12 }];
const suave = aplicarHuecoAlPlan(base, ex, dias, false);
assert.ok(suave.every((s) => s.w < 100 && s.w > 0), "baja un poco " + suave[0].w);
assert.equal(suave[0].r, 12);
assert.ok(suave[0].w < sube.w);

const mantener = aplicarHuecoAlPlan(base, ex, 16, false);
assert.equal(mantener[0].w, 100);
assert.equal(mantener[0].r, 12);

const nube = { [HIST_KEY]: JSON.stringify([hueco[0]]), [TROTE_KEY]: JSON.stringify({ runs: [{ id: "r1", date: "2026-12-02" }], weeks: {} }) };
const local = { [HIST_KEY]: JSON.stringify(hueco), [TROTE_KEY]: JSON.stringify({ runs: [{ id: "r2", date: "2026-12-09" }], weeks: {} }) };
const fusion = fusionarDatos(nube, local);
const ambos = JSON.parse(fusion[HIST_KEY]);
assert.equal(ambos.length, 2);
assert.equal(ambos[0].date, "2026-11-01");
assert.equal(ambos[1].day, "A");
const runs = JSON.parse(fusion[TROTE_KEY]).runs.map((r) => r.id).sort();
assert.deepEqual(runs, ["r1", "r2"]);
assert.equal(fusionarHistorial(nube[HIST_KEY], null).length, 1);

console.log("guardar ok");
