import assert from "node:assert/strict";
import { DAYS } from "./dias.js";
import { rehabEx } from "./hombro.js";
import { diaUnico } from "./rutina.js";
import { aplicarSesionAlPlan, fuenteTrasSesion, pasoSiguiente, planDeRampa, textoSiguiente, topeReps } from "./progresion.js";

const opt = { lo: 8, hi: 12, step: 5, type: "weight" };
assert.deepEqual(pasoSiguiente(130, 12, opt), { w: 135, r: 8 });
assert.deepEqual(pasoSiguiente(130, 10, opt), { w: 130, r: 11 });
assert.deepEqual(pasoSiguiente(130, 6, opt), { w: 130, r: 6 });
assert.deepEqual(pasoSiguiente(132.3, 10, { lo: 8, hi: 12, step: 15, type: "weight" }), { w: 132.3, r: 11 });
assert.deepEqual(pasoSiguiente(132.3, 12, { lo: 8, hi: 12, step: 15, type: "weight" }), { w: 150, r: 8 });
let w = 100;
let r = 8;
const subidas = [];
for (let i = 0; i < 6; i++) {
  const n = pasoSiguiente(w, r, opt);
  subidas.push(n);
  w = n.w;
  r = n.r;
}
assert.deepEqual(subidas, [
  { w: 100, r: 9 },
  { w: 100, r: 10 },
  { w: 100, r: 11 },
  { w: 100, r: 12 },
  { w: 105, r: 8 },
  { w: 105, r: 9 },
]);
assert.equal(textoSiguiente([[130, 10]], { w: 130, r: 11 }), "siguiente: +1 rep");
assert.equal(textoSiguiente([[130, 12]], { w: 135, r: 8 }), "siguiente: sube peso");
assert.equal(textoSiguiente([[130, 6]], { w: 130, r: 6 }), "");
assert.deepEqual(pasoSiguiente(40, 10, { lo: 6, hi: 10, step: 5, type: "assist" }), { w: 35, r: 6 });
assert.equal(textoSiguiente([[40, 10]], { w: 35, r: 6 }), "siguiente: baja ayuda");
assert.equal(textoSiguiente([[31.8, 6]], { w: 0, r: 7 }, "band", 8), "siguiente: +1 rep");
assert.equal(textoSiguiente([[0, 8]], { w: 0, r: 8 }, "band", 8), "siguiente: banda más ligera");

const faltan = [];
for (const day of Object.values(DAYS)) {
  for (const ex of day.ex) if (!ex.alt || !ex.alt.n) faltan.push(ex.id);
}
for (const ex of Object.values(rehabEx())) if (!ex.alt || !ex.alt.n) faltan.push(ex.id);
assert.deepEqual(faltan, []);

const curl = { id: "c2", type: "weight", rng: [12, 15], step: 2.5 };
assert.equal(topeReps(curl), 15);
const guardadas = [[40, 12], [45, 12], [50, 15]];
const copia = JSON.stringify(guardadas);
assert.deepEqual(planDeRampa(guardadas, curl), [[52.5, 12], [52.5, 12], [52.5, 12]]);
assert.equal(JSON.stringify(guardadas), copia, "no reescribe la sesión guardada");
const suave = [[40, 10], [50, 10]];
assert.deepEqual(planDeRampa(suave, { type: "weight", rng: [8, 12], step: 5 }), [[50, 11], [50, 11]]);
const fallo = [[40, 10, 1], [45, 8, 1]];
const porFallo = fuenteTrasSesion(fallo, curl);
assert.equal(porFallo.motivo, "fallo");
assert.equal(porFallo.crecer, false);
assert.deepEqual(porFallo.filas, [[40, 10], [45, 8]]);
assert.equal(JSON.stringify(fallo), JSON.stringify([[40, 10, 1], [45, 8, 1]]));
const aj = aplicarSesionAlPlan([[40, 10], [45, 8]], fallo, curl, "grow");
assert.equal(aj.hold, true);
assert.equal(aj.cambio, true);
assert.deepEqual(aj.fuente, [[40, 10], [45, 8]]);
assert.equal(aplicarSesionAlPlan([[40, 12], [40, 12]], [[40, 12, 0], [40, 12, 0]], curl, "grow").cambio, false);
assert.equal(fuenteTrasSesion([[0, 20, 1], [0, 15, 0]], { type: "time", rng: [20, 40] }).motivo, "fallo");

for (const dayId of ["A", "B", "C"]) {
  for (const ex of diaUnico(dayId).ex) {
    if (ex.warm || ex.type === "time" || ex.type === "body" || ex.type === "band" || ex.type === "assist") continue;
    assert.equal(topeReps(ex) >= (Number(ex.rng[0]) || 0), true, ex.id + " sin tope");
  }
}
assert.deepEqual(pasoSiguiente(50, topeReps(curl), { lo: 12, hi: topeReps(curl), step: 2.5, type: "weight" }), { w: 52.5, r: 12 });
assert.deepEqual(pasoSiguiente(50, 8, { lo: 12, hi: 15, step: 2.5, type: "weight" }), { w: 50, r: 8 });

console.log("progresion ok");
