import { expect, test } from "@playwright/test";

function overlap(a, b) {
  if (!a || !b) return false;
  const x = Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x);
  const y = Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y);
  return x > 2 && y > 2;
}

function contrastRatio(a, b) {
  const nums = (rgb) => (String(rgb).match(/[\d.]+/g) || []).slice(0, 3).map(Number);
  const lin = (c) => {
    const x = c / 255;
    return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4;
  };
  const L = (rgb) => {
    const [r, g, b] = nums(rgb);
    return 0.2126 * lin(r) + 0.7152 * lin(g) + 0.0722 * lin(b);
  };
  const hi = Math.max(L(a), L(b));
  const lo = Math.min(L(a), L(b));
  return (hi + 0.05) / (lo + 0.05);
}

async function box(locator) {
  const handle = locator.first();
  await handle.waitFor({ state: "visible" });
  return handle.boundingBox();
}

/* Las sesiones de prueba tienen fecha fija. El 19 nov ya había 16 días desde el 3 nov
   (regreso activo) y más de 7 desde el día A del 9 (pausa corta, sin "+1 rep").
   El reloj se queda en la tarde del 13 nov 2026: en UTC y en México sigue siendo 13,
   el hueco no cruza ni los 7 ni los 14 días, y los timers reales siguen corriendo. */
async function fijarHoy(page) {
  await page.addInitScript(() => {
    const ancla = Date.parse("2026-11-13T18:00:00.000Z");
    const real = Date.now();
    const Orig = Date;
    function Fijada(...args) {
      const ahora = ancla + (Orig.now() - real);
      if (!new.target) return new Orig(ahora).toString();
      if (args.length === 0) return new Orig(ahora);
      return new Orig(...args);
    }
    Fijada.now = () => ancla + (Orig.now() - real);
    Fijada.parse = Orig.parse;
    Fijada.UTC = Orig.UTC;
    Fijada.prototype = Orig.prototype;
    window.Date = Fijada;
  });
}

async function scrollAboveTabs(page, locator) {
  await page.evaluate(() => (document.fonts && document.fonts.ready) || Promise.resolve());
  const debug = await locator.evaluate((node) => {
    const sc = document.querySelector(".app-scroll");
    const chain = [];
    let p = node;
    while (p && chain.length < 6) { chain.push((p.className && String(p.className).slice(0, 40)) || p.tagName); p = p.parentElement; }
    node.scrollIntoView({ block: "center", inline: "nearest" });
    return { inScroll: !!(node.closest && node.closest(".app-scroll")), chain, scrollTop: sc ? sc.scrollTop : null };
  });
  for (let i = 0; i < 5; i++) {
    const tabs = await page.locator(".app-tabs").boundingBox();
    const el = await locator.boundingBox();
    if (!el || !tabs || el.y + el.height <= tabs.y - 8) return debug;
    await locator.evaluate((node, tabTop) => {
      const sc = node.closest(".app-scroll") || document.querySelector(".app-scroll");
      if (!sc) return;
      const r = node.getBoundingClientRect();
      sc.scrollTop += Math.max(40, r.bottom - (tabTop - 20));
    }, tabs.y);
    await page.evaluate(() => new Promise((resolve) => requestAnimationFrame(() => requestAnimationFrame(resolve))));
  }
  return debug;
}

