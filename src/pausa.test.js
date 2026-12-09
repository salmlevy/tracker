import assert from "node:assert/strict";
import { aplicarPausa, esReducida, estadoPausa, histParaProgresion, marcaPausa, planPausa, seriesBase } from "./pausa.js";
import { pasoSiguiente } from "./progresion.js";

const press = { id: "a1", step: 5, rng: [8, 12], type: "weight" };

function ses(date, w, extra) {
  return {
    date,
    day: "A",
    logs: { a1: { v: "main", sets: [{ w, r: 10, done: true }, { w, r: 10, done: true }] } },
    ...(extra || {}),
  };
}

assert.equal(planPausa(6), null);
assert.deepEqual(planPausa(7).pasos, [0.88]);
assert.deepEqual(planPausa(14).pasos, [0.88]);
assert.equal(planPausa(7).tramo, "semana");
assert.ok(planPausa(15).pasos[0] >= 0.75 && planPausa(15).pasos[0] <= 0.8);
assert.equal(planPausa(15).pasos.length >= 2 && planPausa(15).pasos.length <= 4, true);
assert.equal(planPausa(28).pasos[planPausa(28).pasos.length - 1], 1);
assert.ok(planPausa(29).pasos[0] <= 0.7);
assert.ok(planPausa(40).pasos.length >= 5);
assert.ok(planPausa(60).pasos[0] < planPausa(40).pasos[0]);
assert.equal(planPausa(60).pasos[planPausa(60).pasos.length - 1], 1);

const corta = [ses("2026-11-27", 100)];
assert.equal(estadoPausa(corta, "2026-11-30").activo, false);
assert.equal(estadoPausa(corta, "2026-11-30").gapDays, 3);

const semana = [ses("2026-11-20", 100)];
const snap = JSON.stringify(semana);
const e7 = estadoPausa(semana, "2026-11-30");
assert.equal(JSON.stringify(semana), snap);
assert.equal(e7.activo, true);
assert.equal(e7.tramo, "semana");
assert.equal(e7.paso, 0);
assert.equal(e7.pct, 0.88);
assert.equal(e7.gapDays, 10);
assert.match(e7.cuerpo, /marcas siguen guardadas/);
assert.equal(/culpa|castig|perdiste|fallaste/i.test(e7.titulo + e7.cuerpo), false);
const baja = aplicarPausa(seriesBase(semana, "a1", "main", e7.baselineDate), press, e7.pct);
assert.equal(baja[0].w % 5, 0);
assert.ok(baja[0].w < 100 && baja[0].w >= 85, "10 a 15% " + baja[0].w);
assert.equal(baja[0].r, 10);

const vuelta = ses("2026-11-30", baja[0].w, { pausa: marcaPausa(e7) });
assert.equal(esReducida(vuelta), true);
const hist2 = [semana[0], vuelta];
const despues = estadoPausa(hist2, "2026-12-02");
assert.equal(despues.activo, false, "la siguiente ya es normal");
const paraProg = histParaProgresion(hist2);
assert.equal(paraProg.length, 1);
assert.equal(paraProg[0].logs.a1.sets[0].w, 100);
assert.equal(hist2.length, 2, "el historial completo sigue");
assert.deepEqual(pasoSiguiente(100, 10, { lo: 8, hi: 12, step: 5 }), { w: 100, r: 11 });

const quince = [ses("2026-11-01", 200)];
const e20 = estadoPausa(quince, "2026-11-21");
assert.equal(e20.gapDays, 20);
assert.equal(e20.tramo, "quincena");
assert.equal(e20.paso, 0);
const p20 = aplicarPausa([{ w: 200, r: 12 }], press, e20.pct);
assert.ok(p20[0].w <= 160 && p20[0].w >= 150, "20 a 25% " + p20[0].w);
assert.equal(p20[0].w % 5, 0);

let cadena = quince.slice();
let hoy = "2026-11-21";
const vistos = [];
for (let n = 0; n < 4; n++) {
  const est = estadoPausa(cadena, hoy);
  assert.equal(est.activo, true, "paso " + n);
  assert.equal(est.paso, n);
  vistos.push(est.pct);
  const peso = aplicarPausa(seriesBase(cadena, "a1", "main", est.baselineDate), press, est.pct)[0].w;
  cadena = cadena.concat([ses(hoy, peso, { pausa: marcaPausa(est) })]);
  const [y, m, d] = hoy.split("-").map(Number);
  hoy = new Date(Date.UTC(y, m - 1, d + 2)).toISOString().slice(0, 10);
}
assert.deepEqual(vistos, planPausa(20).pasos);
assert.ok(vistos[vistos.length - 1] > vistos[0]);
const ya = estadoPausa(cadena, hoy);
/* La sesión que vuelve al mismo peso y a las mismas reps que la base
   es una copia y no alarga el historial. El tramo queda en el 100%. */
assert.equal(ya.pct, 1);
assert.equal(histParaProgresion(cadena).some((s) => esReducida(s)), false);
assert.ok(histParaProgresion(cadena).length < cadena.length);
assert.equal(seriesBase(cadena, "a1", "main", ya.baselineDate || "2026-11-01")[0].w, 200);

const largo = [ses("2026-10-01", 150)];
const e40 = estadoPausa(largo, "2026-11-20");
assert.equal(e40.gapDays, 50);
assert.equal(e40.tramo, "largo");
assert.ok(e40.pasos.length >= 5 && e40.pasos.length <= 8);
assert.ok(e40.pct <= 0.7);
assert.match(e40.cuerpo, /marcas siguen/);
const suave = aplicarPausa([{ w: 150, r: 10 }], press, e40.pct);
assert.equal(suave[0].w % 5, 0);
assert.ok(suave[0].w <= 105);
const ayuda = aplicarPausa([{ w: 40, r: 8 }], { type: "assist", step: 5, rng: [6, 10] }, 0.7);
assert.ok(ayuda[0].w > 40);
assert.equal(ayuda[0].w % 5, 0);
const raro = aplicarPausa([{ w: 132.3, r: 11 }], { step: 15, type: "weight" }, 0.88);
assert.equal(raro[0].w % 15, 0);
assert.equal(String(raro[0].w).includes("."), false);

/* Una sesión vieja, sin marca de pausa, no se esconde aunque haya habido hueco. */
const vieja = [ses("2026-09-01", 180), ses("2026-09-20", 185)];
assert.equal(histParaProgresion(vieja).length, 2);
assert.equal(estadoPausa(vieja, "2026-09-22").activo, false);

const copia = JSON.stringify(vieja);
estadoPausa(vieja, "2026-11-30");
histParaProgresion(vieja);
assert.equal(JSON.stringify(vieja), copia);

console.log("pausa ok");
