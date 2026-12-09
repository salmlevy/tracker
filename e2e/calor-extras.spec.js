import { expect, test } from "@playwright/test";

const CALOR = {
  Push: ["h4", "wEsc", "wA1", "wA2"],
  Pull: ["h4", "wEsc", "wB1", "wB2"],
  "Legs + Core": ["h4", "wEsc", "wC1", "wC2"],
};

async function empezar(page, nombre) {
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: new RegExp(nombre === "Legs + Core" ? "Legs" : nombre) }).click();
  await page.getByRole("button", { name: "Empezar " + nombre }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
}

async function gifVisible(img) {
  await expect(img).toHaveCount(1);
  await expect.poll(async () => img.evaluate((el) => (el.complete && el.naturalWidth) || 0), { timeout: 15000 }).toBeGreaterThan(0);
}

test("cada calentamiento muestra su gif y se puede ampliar", async ({ page }, info) => {
  test.setTimeout(120000);
  for (const [nombre, ids] of Object.entries(CALOR)) {
    await empezar(page, nombre);
    for (const id of ids) {
      const card = page.locator("[data-ex-id='" + id + "']");
      await card.scrollIntoViewIfNeeded();
      const img = card.locator("[data-gif-mini] img");
      await gifVisible(img);
      const src = await img.getAttribute("src");
      expect(src, id).toMatch(/\.gif/);
      const caja = await card.locator("[data-gif-mini]").boundingBox();
      expect(caja.width).toBeGreaterThan(60);
      expect(caja.height).toBeGreaterThan(60);
    }
  }
  await empezar(page, "Push");
  const mini = page.locator("[data-ex-id='wA1'] [data-gif-mini]");
  await mini.scrollIntoViewIfNeeded();
  await mini.click();
  const grande = page.locator("[data-gif-grande] img");
  await gifVisible(grande);
  await expect(grande).toHaveAttribute("src", /isometric-chest-squeeze\.gif/);
  if (info.project.name === "iphone-14-light-chromium") {
    await page.screenshot({ path: "/opt/cursor/artifacts/calor-gif-ampliado-claro.png" });
  }
  if (info.project.name === "iphone-14-dark-chromium") {
    await page.screenshot({ path: "/opt/cursor/artifacts/calor-gif-ampliado-oscuro.png" });
  }
  await page.locator("[data-gif-grande]").click({ position: { x: 8, y: 8 } });
  await expect(page.locator("[data-gif-grande]")).toHaveCount(0);
});

async function alinear(page, id) {
  await page.locator("[data-ex-id='" + id + "']").evaluate((node) => {
    const sc = node.closest(".app-scroll") || document.querySelector(".app-scroll");
    const head = document.querySelector(".sess-head");
    const bajo = head ? head.getBoundingClientRect().bottom : 0;
    if (!sc) return;
    sc.scrollTop += node.getBoundingClientRect().top - bajo - 8;
  });
}

test("sí vuelve a la sesión con el extra, el más suma y la cruz quita", async ({ page }, info) => {
  test.setTimeout(90000);
  await empezar(page, "Push");
  await expect(page.locator("[data-agregar-extra]")).toHaveCount(0);
  await expect(page.locator("[data-quitar-extra]")).toHaveCount(0);
  await page.locator("[data-serie-check]").first().click();
  await page.getByRole("button", { name: "Terminar sesión" }).click();
  await page.locator("[data-esfuerzo-cierre]").getByRole("radio", { name: "Sí" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
  await expect(page.locator("[data-esfuerzo-cierre]")).toHaveCount(0);
  const a4 = page.locator("[data-ex-id='a4']");
  await expect(a4).toBeVisible();
  await expect(a4).toHaveAttribute("data-extra", "1");
  await expect(a4).toContainText("Elev. Frontales");
  await gifVisible(a4.locator("[data-gif-mini] img"));
  await expect(a4.locator("[data-quitar-extra]")).toBeVisible();
  await expect(page.locator("[data-ex-id='a1'] [data-quitar-extra]")).toHaveCount(0);
  await expect(page.locator("[data-ex-id='a7']")).toHaveCount(0);
  const mas = page.locator("[data-agregar-extra]");
  await expect(mas).toBeVisible();
  await expect(mas).toContainText("Agregar otro extra");
  await alinear(page, "a4");
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/extra-sesion-claro.png" });
  if (info.project.name === "iphone-14-dark-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/extra-sesion-oscuro.png" });
  if (info.project.name === "iphone-14-dark-webkit") await page.screenshot({ path: "/opt/cursor/artifacts/extra-sesion-oscuro-webkit.png" });
  await mas.click();
  const a7 = page.locator("[data-ex-id='a7']");
  await expect(a7).toBeVisible();
  await expect(a7).toContainText("Crossover");
  await gifVisible(a7.locator("[data-gif-mini] img"));
  await expect(page.locator("[data-agregar-extra]")).toHaveCount(0);
  await expect(page.locator("[data-extras-completos]")).toBeVisible();
  await a7.locator("[data-quitar-extra]").click();
  await expect(a7).toHaveCount(0);
  await expect(page.locator("[data-agregar-extra]")).toBeVisible();
  await alinear(page, "a4");
  const peso = a4.locator("[data-set-input='peso']").first();
  await expect(peso).toHaveValue("12.5");
  await peso.fill("15");
  await peso.blur();
  await a4.getByRole("button", { name: "Listo serie 1" }).click();
  await expect(a4).toContainText("15");
  await page.getByRole("button", { name: "Terminar sesión" }).click();
  await expect(page.locator("[data-esfuerzo-cierre]")).toHaveCount(0);
  await page.locator("[data-guardar-sesion]").click();
  await expect(page.getByLabel("Guardado")).toBeVisible();
  const guardado = await page.evaluate(() => JSON.parse(localStorage.getItem("trk_gymu_history_v1") || "[]"));
  const sesion = guardado[guardado.length - 1];
  expect(sesion.empuje).toBe(true);
  expect(sesion.day).toBe("A");
  expect(sesion.logs.a4.sets[0].done).toBe(true);
  expect(sesion.logs.a4.sets[0].u).toBe("kg");
  expect(sesion.logs.a4.sets[0].wv).toBe(15);
  expect(sesion.logs.a7).toBeUndefined();
});