async function openGym(page) {
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: /Push/ }).click();
  await page.getByRole("button", { name: "Empezar Push" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
}

test("home: header, footer y texto no se pisan", async ({ page }, info) => {
  await page.goto("/");
  await expect(page.locator("[data-home-head]")).toBeVisible();
  const head = await box(page.locator("[data-home-head]"));
  const tabs = await box(page.locator(".app-tabs"));
  expect(overlap(head, tabs)).toBe(false);
  const title = page.locator("[data-hoy]").getByText("HOY TOCA", { exact: true });
  await expect(title).toBeVisible();
  await expect(page.locator("[data-hoy]").getByRole("button", { name: /EMPEZAR|SEGUIR/ })).toBeVisible();
  await expect(page.locator("[data-meta-semanal]")).toBeVisible();
  const titleBox = await title.boundingBox();
  expect(overlap(titleBox, tabs)).toBe(false);
  expect(titleBox.y).toBeGreaterThanOrEqual(head.y);
  const clipped = await title.evaluate((el) => el.scrollWidth > el.clientWidth + 8);
  expect(clipped).toBe(false);
  if (info.project.name.startsWith("iphone-14-light")) await page.screenshot({ path: "/opt/cursor/artifacts/home-hoy-claro.png" });
});

test("gym: inputs visibles, íconos sin tapar el texto, dolor en pec deck", async ({ page }, info) => {
  await openGym(page);
  const head = await box(page.locator(".sess-head"));
  const tabs = await box(page.locator(".app-tabs"));
  const card = page.locator("[data-ex-id='a1']");
  await card.scrollIntoViewIfNeeded();
  const cardBox = await card.boundingBox();
  expect(overlap(head, cardBox)).toBe(false);
  await expect(card.locator("textarea.note-field")).toHaveCount(0);
  await expect(card.locator("[data-maquina]")).toHaveCount(0);

  await card.getByRole("button", { name: "Abrir ejercicio" }).click();
  await expect(card.locator("textarea.note-field")).toBeVisible();
  await expect(card.getByRole("button", { name: "Dictar nota" })).toBeVisible();
  const notaBajoSerie = await card.evaluate((el) => {
    const set = el.querySelector("[data-set-input='peso']");
    const note = el.querySelector("textarea.note-field");
    if (!set || !note) return false;
    return (set.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  });
  expect(notaBajoSerie).toBe(true);
  await expect(card.locator("[data-dolor-ex]")).toHaveCount(0);
  const mini = card.locator("[data-gif-mini]");
  await expect(mini).toBeVisible();
  const miniBox = await mini.boundingBox();
  expect(miniBox.width).toBeGreaterThanOrEqual(64);
  expect(miniBox.width).toBeLessThanOrEqual(80);
  expect(miniBox.height).toBeLessThanOrEqual(80);
  const stepperDentro = await card.locator("[data-set-input='peso']").evaluate((el) => {
    const row = el.closest(".rounded-xl") && el.closest(".rounded-xl").parentElement;
    const box = row ? row.getBoundingClientRect() : el.getBoundingClientRect();
    const w = document.documentElement.clientWidth;
    return box.left >= -1 && box.right <= w + 1;
  });
  expect(stepperDentro).toBe(true);
  const shootGif = async (file) => {
    await page.evaluate(() => {
      const node = document.querySelector("[data-ex-id='a1']");
      const sc = document.querySelector(".app-scroll");
      const head = document.querySelector(".sess-head");
      if (!node || !sc) return;
      const headH = head ? head.getBoundingClientRect().height : 0;
      const r = node.getBoundingClientRect();
      const scR = sc.getBoundingClientRect();
      sc.scrollTop += r.top - scR.top - headH - 8;
    });
    await page.screenshot({ path: file });
  };
  if (info.project.name === "iphone-14-light-chromium") await shootGif("/opt/cursor/artifacts/gif-iphone14-claro.png");
  if (info.project.name === "iphone-se-light-chromium") await shootGif("/opt/cursor/artifacts/gif-iphone-se-claro.png");
  await mini.click();
  const grande = page.locator("[data-gif-grande]");
  await expect(grande).toBeVisible();
  const gBox = await grande.locator("img").boundingBox();
  const vwGif = page.viewportSize().width;
  const vhGif = page.viewportSize().height;
  expect(gBox.width / vwGif).toBeGreaterThan(0.85);
  expect(gBox.width / vwGif).toBeLessThan(0.95);
  expect(Math.abs(gBox.x + gBox.width / 2 - vwGif / 2)).toBeLessThan(8);
  expect(gBox.y).toBeGreaterThanOrEqual(0);
  expect(gBox.y + gBox.height).toBeLessThanOrEqual(vhGif + 1);
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/gif-ampliado-iphone14-claro.png" });
  await grande.click({ position: { x: 8, y: 8 } });
  await expect(grande).toHaveCount(0);
  await expect(card.getByRole("button", { name: "Técnica y notas" })).toBeVisible();
  await card.getByRole("button", { name: "Técnica y notas" }).click();
  await expect(card.locator("[data-tips]")).toBeVisible();
  await expect(card.getByRole("link", { name: /YouTube/ })).toBeVisible();
  await expect(card.locator("[data-dolor-ex]")).toHaveCount(0);
  if (info.project.name.startsWith("iphone-14-light")) {
    await page.evaluate(() => {
      const card = document.querySelector("[data-ex-id='a1']");
      const sc = document.querySelector(".app-scroll");
      const head = document.querySelector(".sess-head");
      if (!card || !sc) return;
      const headH = head ? head.getBoundingClientRect().height : 0;
      const r = card.getBoundingClientRect();
      const scR = sc.getBoundingClientRect();
      sc.scrollTop += r.top - scR.top - headH - 8;
    });
    await page.screenshot({ path: "/opt/cursor/artifacts/ejercicio-claro.png" });
  }
  await card.getByRole("button", { name: "Más", exact: true }).click();
  await expect(card.locator("[data-mas]")).toBeVisible();
  await expect(card.locator("[data-dolor-ex]")).toHaveCount(0);

  const peso = card.locator("[data-set-input='peso']");
  await peso.click();
  await peso.fill("80");
  await expect(peso).toHaveValue("80");
  const unidad = card.getByRole("button", { name: "Unidad kg" });
  const infoBtn = card.getByRole("button", { name: "Técnica y notas" });
  await expect(unidad).toHaveText("kg");
  const uBox = await unidad.boundingBox();
  const iBox = await infoBtn.boundingBox();
  const vw = page.viewportSize().width;
  expect(overlap(uBox, iBox)).toBe(false);
  expect(uBox.width).toBeGreaterThanOrEqual(32);
  expect(uBox.x).toBeGreaterThanOrEqual(0);
  expect(uBox.x + uBox.width).toBeLessThanOrEqual(vw + 1);
  expect(iBox.x + iBox.width).toBeLessThanOrEqual(vw + 1);
  await unidad.click();
  await expect(card.getByRole("button", { name: "Unidad lbs" })).toHaveText("lbs");
  await expect(peso).toHaveValue("176.5");
  await card.getByRole("button", { name: "Unidad lbs" }).click();
  await expect(peso).toHaveValue("80");
  await scrollAboveTabs(page, peso);
  const pesoBox = await peso.boundingBox();
  expect(pesoBox.width).toBeGreaterThanOrEqual(40);
  expect(overlap(pesoBox, head)).toBe(false);
  expect(overlap(pesoBox, tabs)).toBe(false);
  const pesoFits = await peso.evaluate((el) => el.scrollWidth <= el.clientWidth + 2 && el.clientWidth >= 40);
  expect(pesoFits).toBe(true);

  await card.locator("textarea.note-field").click();
  const focused = page.locator("textarea.note-field:focus");
  await focused.fill("nota visible");
  await expect(focused).toHaveValue("nota visible");
  const panel = page.locator("[data-note-panel]").filter({ has: page.locator("textarea:focus") });
  const noteBox = await panel.locator("textarea").boundingBox();
  const icons = await panel.locator("[data-note-icons]").boundingBox();
  expect(overlap(noteBox, icons)).toBe(false);
  const iconsClear = icons.x >= noteBox.x + noteBox.width - 2 || icons.y >= noteBox.y + noteBox.height - 2;
  expect(iconsClear).toBe(true);

  if (info.project.name.endsWith("-dark")) {
    const colors = await page.locator("[data-note-icon]").first().evaluate((el) => {
      const s = getComputedStyle(el);
      return { fg: s.color, bg: s.backgroundColor };
    });
    expect(contrastRatio(colors.fg, colors.bg)).toBeGreaterThanOrEqual(3);
  }
});

test("relajado día A: principales sin duplicados, reloj parado y dolor antes de avanzar", async ({ page }) => {
  await openGym(page);
  await expect(page.locator(".sess-head")).not.toContainText("Empezar regreso");
  const logo = page.locator(".sess-head img");
  const gear = page.locator("[data-ajustes-abrir]");
  const themeBtn = page.locator(".sess-head .theme-btn");
  await expect(gear).toBeVisible();
  await expect(themeBtn).toBeVisible();
  expect(overlap(await logo.boundingBox(), await gear.boundingBox())).toBe(false);
  expect(overlap(await logo.boundingBox(), await themeBtn.boundingBox())).toBe(false);
  const logoOk = await logo.evaluate((el) => el.clientWidth >= 12 && el.clientHeight >= 16 && el.scrollWidth <= el.clientWidth + 1);
  expect(logoOk).toBe(true);
  await gear.click();
  const headLine = page.locator("[data-ajustes] [data-modo-head]");
  await expect(headLine).toContainText("Una sola rutina");
  await expect(headLine).not.toContainText("cuenta igual");
  await expect(headLine).not.toContainText("min");
  await expect(page.locator("[data-molestia-panel]")).toHaveCount(0);
  const fits = await headLine.evaluate((el) => el.scrollWidth <= el.parentElement.clientWidth + 2);
  expect(fits).toBe(true);
  await page.locator("[data-ajustes-fondo]").click({ position: { x: 24, y: 24 } });
  await expect(page.locator("[data-ajustes]")).toHaveCount(0);
  await expect(page.locator(".sess-chips")).toHaveCount(0);
  const headH = await page.locator(".sess-head").evaluate((el) => el.getBoundingClientRect().height);
  expect(headH).toBeLessThan(96);

  const ids = await page.locator("[data-ex-id]").evaluateAll((els) => els.map((el) => el.getAttribute("data-ex-id")));
  for (const id of ["h4", "wEsc", "wRotE", "wRotI", "wA1", "wA2", "a12r", "a1", "a6", "a3", "a5", "a14", "a10"]) {
    expect(ids, id).toContain(id);
  }
  expect(ids[0]).toBe("h4");
  expect(ids.at(-1)).toBe("a10");
  expect(ids).not.toContain("a2");
  expect(ids).not.toContain("a8");
  expect(ids).not.toContain("a9");
  expect(ids).not.toContain("a1r");
  expect(ids).not.toContain("a3r");
  expect(ids).not.toContain("a5r");
  expect(ids).not.toContain("h5");
  expect(new Set(ids).size).toBe(ids.length);
  const names = await page.locator("[data-ex-id]").evaluateAll((els) => els.map((el) => ((el.querySelector("span") || {}).textContent || "").toLowerCase()));
  const joined = names.join("\n");
  expect(joined).toContain("face pull");
  expect(joined).toContain("fondos");
  await expect(page.locator("[data-seccion='Par']")).toContainText("60 s");
  await expect(page.locator("[data-ex-id='a14']")).toContainText("hazlo sentado con la espalda apoyada");
  expect(/sentadilla|peso muerto|good morning/i.test(joined)).toBe(false);

  const h4 = page.locator("[data-ex-id='h4']");
  await h4.getByRole("button", { name: "Técnica y notas" }).click();
  const h4Gif = h4.locator("[data-gif-mini] img");
  await expect(h4Gif).toHaveCount(1);
  await expect.poll(async () => h4Gif.evaluate((el) => el.naturalWidth || 0)).toBeGreaterThan(0);
  await expect(h4.locator("[data-demo-ref]")).toHaveAttribute("href", /columbiadoctors\.org\/health-library\/multimedia\/shoulder-abduction-isometric-1\/$/);
  await expect(h4.locator("[data-tips]")).toContainText("Empuja el codo");
  await expect(h4.locator("[data-tips]")).not.toContainText("Dorso de la mano");

  await h4.getByRole("button", { name: "Empezar" }).click();
  await expect(h4.locator("[data-reloj-corriendo='1']")).toBeVisible();
  await page.waitForTimeout(1100);
  await h4.getByRole("button", { name: "Vuelta" }).click();
  await h4.getByRole("button", { name: "Vuelta" }).click();
  await page.waitForTimeout(1100);
  await h4.getByRole("button", { name: "Vuelta" }).click();
  await expect(h4).toHaveAttribute("data-estado", "listo");
  await expect(page.locator("[data-dolor-ex]")).toHaveCount(0);
  await expect(h4).toBeVisible();
});

test("push: el par muestra el gif de a14 y el dolor de fondos pasa a pec deck", async ({ page }, info) => {
  test.setTimeout(90000);
  await openGym(page);
  await page.locator("[data-esfuerzo-ask]").getByRole("radio", { name: "No" }).click();
  const ids = await page.locator("[data-ex-id]").evaluateAll((els) => els.map((el) => el.getAttribute("data-ex-id")));
  expect(ids.filter((id) => !["h4", "wEsc", "wRotE", "wRotI", "wA1", "wA2", "a12r"].includes(id))).toEqual(["a1", "a6", "a3", "a5", "a14", "a10"]);
  const par = page.locator("[data-seccion='Par']");
  await par.scrollIntoViewIfNeeded();
  await expect(par).toContainText("5.ª de laterales");
  const a14 = page.locator("[data-ex-id='a14']");
  await expect(a14).toContainText("Tríceps sobre la cabeza");
  await expect(a14).toContainText("hazlo sentado con la espalda apoyada");
  const tituloCabe = await a14.locator("span").first().evaluate((el) => el.scrollHeight <= el.clientHeight + 2);
  expect(tituloCabe).toBe(true);
  const gif = a14.locator("[data-gif-mini] img");
  await expect(gif).toHaveAttribute("src", /cable-overhead-triceps-extension-rope-attachment\.gif/);
  await expect.poll(async () => gif.evaluate((el) => (el.complete && el.naturalWidth) || 0), { timeout: 15000 }).toBeGreaterThan(0);
  await a14.getByRole("button", { name: "Abrir ejercicio" }).click();
  await expect(a14.locator("[data-set-input='peso']").first()).toHaveValue("12.5");
  const reps = Number(await a14.locator("[data-set-input='reps']").first().inputValue());
  expect(reps).toBeGreaterThanOrEqual(10);
  expect(reps).toBeLessThanOrEqual(15);
  if (info.project.name === "iphone-14-light-chromium") await a14.screenshot({ path: "/opt/cursor/artifacts/push-par-a14.png" });
  await gif.click();
  await expect(page.locator("[data-gif-grande] img")).toHaveAttribute("src", /cable-overhead-triceps-extension-rope-attachment\.gif/);
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/push-a14-gif.png" });
  await page.locator("[data-gif-grande]").click({ position: { x: 8, y: 8 } });

  const a10 = page.locator("[data-ex-id='a10']");
  await expect(a10).toContainText("paralelo al piso");
  await expect(a10).toContainText("clavícula");
  await a10.getByRole("button", { name: "Duele" }).click();
  await expect(page.locator("[data-ex-id='a10']")).toHaveCount(0);
  const a2 = page.locator("[data-ex-id='a2']");
  await expect(a2).toContainText("Pec Deck");
  await expect(page.locator("[data-seccion='Fondos']")).toContainText("3×10-15");
  await a2.getByRole("button", { name: "Abrir ejercicio" }).click();
  for (const serie of ["S1", "S2", "S3"]) await expect(a2.getByText(serie, { exact: true })).toBeVisible();
  await expect(a2.getByText("S4", { exact: true })).toHaveCount(0);
  await a2.getByRole("button", { name: "Volver a fondos" }).click();
  await expect(page.locator("[data-ex-id='a10']")).toBeVisible();
  await expect(page.locator("[data-ex-id='a2']")).toHaveCount(0);
});

test("running y estiramiento: sin tapas del header ni del footer", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-tab='trote']").click();
  await page.locator("[data-running-tipo='lib']").click();
  await page.locator("[data-run-accion='empezar']").click();
  await page.locator("[data-run-accion='termine']").click();
  await expect(page.getByRole("button", { name: "REGISTRAR" })).toBeVisible();
  const stretch = page.locator("[data-run-accion='empezar-estiramiento']");
  const debug = await scrollAboveTabs(page, stretch);
  const tabs = await box(page.locator(".app-tabs"));
  const stretchBox = await stretch.boundingBox();
  const metrics = await page.evaluate(() => {
    const sc = document.querySelector(".app-scroll");
    const s = getComputedStyle(sc);
    return { scrollTop: sc.scrollTop, scrollHeight: sc.scrollHeight, clientHeight: sc.clientHeight, pad: s.paddingBottom };
  });
  expect(overlap(stretchBox, tabs), JSON.stringify({ stretchBox, tabs, metrics, debug })).toBe(false);
  await stretch.click();
  await expect(page.locator("[data-cierre][data-reloj-corriendo='1']")).toBeVisible();
  const abierto = page.locator("[data-cierre-estado='abierto']");
  const name = abierto.locator("span").first();
  const clipped = await name.evaluate((el) => el.scrollWidth > el.clientWidth + 4);
  expect(clipped).toBe(false);
  const note = page.locator("textarea.note-field").first();
  await note.scrollIntoViewIfNeeded();
  await note.click();
  const focused = page.locator("textarea.note-field:focus");
  await focused.fill("sin dolor");
  await expect(focused).toHaveValue("sin dolor");
  const panel = page.locator("[data-note-panel]").filter({ has: page.locator("textarea:focus") });
  const noteBox = await panel.locator("textarea").boundingBox();
  const icons = await panel.locator("[data-note-icons]").boundingBox();
  expect(overlap(noteBox, icons)).toBe(false);
});

test("scroll y tap responden sin trabarse", async ({ page }) => {
  await openGym(page);
  const lag = await page.evaluate(() => new Promise((resolve) => {
    const sc = document.querySelector(".app-scroll");
    const t0 = performance.now();
    let first = 0;
    const onScroll = () => { if (!first) first = performance.now(); };
    sc.addEventListener("scroll", onScroll, { passive: true });
    sc.scrollTo({ top: 480, behavior: "auto" });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      sc.removeEventListener("scroll", onScroll);
      resolve({ ms: (first || performance.now()) - t0, top: sc.scrollTop });
    }));
  }));
  expect(lag.top).toBeGreaterThan(100);
  expect(lag.ms).toBeLessThan(250);

  const frames = await page.evaluate(() => new Promise((resolve) => {
    const sc = document.querySelector(".app-scroll");
    let n = 0;
    const t0 = performance.now();
    let y = 0;
    const id = setInterval(() => { y += 30; sc.scrollTop = y; }, 16);
    const step = () => {
      n += 1;
      if (performance.now() - t0 < 480) requestAnimationFrame(step);
      else { clearInterval(id); resolve(n); }
    };
    requestAnimationFrame(step);
  }));
  /* En el iPhone alto, WebKit del runner a veces entrega 6 o 7 frames
     en 480 ms mientras decodifica los GIF. Un scroll trabado se queda en 1 o 2. */
  expect(frames).toBeGreaterThanOrEqual(5);

  const t0 = Date.now();
  await page.locator(".sess-head").getByRole("button").first().click();
  expect(Date.now() - t0).toBeLessThan(800);
});

