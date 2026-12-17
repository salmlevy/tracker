import assert from "node:assert/strict";
import {
  activeType, afterCompleteOpenIds, altPrevSets, applyVuelta, firstPendingExId, fmtClock, isKeyboardChromeOpen, stopVuelta,
  keyboardInsetPx, lastOptFor, nextSessionExId, notaEspacioMueveCursor, noteDockGap, noteFixedBox, noteNearScroll, noteScrollDelta, shouldDockNote,
  optLabel, padPlan, referenciaHref, resolveOpt, sessionExIds, TAB_BAR_H, viewEx, viewportKeyboardPx, vueltaHeldSec, youtubeHref,
} from "./exTools.js";

function checkClock() {
  assert.equal(fmtClock(0), "0:00");
  assert.equal(fmtClock(1000), "0:01");
  assert.equal(fmtClock(59000), "0:59");
  assert.equal(fmtClock(60000), "1:00");
  assert.equal(fmtClock(125000), "2:05");
  assert.equal(fmtClock(-5), "0:00");
}

function checkVuelta() {
  const t0 = 1_000_000;
  const start = applyVuelta(null, t0);
  assert.deepEqual(start, { startedAt: t0, phase: "work", phaseAt: t0 });

  const rest = applyVuelta(start, t0 + 45_000);
  assert.equal(rest.startedAt, t0, "clock keeps the original start");
  assert.equal(rest.phase, "rest");
  assert.equal(rest.phaseAt, t0 + 45_000);

  const work2 = applyVuelta(rest, t0 + 90_000);
  assert.equal(work2.startedAt, t0, "still the same continuous clock");
  assert.equal(work2.phase, "work");
  assert.equal(work2.phaseAt, t0 + 90_000);

  const rest2 = applyVuelta(work2, t0 + 140_000);
  assert.equal(rest2.phase, "rest");
  assert.equal(rest2.startedAt, t0);

  assert.equal(vueltaHeldSec(null, t0), null);
  assert.equal(vueltaHeldSec(start, t0 + 45_400), 45, "ending a work lap returns the seconds held");
  assert.equal(vueltaHeldSec(rest, t0 + 90_000), null, "ending rest does not mark a set");
  assert.equal(vueltaHeldSec(start, t0 + 400), null, "under a second is not a set");

  const done = stopVuelta(work2, t0 + 150_000);
  assert.equal(done.stopped, true);
  assert.equal(done.stoppedAt, t0 + 150_000);
  assert.equal(done.startedAt, t0);
  assert.equal(applyVuelta(done, t0 + 160_000), done, "a finished clock stays stopped");
  assert.equal(vueltaHeldSec(done, t0 + 160_000), null);
  assert.equal(stopVuelta(done, t0 + 170_000), done);
  assert.equal(stopVuelta(null, t0), null);
}

function checkOpt() {
  const ex = {
    id: "c10",
    opts: [{ id: "flat", n: "Plana" }, { id: "dec10", n: "Declive ~10°" }],
    optDefault: "dec10",
  };
  assert.equal(resolveOpt(null, null, ex), "dec10");
  assert.equal(resolveOpt("flat", "dec10", ex), "flat");
  assert.equal(resolveOpt(null, "flat", ex), "flat");
  assert.equal(resolveOpt("nope", "flat", ex), "flat");
  assert.equal(optLabel(ex, "dec10"), "Declive ~10°");
  assert.equal(optLabel(ex, "flat"), "Plana");

  const hist = [
    { day: "C", logs: { c10: { v: "main", opt: "flat", sets: [] } } },
  ];
  assert.equal(lastOptFor(hist, "C", ex, "main"), "flat");
  assert.equal(lastOptFor([], "C", ex, "main"), null);
  assert.equal(lastOptFor(hist, "A", ex, "main"), null);
}

function checkNoteDock() {
  assert.equal(noteDockGap(280, 67), 8, "keyboard up: dock just above keys, footer hidden");
  assert.equal(noteDockGap(0, 67, true), 8, "note focused in PWA shrink: same dock, tabs hidden");
  assert.equal(noteDockGap(0, 67), 75, "keyboard down: clear the 67px tab bar + 8px gap");
  assert.equal(noteDockGap(0), TAB_BAR_H + 8, "default tab height");
}