const ESCALA = [
  { re: /Push/, nombre: "Push", hombro: true },
  { re: /Pull/, nombre: "Pull", hombro: true },
  { re: /Legs/, nombre: "Legs + Core", hombro: false },
];

test("una rutina: texto, input y scroll en A, B y C", async ({ page }) => {
  test.setTimeout(180000);
  await page.addInitScript(() => { try { localStorage.removeItem("trk_gymu_draft_v4"); } catch { /* seguir */ } });
  for (const dia of ESCALA) {
        await page.goto("/");
        await page.locator("[data-tab='pesas']").click();
        await expect(page.locator("[data-gym-id='gym-technogym']")).toContainText("Navy");
        await page.getByRole("button", { name: dia.re }).click();
        await expect(page.locator("[data-esfuerzo-ask]")).toHaveCount(0);
        await expect(page.locator("[data-hombro-ask]")).toHaveCount(0);
        await expect(page.locator("[data-molestia-ask]")).toHaveCount(0);
        await page.getByRole("button", { name: "Empezar " + dia.nombre }).click();
        await expect(page.locator(".sess-head")).toHaveAttribute("data-molestia", "0");
        await expect(page.locator(".sess-head")).toHaveAttribute("data-modo", "");
        await page.locator("[data-ajustes-abrir]").click();
        const head = page.locator("[data-ajustes] [data-modo-head]");
        await expect(head).toContainText("Una sola rutina");
        await expect(head).not.toContainText("min");
        await expect(page.locator("[data-molestia-panel]")).toHaveCount(0);
        await expect(page.locator("[data-esfuerzo-panel]")).toHaveCount(0);
        await expect(page.locator("[data-esfuerzo-cierre]")).toHaveCount(0);
        await expect(page.locator(".sess-chips")).toHaveCount(0);
        const fits = await head.evaluate((el) => el.scrollWidth <= el.parentElement.clientWidth + 2);
        expect(fits, dia.nombre).toBe(true);
        const titleOk = await page.locator(".sess-head").evaluate((el) => {
          const name = [...el.querySelectorAll("div")].find((n) => n.childElementCount === 0 && /push|pull|legs/i.test(n.textContent || ""));
          return !!name && name.scrollWidth <= name.clientWidth + 2;
        });
        expect(titleOk, dia.nombre).toBe(true);
        await page.locator("[data-ajustes-cerrar]").click();
        const card = page.locator("[data-ex-id]").first();
        await card.evaluate((node) => {
          const sc = node.closest(".app-scroll") || document.querySelector(".app-scroll");
          const head = document.querySelector(".sess-head");
          if (!sc || !head) return;
          const headH = head.getBoundingClientRect().height;
          const r = node.getBoundingClientRect();
          const scR = sc.getBoundingClientRect();
          sc.scrollTop += r.top - scR.top - headH - 8;
        });
        expect(overlap(await page.locator(".sess-head").boundingBox(), await card.boundingBox()), dia.nombre).toBe(false);
        const input = card.locator("input.set-num").first();
        await scrollAboveTabs(page, input);
        await input.click();
        await input.fill("8");
        await expect(input).toHaveValue("8");
        const boxIn = await input.boundingBox();
        const tabs = await page.locator(".app-tabs").boundingBox();
        expect(boxIn.width).toBeGreaterThanOrEqual(40);
        expect(overlap(boxIn, tabs)).toBe(false);
        expect(overlap(boxIn, await page.locator(".sess-head").boundingBox())).toBe(false);
        const lag = await page.evaluate(() => new Promise((resolve) => {
          const sc = document.querySelector(".app-scroll");
          const t0 = performance.now();
          sc.scrollTo({ top: Math.min(320, Math.max(0, sc.scrollHeight / 4)), behavior: "auto" });
          requestAnimationFrame(() => resolve(performance.now() - t0));
        }));
        expect(lag).toBeLessThan(250);
  }
});

test("multigym: selector, sugerencia editable y gym cercano con confirmación", async ({ page }, info) => {
  test.setTimeout(90000);
  await fijarHoy(page);
  const hist = [
    {
      date: "2026-11-02", day: "A", energy: "normal",
      logs: { a1: { v: "main", note: "", sets: [{ w: 80, r: 10, f: true, done: true }] } },
    },
    {
      date: "2026-11-03", day: "C", energy: "normal", note: "",
      logs: {
        c1: {
          v: "main",
          note: "Estoy usando otra máquina de technogym todos los ejercicios están en kilos ",
          sets: [
            { f: true, r: 10, w: 286.6, done: true },
            { f: true, r: 10, w: 330.7, done: true },
          ],
        },
      },
    },
  ];
  const gyms = [
    { id: "habitual", nombre: "EW", marca: "", unidad: "lb", incremento: 5, lat: null, lng: null },
    { id: "gym-technogym", nombre: "Navy", marca: "Technogym", unidad: "kg", incremento: 5, lat: 19.4326, lng: -99.1332 },
  ];
  const histRaw = JSON.stringify(hist);
  await page.context().grantPermissions(["geolocation"]);
  await page.context().setGeolocation({ latitude: 19.4326, longitude: -99.1332 });
  await page.addInitScript(({ histRaw, gymsRaw }) => {
    localStorage.setItem("trk_gymu_history_v1", histRaw);
    localStorage.setItem("trk_gymu_gyms_v1", gymsRaw);
  }, { histRaw, gymsRaw: JSON.stringify(gyms) });

  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await expect(page.locator("[data-gym-id='gym-technogym']")).toHaveAttribute("aria-checked", "true");
  await expect(page.locator("[data-gym-id='habitual']")).toHaveAttribute("aria-checked", "false");
  await expect(page.locator("[data-gym-propuesta]")).toHaveCount(0);

  await page.locator("[data-gym-nuevo]").click();
  const formGym = page.locator("[data-gym-form]");
  await expect(formGym).toBeVisible();
  await expect(formGym).not.toContainText("Incremento");
  await expect(formGym).not.toContainText("Marca");
  await expect(formGym.getByRole("textbox", { name: "Marca" })).toHaveCount(0);
  await page.evaluate(() => {
    const form = document.querySelector("[data-gym-form]");
    const sc = document.querySelector(".app-scroll");
    const tabs = document.querySelector(".app-tabs");
    if (!form || !sc) return;
    const r = form.getBoundingClientRect();
    const tabTop = tabs ? tabs.getBoundingClientRect().top : window.innerHeight;
    sc.scrollTop += r.bottom - tabTop + 36;
  });
  if (info.project.name === "iphone-14-dark-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/gym-form-iphone14-oscuro.png" });
  const nombre = page.locator("[data-gym-nombre]");
  const vwForm = page.viewportSize().width;
  const tabsForm = await page.locator(".app-tabs").boundingBox();
  for (const el of [nombre, formGym.getByRole("button", { name: "Ubicación" }), formGym.getByRole("button", { name: "Guardar" })]) {
    const b = await el.boundingBox();
    expect(b.width).toBeGreaterThanOrEqual(40);
    expect(b.x).toBeGreaterThanOrEqual(-1);
    expect(b.x + b.width).toBeLessThanOrEqual(vwForm + 1);
    expect(b.y + b.height).toBeLessThanOrEqual(tabsForm.y + 2);
    expect(overlap(b, tabsForm)).toBe(false);
  }
  await nombre.click();
  await nombre.fill("Casa");
  await expect(nombre).toHaveValue("Casa");
  await page.locator("[data-gym-guardar]").click();
  const casa = page.locator("[data-gym-id]").filter({ hasText: "Casa" });
  await expect(casa).toBeVisible();
  const casaClip = await casa.evaluate((el) => el.scrollWidth <= el.clientWidth + 2);
  expect(casaClip).toBe(true);
  await expect(casa).toHaveAttribute("aria-checked", "true");
  await page.locator("[data-gym-id='gym-technogym']").click();
  await expect(page.locator("[data-gym-id='gym-technogym']")).toHaveAttribute("aria-checked", "true");

  const guardado = await page.evaluate(() => localStorage.getItem("trk_gymu_history_v1"));
  expect(guardado).toContain("286.6");
  expect(guardado).not.toContain("gymId");
  const gymsGuardados = await page.evaluate(() => JSON.parse(localStorage.getItem("trk_gymu_gyms_v1") || "[]"));
  const casaGuardada = gymsGuardados.find((g) => g.nombre === "Casa");
  const navyGuardado = gymsGuardados.find((g) => g.id === "gym-technogym");
  expect(casaGuardada.unidad).toBe("lb");
  expect(casaGuardada.incremento).toBe(10);
  expect(navyGuardado.nombre).toBe("Navy");
  expect(navyGuardado.marca).toBe("Technogym");
  expect(navyGuardado.unidad).toBe("kg");
  expect(navyGuardado.incremento).toBe(5);

  await page.getByRole("button", { name: /Push/ }).click();
  await page.getByRole("button", { name: "Empezar Push" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
  await expect(page.locator("[data-reloj-corriendo='1']")).toHaveCount(0);
  await expect(page.locator(".sess-head")).not.toContainText("Empezar regreso");
  const headH = await page.locator(".sess-head").evaluate((el) => el.getBoundingClientRect().height);
  expect(headH).toBeLessThan(96);
  const logo = page.locator(".sess-head img");
  const gear = page.locator("[data-ajustes-abrir]");
  const themeBtn = page.locator(".sess-head .theme-btn");
  expect(overlap(await logo.boundingBox(), await gear.boundingBox())).toBe(false);
  expect(overlap(await logo.boundingBox(), await themeBtn.boundingBox())).toBe(false);
  if (info.project.name.startsWith("iphone-14-light")) await page.screenshot({ path: "/opt/cursor/artifacts/header-compacto-claro.png" });
  if (info.project.name.startsWith("iphone-se-dark")) await page.screenshot({ path: "/opt/cursor/artifacts/header-compacto-oscuro.png" });
  await gear.click();
  const hoja = page.locator("[data-ajustes]");
  await expect(hoja).toBeVisible();
  await expect(hoja.locator("[data-gym-id='gym-technogym']")).toHaveAttribute("aria-checked", "true");
  await expect(hoja.locator("[data-modo-head]")).toContainText("Una sola rutina");
  await expect(hoja.locator("[data-molestia-panel]")).toHaveCount(0);
  await expect(hoja.locator("[data-esfuerzo-cierre]")).toHaveCount(0);
  const gearBox = await gear.boundingBox();
  const panelBox = await hoja.boundingBox();
  expect(panelBox.y).toBeGreaterThan(gearBox.y);
  expect(panelBox.y).toBeLessThan(gearBox.y + gearBox.height + 24);
  const vw = page.viewportSize().width;
  expect(Math.abs(panelBox.x + panelBox.width / 2 - vw / 2)).toBeLessThan(16);
  await expect(hoja.getByText("¿Hoy quieres empujarle un poco más?")).toHaveCount(0);
  await expect(hoja).toContainText("Tus marcas siguen guardadas");
  if (info.project.name.startsWith("iphone-14-light")) await page.screenshot({ path: "/opt/cursor/artifacts/ajustes-panel-claro.png" });
  if (info.project.name.startsWith("iphone-se-dark")) await page.screenshot({ path: "/opt/cursor/artifacts/ajustes-panel-oscuro.png" });
  await page.locator("[data-ajustes-cerrar]").click();
  await expect(hoja).toHaveCount(0);

  const card = page.locator("[data-ex-id='a1']");
  await card.scrollIntoViewIfNeeded();
  await card.getByRole("button", { name: "Abrir ejercicio" }).click();
  await expect(card.locator("span").first()).toContainText(/Chest Press/i);
  await expect(card.locator("[data-maquina-linea]")).toHaveText("en poleas");
  await expect(card.locator("[data-dolor-ex]")).toHaveCount(0);
  const peso = card.locator("[data-set-input='peso']");
  await expect(card.locator("[data-sesion-pasada]")).toContainText("36.5×10");
  await expect(peso).toHaveValue("32.5");
  await peso.click();
  await peso.fill("30");
  await expect(peso).toHaveValue("30");
  const pesoBox = await peso.boundingBox();
  const headBox = await page.locator(".sess-head").boundingBox();
  const tabs = await page.locator(".app-tabs").boundingBox();
  expect(pesoBox.width).toBeGreaterThanOrEqual(40);
  expect(overlap(pesoBox, headBox)).toBe(false);
  expect(overlap(pesoBox, tabs)).toBe(false);
  if (info.project.name.startsWith("iphone-14-light")) await page.screenshot({ path: "/opt/cursor/artifacts/navy-a1-claro.png" });
  await card.getByRole("button", { name: "Más", exact: true }).click();
  await expect(card.locator("[data-sugerencia]")).toHaveCount(0);
  const pasadaEw = card.locator("[data-sesion-pasada]");
  const sugClip = await pasadaEw.evaluate((el) => el.scrollWidth <= el.clientWidth + 4);
  expect(sugClip).toBe(true);
  await scrollAboveTabs(page, pasadaEw);
  expect(overlap(await pasadaEw.boundingBox(), headBox)).toBe(false);
  expect(overlap(await pasadaEw.boundingBox(), await page.locator(".app-tabs").boundingBox())).toBe(false);

  const lag = await page.evaluate(() => new Promise((resolve) => {
    const sc = document.querySelector(".app-scroll");
    const t0 = performance.now();
    sc.scrollTo({ top: 240, behavior: "auto" });
    requestAnimationFrame(() => resolve({ ms: performance.now() - t0, top: sc.scrollTop }));
  }));
  expect(lag.top).toBeGreaterThan(40);
  expect(lag.ms).toBeLessThan(250);
  await expect(page.locator("[data-reloj-corriendo='1']")).toHaveCount(0);

  if (info.project.name.endsWith("-dark")) {
    const colors = await pasadaEw.evaluate((el) => {
      const s = getComputedStyle(el);
      const card = el.closest("[data-ex-id]");
      return { fg: s.color, bg: getComputedStyle(card).backgroundColor };
    });
    expect(contrastRatio(colors.fg, colors.bg)).toBeGreaterThanOrEqual(3);
  }
  const shoot = async (file) => {
    await page.evaluate(() => {
      const card = document.querySelector("[data-ex-id='a1']");
      const sc = document.querySelector(".app-scroll");
      const head = document.querySelector(".sess-head");
      if (!card || !sc) return;
      const headH = head ? head.getBoundingClientRect().height : 0;
      const r = card.getBoundingClientRect();
      const scR = sc.getBoundingClientRect();
      sc.scrollTop += r.top - scR.top - headH - 8;
    });
    await page.screenshot({ path: file });
  };
  await card.getByRole("button", { name: "Técnica y notas" }).click();
  await expect(card.locator("[data-tips]")).toBeVisible();
  await expect(card.getByRole("link", { name: /YouTube/ })).toBeVisible();
  await expect(card.locator("[data-tips] img")).toHaveAttribute("src", /cable-seated-chest-press/, { timeout: 8000 });
  await expect(card.locator("[data-maquina]")).toHaveCount(0);
  const nota = card.locator("textarea.note-field");
  await expect(nota).toBeVisible();
  await nota.click();
  await nota.fill("Máquina: Press en poleas");
  await nota.blur();
  await expect(card.locator("[data-maquina-linea]")).toHaveText("Máquina: Press en poleas");
  await nota.click();
  await page.evaluate(() => {
    const el = document.querySelector("[data-ex-id='a1'] textarea.note-field");
    el.value = "dictado hola";
    el.dispatchEvent(new Event("input", { bubbles: true }));
  });
  await expect(nota).toHaveValue("dictado hola");
  await nota.blur();
  await expect(nota).toHaveValue("dictado hola");
  await expect(card.locator("[data-maquina-linea]")).toHaveText("Máquina: Press en poleas");
  if (info.project.name.startsWith("iphone-14-light")) {
    await shoot("/opt/cursor/artifacts/sesion-series-claro.png");
    await page.screenshot({ path: "/opt/cursor/artifacts/maquina-claro.png" });
  }

  await page.locator(".sess-head").getByRole("button").first().click();
  await page.getByRole("button", { name: /Legs/ }).click();
  await expect(page.locator("[data-dolor-inicio]")).toHaveCount(0);
  await page.getByRole("button", { name: "Empezar Legs + Core" }).click();
  const prensa = page.locator("[data-ex-id='c1']");
  await prensa.scrollIntoViewIfNeeded();
  const pesoP = prensa.locator("[data-set-input='peso']");
  if (await pesoP.count() === 0) await prensa.getByRole("button", { name: /ejercicio/ }).click();
  await expect(prensa.locator("[data-sugerencia]")).toHaveCount(0);
  /* 130 kg y 150 kg, las dos a 10 reps: la siguiente arranca en 150 y la pausa de 10 días la deja en 130. */
  await expect(pesoP).toHaveValue("130");
  const axial = await page.locator("[data-ex-id]").evaluateAll((els) => els.map((el) => (el.textContent || "").toLowerCase()).join("\n"));
  const sinCorporal = axial.replaceAll("sentadilla sin peso", "");
  expect(/sentadilla|peso muerto|press militar|good morning/.test(sinCorporal)).toBe(false);
});

async function sinDesborde(page) {
  const bad = await page.evaluate(() => {
    const w = document.documentElement.clientWidth;
    const out = [];
    document.querySelectorAll("button, input, [data-dolor-grid]").forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.width < 2 || r.height < 2) return;
      if (r.right > w + 2) out.push((el.getAttribute("aria-label") || el.textContent || "").trim().slice(0, 32));
    });
    return out.slice(0, 6);
  });
  expect(bad).toEqual([]);
}

test("320 y gym: Navy se ve y se entra directo a la rutina", async ({ page }) => {
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  const navy = page.locator("[data-gym-id='gym-technogym']");
  await expect(navy).toBeVisible();
  await expect(navy).toContainText("Navy");
  await navy.click();
  await expect(navy).toHaveAttribute("aria-checked", "true");
  await sinDesborde(page);
  await page.getByRole("button", { name: /Push/ }).click();
  await expect(page.locator("[data-esfuerzo-ask]")).toHaveCount(0);
  await expect(page.locator("[data-hombro-ask]")).toHaveCount(0);
  await page.getByRole("button", { name: "Empezar Push" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
  const filas = await page.locator(".sess-head").evaluate((el) => el.querySelectorAll(":scope > div").length);
  expect(filas).toBe(1);
  const primera = page.locator("[data-ex-id]").first();
  const abrir = primera.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir.count()) await abrir.click();
  await sinDesborde(page);
});

test("día C en Navy: la sesión pasada es la de ese gym, no la de EW", async ({ page }, info) => {
  test.setTimeout(90000);
  await fijarHoy(page);
  const hist = [
    {
      date: "2026-10-20", day: "C", energy: "normal",
      logs: {
        c1: { v: "main", sets: [180, 215, 250, 275].map((w) => ({ w, r: 10, f: true, done: true })) },
        c2: { v: "main", sets: [85, 85, 85, 85].map((w) => ({ w, r: 11, f: true, done: true })) },
      },
    },
    {
      date: "2026-11-03", day: "C", energy: "normal", note: "",
      logs: {
        c1: {
          v: "main",
          note: "Estoy usando otra máquina de technogym todos los ejercicios están en kilos ",
          sets: [286.6, 330.7, 374.8, 418.9].map((w) => ({ w, r: 10, f: true, done: true })),
        },
        c2: {
          v: "alt",
          note: "technogym en kilos",
          sets: [50, 71.7, 77.2, 82.7].map((w) => ({ w, r: 14, f: true, done: true })),
        },
      },
    },
    {
      date: "2026-11-09", day: "C", energy: "normal",
      logs: { c1: { v: "main", sets: [{ w: 999, r: 8, f: true, done: true }] } },
    },
  ];
  const gyms = [
    { id: "habitual", nombre: "EW", marca: "", unidad: "lb", incremento: 5, lat: null, lng: null },
    { id: "gym-technogym", nombre: "Navy", marca: "Technogym", unidad: "kg", incremento: 5, lat: null, lng: null },
  ];
  await page.addInitScript(({ histRaw, gymsRaw, selRaw }) => {
    localStorage.setItem("trk_gymu_history_v1", histRaw);
    localStorage.setItem("trk_gymu_gyms_v1", gymsRaw);
    localStorage.setItem("trk_gymu_gym_sel_v1", selRaw);
  }, { histRaw: JSON.stringify(hist), gymsRaw: JSON.stringify(gyms), selRaw: JSON.stringify("gym-technogym") });

  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await expect(page.locator("[data-gym-id='gym-technogym']")).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: /Legs/ }).click();
  await expect(page.locator("[data-dolor-inicio]")).toHaveCount(0);
  await page.getByRole("button", { name: "Empezar Legs + Core" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();

  const c1 = page.locator("[data-ex-id='c1']");
  const abrirC1 = c1.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrirC1.count()) await abrirC1.click();
  const pasada = c1.locator("[data-sesion-pasada]");
  await expect(pasada).toBeVisible();
  await expect(pasada).toContainText("130×10");
  await expect(pasada).toContainText("190×10");
  await expect(pasada).toContainText("kg");
  await expect(pasada).not.toContainText("999");
  await expect(pasada).not.toContainText("275");
  await expect(pasada).not.toContainText("249.5");
  await expect(c1.locator("[data-sugerencia]")).toHaveCount(0);
  const peso = c1.locator("[data-set-input='peso']");
  /* Subió el peso y las series pesadas igualaron las reps de las ligeras: la siguiente arranca en el máximo. */
  await expect(peso).toHaveValue("190");
  expect(Number(await peso.inputValue()) % 10).toBe(0);
  expect(Number(await peso.inputValue())).toBeLessThanOrEqual(190);
  await expect(c1.locator("[data-etiqueta]")).toContainText("2 piernas");
  await expect(page.locator("[data-hora-inicio]")).toHaveText(/^\d{2}:\d{2}$/);
  const titulo = page.locator("[data-titulo-sesion]");
  const tituloCorto = await titulo.evaluate((el) => el.scrollWidth <= el.clientWidth + 2);
  expect(tituloCorto).toBe(true);
  const fila = await c1.locator("[data-serie-fila]").evaluate((row) => {
    const pesoEl = row.querySelector("[data-set-input='peso']");
    const repsEl = row.querySelector("[data-set-input='reps']");
    const check = row.querySelector("[data-serie-check]");
    const pr = pesoEl.getBoundingClientRect();
    const rr = repsEl.getBoundingClientRect();
    const cr = check.getBoundingClientRect();
    const box = row.getBoundingClientRect();
    const w = document.documentElement.clientWidth;
    return {
      same: Math.max(pr.top, rr.top, cr.top) - Math.min(pr.top, rr.top, cr.top) <= 2,
      inside: box.left >= -1 && box.right <= w + 1,
      pesoW: pr.width,
      repsW: rr.width,
      orden: pr.right <= rr.left + 1 && rr.right <= cr.left + 1,
      pesoCorto: pesoEl.scrollWidth <= pesoEl.clientWidth + 2,
    };
  });
  expect(fila.same).toBe(true);
  expect(fila.inside).toBe(true);
  expect(fila.orden).toBe(true);
  expect(fila.pesoW).toBeGreaterThanOrEqual(40);
  expect(fila.repsW).toBeGreaterThanOrEqual(40);
  expect(fila.pesoCorto).toBe(true);
  await scrollAboveTabs(page, peso);
  if (info.project.name === "iphone-se-light-chromium") {
    await page.screenshot({ path: "/opt/cursor/artifacts/serie-fila-se-claro.png" });
    await page.locator(".sess-head").screenshot({ path: "/opt/cursor/artifacts/header-hora-se-claro.png" });
    await c1.screenshot({ path: "/opt/cursor/artifacts/c1-total-se-claro.png" });
  }
  if (info.project.name === "iphone-se-dark-webkit") {
    await page.screenshot({ path: "/opt/cursor/artifacts/serie-fila-se-oscuro.png" });
    await page.locator(".sess-head").screenshot({ path: "/opt/cursor/artifacts/header-hora-se-oscuro.png" });
    await c1.screenshot({ path: "/opt/cursor/artifacts/c1-total-se-oscuro.png" });
  }
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/sesion-pasada-c1-claro.png" });
  await peso.click();
  await peso.fill("132");
  await expect(peso).toHaveValue("132");
  const cardBox = await c1.boundingBox();
  const linea = await pasada.boundingBox();
  const head = await page.locator(".sess-head").boundingBox();
  const tabs = await page.locator(".app-tabs").boundingBox();
  expect(linea.width).toBeGreaterThan(40);
  expect(linea.x + linea.width).toBeLessThanOrEqual(cardBox.x + cardBox.width + 2);
  expect(overlap(linea, head)).toBe(false);
  expect(overlap(linea, tabs)).toBe(false);
  expect(overlap(await peso.boundingBox(), tabs)).toBe(false);
  if (info.project.name.endsWith("-dark")) {
    const colors = await pasada.evaluate((el) => {
      const card = el.closest("[data-ex-id]");
      return { fg: getComputedStyle(el).color, bg: getComputedStyle(card).backgroundColor };
    });
    expect(contrastRatio(colors.fg, colors.bg)).toBeGreaterThanOrEqual(3);
  }
  const c8 = page.locator("[data-ex-id='c8']");
  await c8.scrollIntoViewIfNeeded();
  const abrirC8 = c8.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrirC8.count()) await abrirC8.click();
  await expect(c8).toContainText("Pantorrilla en prensa");
  await expect(c8.locator("[data-etiqueta]")).toContainText("2 piernas");
  await expect(c8.locator("[data-gif-mini] img")).toHaveAttribute("src", /lever-seated-squat-calf-raise-on-leg-press-machine/);
  const c12 = page.locator("[data-ex-id='c12']");
  await c12.scrollIntoViewIfNeeded();
  const abrirC12 = c12.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrirC12.count()) await abrirC12.click();
  await expect(c12.getByRole("button", { name: "Russian" })).toHaveCount(0);
  await expect(c12.locator("[data-pasos]")).toHaveCount(0);
  await expect(c12).toContainText("Pallof");
  if (info.project.name === "iphone-se-light-chromium") {
    await c8.screenshot({ path: "/opt/cursor/artifacts/c8-pantorrilla-se-claro.png" });
    await c12.screenshot({ path: "/opt/cursor/artifacts/c12-russian-se-claro.png" });
  }
  if (info.project.name === "iphone-se-dark-webkit") {
    await c8.screenshot({ path: "/opt/cursor/artifacts/c8-pantorrilla-se-oscuro.png" });
    await c12.screenshot({ path: "/opt/cursor/artifacts/c12-russian-se-oscuro.png" });
  }
  const c2 = page.locator("[data-ex-id='c2']");
  await c2.scrollIntoViewIfNeeded();
  await expect(c2).toContainText("Curl Femoral");
  await expect(c2).not.toContainText("de Pie");
  await expect(c2.getByRole("button", { name: /Variante:/ })).toHaveCount(0);
  await c2.getByRole("button", { name: "Abrir ejercicio" }).click();
  const pasada2 = c2.locator("[data-sesion-pasada]");
  await expect(pasada2).toContainText("38.5×11");
  await expect(c2.locator("[data-set-input='peso']")).toHaveValue("37.5");
  for (const serie of ["S1", "S2", "S3"]) await expect(c2.getByText(serie, { exact: true })).toBeVisible();
  await expect(c2.getByText("S4", { exact: true })).toHaveCount(0);
  await expect(c2.locator("[data-sugerencia]")).toHaveCount(0);
  await scrollAboveTabs(page, pasada2);
  expect(overlap(await pasada2.boundingBox(), await page.locator(".sess-head").boundingBox())).toBe(false);
  expect(overlap(await pasada2.boundingBox(), await page.locator(".app-tabs").boundingBox())).toBe(false);
});