function checkViewportKeyboard() {
  assert.equal(viewportKeyboardPx(844, { height: 844, offsetTop: 0 }), 0, "no keys");
  assert.equal(viewportKeyboardPx(844, { height: 500, offsetTop: 0 }), 344, "Safari: layout stays, visual shrinks");
  assert.equal(viewportKeyboardPx(844, { height: 500, offsetTop: 40 }), 304, "subtract offsetTop");
  assert.equal(viewportKeyboardPx(500, { height: 500, offsetTop: 0 }), 0, "iOS PWA: innerHeight already shrunk");
  assert.equal(viewportKeyboardPx(844, null), 0);
  assert.equal(isKeyboardChromeOpen(0, false), false);
  assert.equal(isKeyboardChromeOpen(0, true), true, "note focus hides footer even when kb px is 0");
  assert.equal(isKeyboardChromeOpen(280, false), false, "weight keyboard does not open note chrome");
  assert.equal(isKeyboardChromeOpen(280, true), true);
  assert.equal(shouldDockNote(false, 344), false, "weight/reps never docks the note");
  assert.equal(shouldDockNote(true, 0), false, "no keyboard: note stays in the card");
  assert.equal(shouldDockNote(true, 40), false);
  assert.equal(shouldDockNote(true, 41), true);
  assert.equal(shouldDockNote(true, 344), true);
}

function checkNoteScroll() {
  const box = { top: 0, bottom: 500 };
  assert.equal(noteScrollDelta({ top: 400, bottom: 480, height: 80 }, box, 80, 8), 0, "already in the band");
  assert.equal(noteScrollDelta({ top: 430, bottom: 510, height: 80 }, box, 80, 8), 18, "too low: scroll down");
  assert.equal(noteScrollDelta({ top: 40, bottom: 120, height: 80 }, box, 80, 8), -48, "under header: scroll up");
  assert.equal(noteScrollDelta({ top: 0, bottom: 500, height: 500 }, box, 80, 8), 8, "taller than the band: pin bottom so it grows up");
  assert.equal(noteScrollDelta({ top: 200, bottom: 280, height: 80 }, box, 80, 8, true), -212, "keyboard up: pull the note down onto the dock");
  assert.equal(noteScrollDelta({ top: 300, bottom: 500, height: 200 }, box, 80, 8, true), 8, "keyboard up: extra lines push the bottom — scroll so it grows up");
}

function checkSessionAdvance() {
  const pull = {
    secs: [
      { ids: ["b1"] },
      { ids: ["b2", "b3", "b4"] },
      { ids: ["b10", "b5"] },
      { ids: ["b6", "b7", "b8"] },
      { ids: ["b9", "b11"] },
    ],
  };
  const ids = sessionExIds(pull);
  assert.deepEqual(ids, ["b1", "b2", "b3", "b4", "b10", "b5", "b6", "b7", "b8", "b9", "b11"]);
  assert.equal(nextSessionExId(ids, "b4"), "b10", "Pull order uses sections, not catalog (b5)");
  assert.equal(nextSessionExId(ids, "b11"), null, "last exercise has no next");
  assert.deepEqual(afterCompleteOpenIds({ b4: true, a1: true }, "b4", ids), { b10: true });
  assert.deepEqual(afterCompleteOpenIds({ b11: true }, "b11", ids), {});
  const legs = { secs: [{ ids: ["c1", "c2"] }, { ids: ["c4", "c11", "c5"] }, { ids: ["c7", "c12", "c9", "c10"] }] };
  assert.equal(nextSessionExId(sessionExIds(legs), "c4"), "c11");
  assert.equal(nextSessionExId(sessionExIds(legs), "c10"), null);
  const legIds = sessionExIds(legs);
  const hizo = new Set(["c1", "c2", "c11"]);
  assert.equal(nextSessionExId(legIds, "c4", (id) => !hizo.has(id)), "c5", "después del salto abre el que no empezó");
  assert.equal(nextSessionExId(legIds, "c4"), "c11", "sin predicado sigue el orden");
  const faltaSoloC2 = new Set(legIds.filter((id) => id !== "c2"));
  assert.equal(nextSessionExId(legIds, "c10", (id) => !faltaSoloC2.has(id)), "c2", "si el pendiente quedó atrás, vuelve a ese");
  assert.equal(nextSessionExId(legIds, "c10", () => false), null);
  assert.deepEqual(afterCompleteOpenIds({}, "c4", legIds, (id) => !hizo.has(id)), { c5: true });
  assert.equal(notaEspacioMueveCursor("insertText", " "), true);
  assert.equal(notaEspacioMueveCursor("insertText", "\u00a0"), true);
  assert.equal(notaEspacioMueveCursor("insertText", "a"), false);
  assert.equal(notaEspacioMueveCursor("insertLineBreak", " "), false);
  assert.equal(firstPendingExId(legIds, (id) => id === "c1"), "c2");
  assert.equal(firstPendingExId(legIds, () => false), "c1");
  assert.equal(firstPendingExId(legIds, () => true), "c10", "all done: reopen the last");
  assert.equal(firstPendingExId([], () => false), null);
}