test("pull: pares, pájaro y dominada con más asistencia", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: /Pull/ }).click();
  await page.getByRole("button", { name: "Empezar Pull" }).click();
  await page.locator("[data-esfuerzo-ask]").getByRole("radio", { name: "No" }).click();
  const ids = await page.locator("[data-ex-id]").evaluateAll((els) => els.map((el) => el.getAttribute("data-ex-id")));
  const work = ids.filter((id) => !["h4", "wEsc", "wRotE", "wRotI", "wB1", "wB2"].includes(id));
  expect(work).toEqual(["b10", "b1", "b2", "b4", "a12r", "b8", "b7", "b9"]);
  await expect(page.locator("[data-ex-id='b10']")).toContainText("más asistencia");
  await expect(page.locator("[data-seccion='Par']").first()).toContainText("75 s");
  const face = page.locator("[data-ex-id='a12r']");
  await face.scrollIntoViewIfNeeded();
  await expect(face.getByRole("radio", { name: "Face pull" })).toHaveAttribute("aria-checked", "true");
  await face.getByRole("radio", { name: "Pájaro" }).click();
  await expect(face.locator("[data-gif-mini] img")).toHaveAttribute("src", /dumbbell-incline-rear-lateral-raise\.gif/);
  await face.getByRole("radio", { name: "Polea cruzada" }).click();
  await expect(face.locator("[data-gif-mini] img")).toHaveAttribute("src", /cable-standing-cross-over-high-reverse-fly\.gif/);
  await expect(page.locator("[data-ex-id='b11']")).toHaveCount(0);
  await expect(page.locator("[data-ex-id='b5']")).toHaveCount(0);
});

test("legs: par, rueda o body saw, y los gif nuevos", async ({ page }) => {
  test.setTimeout(90000);
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: /Legs/ }).click();
  await page.getByRole("button", { name: "Empezar Legs + Core" }).click();
  await page.locator("[data-esfuerzo-ask]").getByRole("radio", { name: "No" }).click();
  const ids = await page.locator("[data-ex-id]").evaluateAll((els) => els.map((el) => el.getAttribute("data-ex-id")));
  expect(ids.filter((id) => !["h4", "wEsc", "wC1", "wC2", "wC3"].includes(id))).toEqual(["c1", "c13", "c8", "c2", "c3", "c4", "c5", "c14", "c15", "c12", "c16"]);
  await expect(page.locator("[data-ex-id='wC3']")).toContainText("Sin peso. Cuando salga fácil y sin dolor");
  await expect(page.locator("[data-seccion='Par']")).toContainText("75 s");
  const curl = page.locator("[data-ex-id='c2'] [data-gif-mini] img");
  await curl.scrollIntoViewIfNeeded();
  await expect(curl).toHaveAttribute("src", /lever-lying-leg-curl\.gif/);
  const rueda = page.locator("[data-ex-id='c14']");
  await rueda.scrollIntoViewIfNeeded();
  await expect(rueda.locator("[data-gif-mini] img")).toHaveAttribute("src", /roller-body-saw\.gif/);
  await expect(rueda.getByRole("radio", { name: "Rueda" })).toBeVisible();
  await rueda.getByRole("radio", { name: "Rueda" }).click();
  await expect(rueda.locator("[data-gif-mini] img")).toHaveAttribute("src", /wheel-rollerout\.gif/);
  await rueda.getByRole("radio", { name: "Body saw" }).click();
  await expect(rueda.locator("[data-gif-mini] img")).toHaveAttribute("src", /roller-body-saw\.gif/);
  await expect(rueda).toContainText("3×12");
  await expect(page.locator("[data-ex-id='c15']")).toContainText("rodillas o en los pies");
  await expect(page.locator("[data-ex-id='c16']")).toContainText("Ligero y con poco recorrido");
  await expect(page.locator("[data-ex-id='c16'] [data-gif-mini] img")).toHaveAttribute("src", /cable-kneeling-crunch\.gif/);
  await expect(page.locator("[data-ex-id='c11']")).toHaveCount(0);
  await expect(page.locator("[data-ex-id='c9']")).toHaveCount(0);
});

test("día A en Navy: el press sigue en polea y rompecocos ya no está en el día", async ({ page }, info) => {
  test.setTimeout(90000);
  await fijarHoy(page);
  const hist = [
    {
      date: "2026-11-12", day: "A", energy: "normal", gymId: "gym-technogym",
      logs: {
        a8: { v: "main", note: "El peso es total con dos mancuernas", sets: [44.1, 44.1, 44.1].map((w) => ({ w, r: 10, f: true, done: true })) },
      },
    },
  ];
  const gyms = [
    { id: "habitual", nombre: "EW", marca: "", unidad: "lb", incremento: 5, lat: null, lng: null },
    { id: "gym-technogym", nombre: "Navy", marca: "Technogym", unidad: "kg", incremento: 5, lat: null, lng: null },
  ];
  await page.addInitScript(({ histRaw, gymsRaw, selRaw }) => {
    localStorage.setItem("trk_gymu_history_v1", histRaw);
    localStorage.setItem("trk_gymu_gyms_v1", gymsRaw);
    localStorage.setItem("trk_gymu_gym_sel_v1", selRaw);
  }, { histRaw: JSON.stringify(hist), gymsRaw: JSON.stringify(gyms), selRaw: JSON.stringify("gym-technogym") });

  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: /Push/ }).click();
  await page.getByRole("button", { name: "Empezar Push" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();

  const a1 = page.locator("[data-ex-id='a1']");
  const abrirA1 = a1.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrirA1.count()) await abrirA1.click();
  await expect(a1.locator("[data-maquina-linea]")).toHaveText("en poleas");
  const mini = a1.locator("[data-gif-mini] img");
  await expect(mini).toHaveAttribute("src", /cable-seated-chest-press\.gif/);
  await expect(mini).not.toHaveAttribute("src", /lever-chest-press/);
  await scrollAboveTabs(page, mini);
  const miniBox = await mini.boundingBox();
  const head = await page.locator(".sess-head").boundingBox();
  const tabs = await page.locator(".app-tabs").boundingBox();
  expect(miniBox.width).toBeGreaterThanOrEqual(64);
  expect(overlap(miniBox, head)).toBe(false);
  expect(overlap(miniBox, tabs)).toBe(false);
  await mini.click();
  const grande = page.locator("[data-gif-grande] img");
  await expect(grande).toBeVisible();
  await expect(grande).toHaveAttribute("src", /cable-seated-chest-press\.gif/);
  const gBox = await grande.boundingBox();
  const vw = page.viewportSize().width;
  const vh = page.viewportSize().height;
  expect(gBox.x).toBeGreaterThanOrEqual(-1);
  expect(gBox.x + gBox.width).toBeLessThanOrEqual(vw + 1);
  expect(gBox.y).toBeGreaterThanOrEqual(-1);
  expect(gBox.y + gBox.height).toBeLessThanOrEqual(vh + 1);
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/a1-polea-grande-claro.png" });
  if (info.project.name === "iphone-se-dark-webkit") await page.screenshot({ path: "/opt/cursor/artifacts/a1-polea-grande-oscuro.png" });
  await page.locator("[data-gif-grande]").click({ position: { x: 8, y: 8 } });
  await expect(page.locator("[data-gif-grande]")).toHaveCount(0);
  await expect(page.locator("[data-ex-id='a8']")).toHaveCount(0);

  const peso = a1.locator("[data-set-input='peso']");
  await scrollAboveTabs(page, peso);
  await peso.click();
  await peso.fill("22");
  await expect(peso).toHaveValue("22");
  const pesoBox = await peso.boundingBox();
  expect(pesoBox.width).toBeGreaterThanOrEqual(40);
  expect(overlap(pesoBox, await page.locator(".sess-head").boundingBox())).toBe(false);
  expect(overlap(pesoBox, await page.locator(".app-tabs").boundingBox())).toBe(false);
  const fila = await a1.locator("[data-serie-fila]").evaluate((row) => {
    const p = row.querySelector("[data-set-input='peso']").getBoundingClientRect();
    const r = row.querySelector("[data-set-input='reps']").getBoundingClientRect();
    const c = row.querySelector("[data-serie-check]").getBoundingClientRect();
    const box = row.getBoundingClientRect();
    const w = document.documentElement.clientWidth;
    return {
      same: Math.max(p.top, r.top, c.top) - Math.min(p.top, r.top, c.top) <= 2,
      inside: box.left >= -1 && box.right <= w + 1,
    };
  });
  expect(fila.same).toBe(true);
  expect(fila.inside).toBe(true);
});

test("día A del 6 nov sin gymId sigue siendo la referencia en Navy", async ({ page }, info) => {
  test.setTimeout(90000);
  await fijarHoy(page);
  const hist = [
    {
      date: "2026-10-28", day: "A", energy: "normal",
      logs: { a1: { v: "main", sets: [{ w: 115, r: 11, f: true, done: true }] } },
    },
    {
      date: "2026-11-06", day: "A", energy: "normal", note: "",
      logs: {
        a1: {
          v: "main",
          note: "En el gym navy solo tienen poleas así que hice chest press con poleas ",
          sets: [{ w: 66.1, r: 10, f: true, done: true }, { w: 66.1, r: 10, f: true, done: true }, { w: 160, r: 8, f: true, done: true }],
        },
      },
    },
    {
      date: "2026-11-09", day: "A", energy: "normal", gymId: "habitual",
      logs: { a1: { v: "main", sets: [{ w: 999, r: 8, f: true, done: true }] } },
    },
  ];
  const gyms = [
    { id: "habitual", nombre: "EW", marca: "", unidad: "lb", incremento: 5, lat: null, lng: null },
    { id: "gym-technogym", nombre: "Navy", marca: "Technogym", unidad: "kg", incremento: 5, lat: null, lng: null },
  ];
  await page.addInitScript(({ histRaw, gymsRaw, selRaw }) => {
    localStorage.setItem("trk_gymu_history_v1", histRaw);
    localStorage.setItem("trk_gymu_gyms_v1", gymsRaw);
    localStorage.setItem("trk_gymu_gym_sel_v1", selRaw);
  }, { histRaw: JSON.stringify(hist), gymsRaw: JSON.stringify(gyms), selRaw: JSON.stringify("gym-technogym") });

  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: /Push/ }).click();
  await page.getByRole("button", { name: "Empezar Push" }).click();
  const a1 = page.locator("[data-ex-id='a1']");
  const abrir = a1.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir.count()) await abrir.click();
  const pasada = a1.locator("[data-sesion-pasada]");
  await expect(pasada).toContainText("30×10");
  await expect(pasada).not.toContainText("72.5");
  await expect(pasada).not.toContainText("160");
  await expect(pasada).not.toContainText("999");
  await expect(a1.locator("[data-set-input='peso']")).toHaveValue("30");
  await expect(a1.locator("[data-siguiente]")).toHaveText("siguiente: +1 rep");
  await scrollAboveTabs(page, pasada);
  if (info.project.name === "iphone-se-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/dia-a-6nov-se-claro.png" });
  if (info.project.name === "iphone-14-dark-webkit") await page.screenshot({ path: "/opt/cursor/artifacts/dia-a-6nov-14-oscuro.png" });

  await page.getByRole("button", { name: "Terminar sesión" }).click();
  const animo = page.locator("[data-animo]");
  const resumen = page.locator("[data-resumen-corto]");
  await expect(animo).toBeVisible();
  await expect(resumen).toBeVisible();
  const orden = await page.evaluate(() => {
    const a = document.querySelector("[data-animo]").getBoundingClientRect().top;
    const r = document.querySelector("[data-resumen-corto]").getBoundingClientRect().top;
    const lineas = document.querySelector("[data-resumen-corto]").innerText.split("\n").filter(Boolean);
    return { animoAntes: a < r, lineas: lineas.length, texto: lineas };
  });
  expect(orden.animoAntes).toBe(true);
  expect(orden.lineas).toBeGreaterThanOrEqual(2);
  expect(orden.lineas).toBeLessThanOrEqual(5);
  await expect(page.locator("[data-animo] button").first()).toBeVisible();
  await page.evaluate(() => {
    const el = document.querySelector("[data-animo]");
    const sc = document.querySelector(".app-scroll");
    if (!el || !sc) return;
    const r = el.getBoundingClientRect();
    const scR = sc.getBoundingClientRect();
    sc.scrollTop += r.top - scR.top - 12;
  });
  if (info.project.name === "iphone-se-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/resumen-corto-se-claro.png" });
  if (info.project.name === "iphone-15-pro-max-dark-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/resumen-corto-15-oscuro.png" });
});

test("b5 en Navy es chin-up con banda, sin campo de peso", async ({ page }, info) => {
  await page.addInitScript(() => {
    const gyms = [{ id: "habitual", nombre: "EW", unidad: "lb" }, { id: "gym-technogym", nombre: "Navy", unidad: "kg" }];
    localStorage.setItem("trk_gymu_gyms_v1", JSON.stringify(gyms));
    localStorage.setItem("trk_gymu_gym_sel_v1", JSON.stringify("gym-technogym"));
    const ayer = new Date();
    ayer.setDate(ayer.getDate() - 1);
    localStorage.setItem("trk_gymu_history_v1", JSON.stringify([{
      day: "B", date: ayer.toISOString().slice(0, 10), gymId: "gym-technogym",
      logs: { b10: { v: "main", note: "El asistido es con bandas de goma sin peso", sets: [{ w: 31.8, r: 6, done: true }, { w: 31.8, r: 4, done: true }, { w: 31.8, r: 4, done: true }] } },
    }]));
  });
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: /Pull/ }).click();
  await page.getByRole("button", { name: "Empezar Pull" }).click();
  await expect(page.locator("[data-ex-id='b5']")).toHaveCount(0);
  const card = page.locator("[data-ex-id='b10']");
  await card.scrollIntoViewIfNeeded();
  const abrir = card.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir.count()) await abrir.click();
  await expect(card).toContainText("Pull-up con banda");
  await expect(card).toContainText("más asistencia");
  await page.evaluate(() => {
    const el = document.querySelector("[data-ex-id='b10']");
    const sc = document.querySelector(".app-scroll");
    const head = document.querySelector(".sess-head");
    if (!el || !sc || !head) return;
    sc.scrollTop += el.getBoundingClientRect().top - head.getBoundingClientRect().bottom - 8;
  });
  const titulo = card.getByRole("button", { name: "Cerrar ejercicio" }).locator("span").first();
  const tituloOk = await titulo.evaluate((el) => el.textContent === "Pull-up con banda" && el.scrollHeight <= el.clientHeight + 2);
  expect(tituloOk).toBe(true);
  const tituloBox = await titulo.boundingBox();
  const headBox = await page.locator(".sess-head").boundingBox();
  expect(tituloBox.y).toBeGreaterThanOrEqual(headBox.y + headBox.height - 1);
  await expect(card.locator("[data-etiqueta]")).toContainText("banda, sin peso");
  await expect(card.locator("[data-set-input='peso']")).toHaveCount(0);
  await expect(card.locator("[data-set-input='reps']").first()).toBeVisible();
  await expect(card.locator("[data-gif-mini] img")).toHaveAttribute("src", /band-assisted-pull-up/);
  await expect(card.locator("[data-sesion-pasada]")).toContainText("6");
  await expect(card.locator("[data-sesion-pasada]")).not.toContainText("31.8");
  await expect(card.locator("[data-siguiente]")).not.toContainText("negativas");
  const fila = card.locator("[data-serie-fila]").first();
  const reps = fila.locator("[data-set-input='reps']");
  await reps.fill("7");
  await expect(reps).toHaveValue("7");
  const caja = await fila.evaluate((el) => {
    const r = el.getBoundingClientRect();
    const sc = document.querySelector(".app-scroll").getBoundingClientRect();
    const et = el.closest("[data-ex-id]").querySelector("[data-etiqueta]");
    return {
      dentro: r.right <= sc.right + 1 && r.left >= sc.left - 1,
      texto: !et || et.scrollWidth <= et.clientWidth + 2,
    };
  });
  expect(caja.dentro).toBe(true);
  expect(caja.texto).toBe(true);
  if (info.project.name === "iphone-se-light-chromium") await card.screenshot({ path: "/opt/cursor/artifacts/b5-banda-se-claro.png" });
  if (info.project.name === "iphone-se-dark-webkit") await card.screenshot({ path: "/opt/cursor/artifacts/b5-banda-se-oscuro.png" });
  await expect(card.getByRole("button", { name: "Libre" })).toHaveCount(0);
  await expect(card.locator("[data-pasos]")).toHaveCount(0);
  await expect(card.locator("[data-gif-mini] img")).toHaveAttribute("src", /band-assisted-pull-up/);
  await expect(card.locator("[data-set-input='peso']")).toHaveCount(0);
});