function checkKeyboardBox() {
  const safari = {
    innerHeight: 844,
    layoutHeight: 844,
    vv: { height: 500, offsetTop: 0 },
    focused: true,
    useFallback: false,
    fieldHeight: 64,
    headH: 0,
  };
  assert.equal(keyboardInsetPx(safari), 344, "Safari shrinks visualViewport");
  const safariBox = noteFixedBox(safari);
  assert.ok(safariBox.top + safariBox.height <= 500, "field sits above the Safari keyboard");

  const pwa = {
    innerHeight: 844,
    layoutHeight: 844,
    vv: { height: 844, offsetTop: 0 },
    focused: true,
    useFallback: true,
    fallbackPx: 336,
    fieldHeight: 64,
    headH: 0,
  };
  assert.equal(keyboardInsetPx(pwa), 336, "PWA overlay: fallback, visualViewport stays full");
  const short = noteFixedBox(pwa);
  const tall = noteFixedBox({ ...pwa, fieldHeight: 160 });
  assert.ok(short.top + short.height <= 844 - 336, "short field above the overlay keyboard");
  assert.ok(tall.top < short.top, "taller field grows upward");
  assert.equal(tall.top + tall.height, short.top + short.height, "bottom stays put");

  const shrunk = {
    innerHeight: 500,
    layoutHeight: 844,
    vv: { height: 500, offsetTop: 0 },
    focused: true,
    useFallback: true,
    fallbackPx: 336,
    fieldHeight: 64,
  };
  assert.equal(keyboardInsetPx(shrunk), 344, "shrunk innerHeight is measured, not the fallback");

  const desktop = {
    innerHeight: 800,
    layoutHeight: 800,
    vv: { height: 800, offsetTop: 0 },
    focused: true,
    useFallback: false,
  };
  assert.equal(keyboardInsetPx(desktop), 0, "desktop focus does not invent a keyboard");
}

function checkPadPlan() {
  const two = [{ w: 20, r: 15 }, { w: 15, r: 15 }];
  const three = padPlan(two, 3, { w: 0, r: 12 });
  assert.equal(three.length, 3);
  assert.deepEqual(three[0], { w: 20, r: 15 });
  assert.deepEqual(three[2], { w: 15, r: 15 }, "third set copies the last planned set");
  assert.equal(padPlan(two, 2).length, 2);
  assert.equal(padPlan([], 3, { w: 0, r: 12 }).length, 3);
}

function checkYoutubeAndAlt() {
  assert.equal(youtubeHref("Jalón", "https://www.youtube.com/watch?v=AC_InwiYLeo"), "https://www.youtube.com/watch?v=AC_InwiYLeo");
  assert.equal(youtubeHref("Jalón", "https://youtu.be/AC_InwiYLeo"), "https://youtu.be/AC_InwiYLeo");
  const q = "Escapción con mancuerna hasta 60°";
  assert.equal(youtubeHref(q, ""), "https://www.youtube.com/results?search_query=" + encodeURIComponent(q));
  assert.equal(youtubeHref(q, "https://ejemplo.test/video"), "https://www.youtube.com/results?search_query=" + encodeURIComponent(q));
  assert.equal(youtubeHref(q, "").includes("técnica"), false);
  const columbia = "https://www.columbiadoctors.org/health-library/multimedia/shoulder-abduction-isometric-1/";
  assert.equal(referenciaHref(columbia), columbia);
  assert.equal(referenciaHref(columbia.slice(0, -1)), "");
  assert.equal(referenciaHref("https://www.youtube.com/watch?v=rep-qVOkqgk"), "");
  assert.equal(referenciaHref("http://www.columbiadoctors.org/health-library/multimedia/shoulder-abduction-isometric-1/"), "");

  const ex = { id: "b10r", type: "assist", step: 5, alt: { type: "weight", w: 105, factor: 0 } };
  assert.equal(activeType(ex, "main"), "assist");
  assert.equal(activeType(ex, "alt"), "weight");
  assert.equal(viewEx(ex, "main"), ex);
  assert.equal(viewEx(ex, "alt").type, "weight");
  assert.deepEqual(altPrevSets([[0, 15], [0, 15], [0, 15]], { w: 10, factor: 0 }, 5), [[10, 15], [10, 15], [10, 15]]);
  assert.deepEqual(altPrevSets([[100, 10]], { factor: 0.5 }, 5), [[50, 10]]);
  assert.equal(noteNearScroll(200, 0, 800), true);
  assert.equal(noteNearScroll(5000, 0, 800), false);
  assert.equal(noteNearScroll(200, 400, 800, 280), true);
}

checkYoutubeAndAlt();
checkClock();
checkVuelta();
checkOpt();
checkPadPlan();
checkNoteDock();
checkViewportKeyboard();
checkNoteScroll();
checkSessionAdvance();
checkKeyboardBox();
console.log("exTools ok");