test("la vista previa de una foto se cierra con X, fuera y Escape", async ({ page }, info) => {
  const dark = /dark/.test(info.project.name);
  const foto = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAALQAAADwCAIAAAAmZtkfAAAB+0lEQVR42u3SQQkAIBQFwd/EiAYxrohXCwhe5TGwCZap1od0rSwQHIJDcAgOwSE4BIfgEByCQ4JDcAgOwSE4BIfgEByCQ3BIcAgOwSE4BIfgEByCQ3AIDgkOwSE4BIfgEByCQ3AIDsHxaK6tn4NDcAgOwSE4BIfggAMOOOCAAw444IBDcAgOwSE4BIfggAMOOOCAAw444IBDcAgOwSE4BIfgcB8OOOCAAw444IBDcAgOwSE4BIfgEBxwwAEHHHDAAQcccAgOwSE4BIfgEBxwwAEHHHDAAQcccAgOwSE4BIfgEBxwwAEHHHDAAQcccAgOwSE4BIfgEByCAw444IADDjjggAMOwSE4BIfgEByCAw444IADDjjggAMOwSE4BIfgEByCAw444IADDjjggAMOwSE4BIfgEByCQ3DAAQcccMABBxxwwCE4BIfgEByCQ3DAAQcccMABBxxwwCE4BIfgEByCQ3DAAQcccMABBxxwwCE4BIfgEByCQ3AIDjjggAMOOOCAAw44BIfgEByCQ3AIDjjggAMOOOCAAw44BIfgEByCQ3AIDjjggAMOOOCAAw44BIfgEBxKwqHg4BAcgkNwCA7BITgEh+AQHIJDgkNwCA7BITgEh+AQHIJDcEhwCA7BITgEh+AQHIJDcAgOCQ7BITgEh+AQHIJDcCimA6Y8aU0kdjYlAAAAAElFTkSuQmCC";
  await page.addInitScript(({ oscuro, foto }) => {
    localStorage.setItem("trk_gymu_theme_v1", JSON.stringify(oscuro ? "dark" : "light"));
    localStorage.setItem("trk_gymu_draft_v4", JSON.stringify({
      dayId: "A",
      energy: "normal",
      hombro: null,
      logs: { a1: { v: "main", note: "foto de la serie", sets: [], adjuntos: [{ path: foto, mime: "image/png", name: "serie.png" }] } },
      pauseMode: null,
      gymId: "habitual",
      sessionNote: "",
      sessionAdjuntos: [],
      startedAt: Date.now(),
    }));
  }, { oscuro: dark, foto });
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  const card = page.locator("[data-ex-id='a1']");
  await expect(card).toBeVisible();
  const abrir = card.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir.count()) await abrir.click();
  const ver = card.getByRole("button", { name: "Ver imagen" });
  await expect(ver.locator("img")).toBeVisible();
  const abrirFoto = () => ver.evaluate((el) => {
    const sc = document.querySelector(".app-scroll");
    const head = document.querySelector(".sess-head");
    const r = el.getBoundingClientRect();
    const limite = head ? head.getBoundingClientRect().bottom + 24 : 80;
    if (sc && r.top < limite) sc.scrollTop += r.top - limite;
    el.click();
  });
  await abrirFoto();
  const vista = page.locator("[data-adjunto-vista]");
  const cerrar = vista.getByRole("button", { name: "Cerrar" });
  const img = vista.locator("[data-adjunto-img]");
  await expect(vista).toBeVisible();
  await expect(cerrar).toBeVisible();
  await expect(img).toBeVisible();
  const caja = await page.evaluate(() => {
    const v = document.querySelector("[data-adjunto-vista]").getBoundingClientRect();
    const b = document.querySelector("[data-adjunto-cerrar]").getBoundingClientRect();
    const im = document.querySelector("[data-adjunto-img]").getBoundingClientRect();
    const sat = parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--sat")) || 0;
    const x = document.querySelector("[data-adjunto-cerrar]");
    const cs = getComputedStyle(x);
    return {
      dentro: b.top >= sat + 8 && b.left >= 0 && b.right <= v.right + 1 && b.bottom <= v.bottom,
      tam: b.width >= 44 && b.height >= 44,
      texto: x.textContent === "×" && x.scrollWidth <= x.clientWidth + 2 && x.scrollHeight <= x.clientHeight + 2,
      fueraDeFoto: b.bottom <= im.top + 1 || b.left >= im.right - 1,
      fotoDentro: im.left >= v.left - 1 && im.right <= v.right + 1 && im.top >= v.top - 1 && im.bottom <= v.bottom + 1,
      claro: cs.color,
      fondo: cs.backgroundColor,
    };
  });
  expect(caja.dentro).toBe(true);
  expect(caja.tam).toBe(true);
  expect(caja.texto).toBe(true);
  expect(caja.fueraDeFoto).toBe(true);
  expect(caja.fotoDentro).toBe(true);
  expect(contrastRatio(caja.claro, caja.fondo)).toBeGreaterThanOrEqual(4.5);
  if (info.project.name === "iphone-se-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/foto-vista-se-claro.png" });
  if (info.project.name === "iphone-se-dark-webkit") await page.screenshot({ path: "/opt/cursor/artifacts/foto-vista-se-oscuro.png" });
  const imgBox = await img.boundingBox();
  await page.waitForTimeout(450);
  await page.mouse.click(Math.max(4, imgBox.x - 12), imgBox.y + imgBox.height / 2);
  await expect(vista).toHaveCount(0);
  await abrirFoto();
  await expect(vista).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(vista).toHaveCount(0);
  await abrirFoto();
  await expect(vista).toBeVisible();
  await cerrar.click();
  await expect(vista).toHaveCount(0);
  const nota = card.locator("textarea.note-field");
  await nota.click();
  await page.locator("textarea.note-field:focus").fill("sigue la nota");
  await expect(page.locator("textarea.note-field:focus")).toHaveValue("sigue la nota");
});

test("la pregunta de esfuerzo cabe al cerrar, en el iPhone", async ({ page }, info) => {
  await page.addInitScript(() => {
    const gyms = [{ id: "habitual", nombre: "EW", unidad: "lb" }];
    localStorage.setItem("trk_gymu_gyms_v1", JSON.stringify(gyms));
    localStorage.setItem("trk_gymu_gym_sel_v1", JSON.stringify("habitual"));
  });
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  const navy = page.locator("[data-gym-id='gym-technogym']");
  await expect(navy).toBeVisible();
  await expect(navy).toContainText("Navy");
  await navy.click();
  await expect(navy).toHaveAttribute("aria-checked", "true");
  await page.getByRole("button", { name: /Pull/ }).click();
  await expect(page.locator("[data-esfuerzo-ask]")).toHaveCount(0);
  await page.getByRole("button", { name: "Empezar Pull" }).click();
  const grupo = page.locator("[data-esfuerzo-ask]");
  await expect(grupo).toBeVisible();
  await expect(grupo).toContainText("meterle más");
  const nombres = await grupo.getByRole("radio").evaluateAll((els) => els.map((el) => (el.textContent || "").trim()));
  expect(nombres).toEqual(["Sí", "No"]);
  const cabe = await grupo.getByRole("radio").evaluateAll((els) => els.every((el) => el.scrollWidth <= el.clientWidth + 2));
  expect(cabe).toBe(true);
  if (info.project.name === "iphone-se-light-chromium") await grupo.screenshot({ path: "/opt/cursor/artifacts/esfuerzo-se-claro.png" });
  if (info.project.name === "iphone-se-dark-webkit") await grupo.screenshot({ path: "/opt/cursor/artifacts/esfuerzo-se-oscuro.png" });
  await grupo.getByRole("radio", { name: "Sí" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
  await expect(grupo).toBeVisible();
  await expect(page.locator("[data-esfuerzo-extras]")).toBeVisible();
  await expect(page.locator("[data-extra='1']")).toHaveCount(0);
  await expect(page.locator("[data-ex-id='b1']")).toBeVisible();
  await page.getByRole("button", { name: "Terminar sesión" }).click();
  await expect(page.locator("[data-esfuerzo-ask]")).toHaveCount(0);
  await page.locator("[data-guardar-sesion]").click();
  await expect(page.getByLabel("Guardado")).toBeVisible();
  const guardado = await page.evaluate(() => JSON.parse(localStorage.getItem("trk_gymu_history_v1") || "[]"));
  expect(guardado[guardado.length - 1].empuje).toBe(true);
  expect(guardado[guardado.length - 1].day).toBe("B");
  await page.getByRole("button", { name: "Volver al inicio" }).click();
  await page.getByRole("button", { name: /Pull/ }).click();
  await page.getByRole("button", { name: "Empezar Pull" }).click();
  const b10 = page.locator("[data-ex-id='b10']");
  await b10.scrollIntoViewIfNeeded();
  const abrir = b10.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir.count()) await abrir.click();
  await expect(b10.locator("[data-pasos]")).toHaveCount(0);
  await expect(b10.getByRole("button", { name: /Variante:/ })).toHaveCount(0);
  if (info.project.name === "iphone-se-light-chromium") await b10.screenshot({ path: "/opt/cursor/artifacts/b5-pasos-se-claro.png" });
  if (info.project.name === "iphone-se-dark-webkit") await b10.screenshot({ path: "/opt/cursor/artifacts/b5-pasos-se-oscuro.png" });
});

test("un borrador con modo abre la rutina única y conserva las series", async ({ page }) => {
  await page.addInitScript(() => {
    const gyms = [
      { id: "habitual", nombre: "EW", unidad: "lb" },
      { id: "gym-technogym", nombre: "Navy", marca: "Technogym", unidad: "kg" },
    ];
    localStorage.setItem("trk_gymu_gyms_v1", JSON.stringify(gyms));
    localStorage.setItem("trk_gymu_gym_sel_v1", JSON.stringify("gym-technogym"));
    localStorage.setItem("trk_gymu_draft_v4", JSON.stringify({
      dayId: "C",
      energy: "relajado",
      hombro: { dolor: true, molestia: true, intensidad: 4, semana: 2 },
      pauseMode: "short",
      rutina: "",
      gymId: "gym-technogym",
      logs: {
        c1: { v: "alt", opt: "otra", sets: [{ w: 100, r: 10, done: false }, { w: 100, r: 10, done: false }] },
      },
    }));
  });
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await expect(page.locator(".sess-head")).toBeVisible();
  await expect(page.locator("[data-titulo-sesion]")).toContainText("Legs");
  await expect(page.locator(".sess-head")).toHaveAttribute("data-modo", "");
  await expect(page.locator(".sess-head")).toHaveAttribute("data-molestia", "0");
  await page.locator("[data-ajustes-abrir]").click();
  const hoja = page.locator("[data-ajustes]");
  await expect(hoja.locator("[data-modo-head]")).toContainText("Una sola rutina");
  await expect(hoja.getByRole("radio", { name: "Relajado" })).toHaveCount(0);
  await expect(hoja.getByRole("radio", { name: "Espartano" })).toHaveCount(0);
  await expect(hoja.locator("[data-molestia-panel]")).toHaveCount(0);
  await page.locator("[data-ajustes-cerrar]").click();
  const c1 = page.locator("[data-ex-id='c1']");
  await c1.scrollIntoViewIfNeeded();
  const abrir = c1.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir.count()) await abrir.click();
  await expect(c1).toContainText("Prensa de Pierna");
  await expect(c1).not.toContainText("1 Pierna");
  await expect(c1.locator("[data-pasos]")).toHaveCount(0);
  await expect(c1.getByRole("button", { name: /Variante:/ })).toHaveCount(0);
  await c1.getByRole("button", { name: "Más", exact: true }).click();
  await expect(c1.getByRole("button", { name: /Variante:/ })).toHaveCount(0);
  for (const serie of ["S1", "S2", "S3"]) await expect(c1.getByText(serie, { exact: true })).toBeVisible();
  await expect(c1.getByText("S4", { exact: true })).toHaveCount(0);
});

test("sin gym: empezar sin gym, anotar, marcar y guardar en la meta", async ({ page }, info) => {
  test.setTimeout(120000);
  await page.goto("/");
  const entrada = page.locator("[data-hoy] [data-sin-gym]");
  await expect(entrada).toBeVisible();
  await expect(page.locator("[data-gym-picker]")).toHaveCount(0);
  await expect(page.locator("[data-hoy]")).not.toContainText("Marca");
  await expect(page.locator("[data-hoy]")).not.toContainText("Technogym");
  const entradaBox = await entrada.boundingBox();
  const tabsHome = await box(page.locator(".app-tabs"));
  const headHome = await box(page.locator("[data-home-head]"));
  expect(overlap(entradaBox, tabsHome)).toBe(false);
  expect(overlap(entradaBox, headHome)).toBe(false);
  const entradaCorta = await entrada.evaluate((el) => [...el.querySelectorAll("div")].every((d) => d.scrollWidth <= d.clientWidth + 4));
  expect(entradaCorta).toBe(true);
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/sin-gym-home.png" });

  await page.locator("[data-tab='pesas']").click();
  await expect(page.locator("[data-sin-gym]")).toBeVisible();
  await expect(page.locator("[data-gym-picker]")).toBeVisible();
  await expect(page.locator("[data-gym-id='habitual']")).toBeVisible();
  await page.locator("[data-tab='home']").click();

  await entrada.click();
  const panel = page.locator("[data-sin-gym-panel]");
  await expect(panel).toBeVisible();
  await expect(panel.getByRole("radio", { name: /Relajado|Normal|Intermedio|Espartano/ })).toHaveCount(0);
  await expect(panel.locator("[data-gym-id]")).toHaveCount(0);
  const empezar = panel.locator("[data-sin-gym-empezar]");
  await expect(empezar).toBeDisabled();
  await panel.getByRole("radio", { name: "No" }).click();
  await expect(empezar).toBeEnabled();
  await scrollAboveTabs(page, empezar);
  await empezar.click();

  const head = page.locator(".sess-head");
  await expect(head).toBeVisible();
  await expect(head).toHaveAttribute("data-dia", "S");
  const headH = await head.evaluate((el) => el.getBoundingClientRect().height);
  expect(headH).toBeLessThan(96);
  const hora = head.locator("[data-hora-inicio]");
  await expect(hora).toBeVisible();
  await expect(hora).toHaveText(/^\d{2}:\d{2}$/);
  const horaBox = await hora.boundingBox();
  const titulo = head.locator("[data-titulo-sesion]");
  const tituloBox = await titulo.boundingBox();
  expect(horaBox.x).toBeGreaterThan(tituloBox.x + tituloBox.width - 2);
  expect(overlap(horaBox, tituloBox)).toBe(false);
  const tituloOk = await titulo.evaluate((el) => el.scrollWidth <= el.clientWidth + 2);
  expect(tituloOk).toBe(true);

  const primera = page.locator("[data-ex-id='sg6']");
  await expect(primera).toHaveAttribute("data-abierto", "1");
  await expect(primera.locator("[data-set-input='peso']")).toHaveCount(0);
  await expect(primera.locator("[data-unidad]")).toHaveCount(0);
  await expect(primera.locator("[data-maquina-linea]")).toHaveCount(0);
  const notaTrasSeries = await primera.evaluate((el) => {
    const fila = el.querySelector("[data-serie-fila]");
    const note = el.querySelector("textarea.note-field");
    if (!fila || !note) return false;
    return (fila.compareDocumentPosition(note) & Node.DOCUMENT_POSITION_FOLLOWING) !== 0;
  });
  expect(notaTrasSeries).toBe(true);
  const nota = primera.locator("textarea.note-field");
  await scrollAboveTabs(page, nota);
  await nota.click();
  await nota.fill("viaje sin dolor");
  await expect(nota).toHaveValue("viaje sin dolor");
  const notePanel = page.locator("[data-note-panel]").filter({ has: page.locator("textarea:focus") });
  const noteBox = await notePanel.locator("textarea").boundingBox();
  const icons = await notePanel.locator("[data-note-icons]").boundingBox();
  expect(overlap(noteBox, icons)).toBe(false);

  const reps = primera.locator("[data-set-input='reps']").first();
  await scrollAboveTabs(page, reps);
  await reps.click();
  await reps.fill("7");
  await expect(reps).toHaveValue("7");
  const repBox = await reps.boundingBox();
  const check = primera.getByRole("button", { name: "Listo serie 1" });
  const checkBox = await check.boundingBox();
  expect(repBox.width).toBeGreaterThanOrEqual(40);
  expect(overlap(repBox, checkBox)).toBe(false);
  expect(overlap(repBox, await head.boundingBox())).toBe(false);
  expect(overlap(repBox, await page.locator(".app-tabs").boundingBox())).toBe(false);
  await check.click();
  await primera.getByRole("button", { name: "Listo serie 2" }).click();
  await expect(primera).toHaveAttribute("data-estado", "listo");
  await expect(page.locator("[data-ex-id='sg7']")).toHaveAttribute("data-abierto", "1");
  const headH2 = await head.evaluate((el) => el.getBoundingClientRect().height);
  expect(Math.abs(headH2 - headH)).toBeLessThan(2);

  const ids = await page.locator("[data-ex-id]").evaluateAll((els) => els.map((el) => el.getAttribute("data-ex-id")));
  expect(ids).toEqual(["sg6", "sg7", "sg8", "sg9", "sg1", "sg2", "sg3", "sg4", "sg5"]);
  for (const id of ids) {
    const card = page.locator("[data-ex-id='" + id + "']");
    if (await card.getAttribute("data-abierto") !== "1") {
      await card.getByRole("button", { name: "Abrir ejercicio" }).click();
    }
    await expect(card.locator("[data-set-input='peso']")).toHaveCount(0);
    await expect(card.locator("[data-unidad]")).toHaveCount(0);
    await expect(card.locator("[data-maquina-linea]")).toHaveCount(0);
    await expect(card.locator("[data-dolor-ex]")).toHaveCount(0);
    const texto = (await card.innerText()).toLowerCase();
    expect(texto).not.toMatch(/\bkg\b|\blbs?\b|pila|stack/);
    const mini = card.locator("[data-gif-mini]");
    await expect(mini, id).toBeVisible();
    await expect.poll(async () => mini.locator("img").evaluate((img) => img.complete && img.naturalWidth > 0), { timeout: 8000 }).toBe(true);
    const miniBox = await mini.boundingBox();
    const fila = card.locator("[data-serie-fila]").first();
    if (await fila.count()) expect(overlap(miniBox, await fila.boundingBox()), id).toBe(false);
    const reloj = card.locator("[data-vuelta-timer]");
    if (await reloj.count()) expect(overlap(miniBox, await reloj.boundingBox()), id).toBe(false);
    const palomita = card.locator("[data-serie-check]");
    if (await palomita.count()) expect(overlap(miniBox, await palomita.boundingBox()), id).toBe(false);
    if (id === "sg6" || id === "sg9") {
      await mini.click();
      const grande = page.locator("[data-gif-grande]");
      await expect(grande).toBeVisible();
      const gBox = await grande.locator("img").boundingBox();
      const vw = page.viewportSize().width;
      expect(gBox.width / vw).toBeGreaterThan(0.85);
      await grande.click({ position: { x: 8, y: 8 } });
      await expect(grande).toHaveCount(0);
      if (info.project.name === "iphone-14-light-chromium") {
        await page.evaluate((exId) => {
          const node = document.querySelector("[data-ex-id='" + exId + "']");
          const sc = document.querySelector(".app-scroll");
          const ses = document.querySelector(".sess-head");
          if (!node || !sc) return;
          const headH = ses ? ses.getBoundingClientRect().height : 0;
          const r = node.getBoundingClientRect();
          const scR = sc.getBoundingClientRect();
          sc.scrollTop += r.top - scR.top - headH - 8;
        }, id);
        await page.screenshot({ path: "/opt/cursor/artifacts/sin-gym-" + id + ".png" });
      }
    }
  }

  const plancha = page.locator("[data-ex-id='sg5']");
  await expect(plancha.locator("[data-vuelta-timer]")).toBeVisible();
  await expect(plancha.locator("[data-set-input='reps']").first()).toBeVisible();
  await plancha.getByRole("button", { name: "Empezar" }).click();
  await expect(plancha.locator("[data-reloj-corriendo='1']")).toBeVisible();
  const planchaGif = await plancha.locator("[data-gif-mini]").boundingBox();
  const planchaReloj = await plancha.locator("[data-vuelta-timer]").boundingBox();
  const planchaCheck = await plancha.locator("[data-serie-check]").boundingBox();
  expect(overlap(planchaGif, planchaReloj)).toBe(false);
  expect(overlap(planchaGif, planchaCheck)).toBe(false);
  expect(overlap(planchaReloj, planchaCheck)).toBe(false);
  if (info.project.name === "iphone-14-light-chromium") {
    await page.evaluate(() => {
      const node = document.querySelector("[data-ex-id='sg5']");
      const sc = document.querySelector(".app-scroll");
      const ses = document.querySelector(".sess-head");
      if (!node || !sc) return;
      const headH = ses ? ses.getBoundingClientRect().height : 0;
      const r = node.getBoundingClientRect();
      const scR = sc.getBoundingClientRect();
      sc.scrollTop += r.top - scR.top - headH - 8;
    });
    await page.screenshot({ path: "/opt/cursor/artifacts/sin-gym-plancha.png" });
  }

  await page.locator("[data-ajustes-abrir]").click();
  const hoja = page.locator("[data-ajustes]");
  await expect(hoja).toBeVisible();
  await expect(hoja.locator("[data-gym-id]")).toHaveCount(0);
  await expect(hoja).not.toContainText("Espartano");
  await expect(hoja).not.toContainText("Normal");
  await expect(hoja).not.toContainText("Marca");
  await expect(hoja).toContainText("Sin equipo");
  await page.locator("[data-ajustes-cerrar]").click();

  const lag = await page.evaluate(() => new Promise((resolve) => {
    const sc = document.querySelector(".app-scroll");
    const t0 = performance.now();
    let first = 0;
    const onScroll = () => { if (!first) first = performance.now(); };
    sc.addEventListener("scroll", onScroll, { passive: true });
    sc.scrollTo({ top: 360, behavior: "auto" });
    requestAnimationFrame(() => requestAnimationFrame(() => {
      sc.removeEventListener("scroll", onScroll);
      resolve({ ms: (first || performance.now()) - t0, top: sc.scrollTop });
    }));
  }));
  expect(lag.top).toBeGreaterThan(40);
  expect(lag.ms).toBeLessThan(250);

  await page.getByRole("button", { name: "Terminar sesión" }).click();
  await expect(page.getByText("Sin equipo")).toBeVisible();
  await expect(page.locator("body")).not.toContainText("mantén los pesos");
  const guardar = page.locator("[data-guardar-sesion]");
  await scrollAboveTabs(page, guardar);
  await guardar.click();
  await expect(page.getByLabel("Guardado")).toBeVisible();
  const guardado = await page.evaluate(() => JSON.parse(localStorage.getItem("trk_gymu_history_v1") || "[]"));
  const sesion = guardado[guardado.length - 1];
  expect(sesion.day).toBe("S");
  expect(sesion.sinGym).toBe(true);
  expect(sesion.gymId || "").toBe("");
  expect(JSON.stringify(sesion.logs.sg6.note)).toContain("viaje sin dolor");
  expect(sesion.logs.sg6.sets.filter((s) => s && s.done).length).toBe(2);
  expect(sesion.logs.sg6.sets.every((s) => !(Number(s.w) > 0))).toBe(true);

  await page.locator("[data-tab='home']").click();
  await expect(page.locator("[data-meta-semanal]")).toContainText("1/4");
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/sin-gym-meta.png" });
});
