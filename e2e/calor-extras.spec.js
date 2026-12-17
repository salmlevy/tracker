import { expect, test } from "@playwright/test";

const CALOR = {
  Push: ["h4", "wEsc", "wRotE", "wRotI", "wA1", "wA2"],
  Pull: ["h4", "wEsc", "wRotE", "wRotI", "wB1", "wB2"],
  "Legs + Core": ["h4", "wEsc", "wC1", "wC2", "wC3"],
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
  test.setTimeout(180000);
  await page.addInitScript(() => { try { localStorage.removeItem("trk_gymu_draft_v4"); } catch { /* seguir */ } });
  for (const [nombre, ids] of Object.entries(CALOR)) {
    await empezar(page, nombre);
    for (const id of ids) {
      const img = page.locator("[data-ex-id='" + id + "'] [data-gif-mini] img");
      await img.scrollIntoViewIfNeeded();
      await expect(img).toHaveAttribute("src", /\.gif/);
      const caja = await page.locator("[data-ex-id='" + id + "'] [data-gif-mini]").boundingBox();
      expect(caja.width, id).toBeGreaterThan(60);
      expect(caja.height, id).toBeGreaterThan(60);
    }
    await expect.poll(async () => page.evaluate((wanted) => wanted.filter((id) => {
      const img = document.querySelector("[data-ex-id='" + id + "'] [data-gif-mini] img");
      return !!(img && img.complete && img.naturalWidth > 0);
    }).length, ids), { timeout: 20000 }).toBe(ids.length);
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

test("al empezar, sí sube solo esta sesión y no agrega otro ejercicio", async ({ page }, info) => {
  test.setTimeout(90000);
  await page.goto("/");
  const opciones = page.locator("[data-hoy-opciones]");
  await expect(opciones).toBeVisible();
  await expect(opciones).toContainText("Push");
  await expect(opciones).toContainText("Pull");
  await expect(opciones).toContainText("Legs");
  await expect(opciones).toContainText("Resistencia");
  await expect(page.getByRole("button", { name: "Cambiar día" })).toHaveCount(0);
  await empezar(page, "Push");
  const ask = page.locator("[data-esfuerzo-ask]");
  await expect(ask).toBeVisible();
  await expect(ask).toContainText("meterle más");
  await ask.getByRole("radio", { name: "Sí" }).click();
  await expect(ask).toBeVisible();
  await expect(page.locator("[data-esfuerzo-extras]")).toBeVisible();
  await expect(page.locator("[data-ex-id='a1']")).toBeVisible();
  await expect(page.locator("[data-extra='1']")).toHaveCount(0);
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/meterle-mas-claro.png" });
  await page.locator("[data-serie-check]").first().click();
  await page.getByRole("button", { name: "Terminar sesión" }).click();
  await expect(page.locator("[data-esfuerzo-ask]")).toHaveCount(0);
  await page.locator("[data-guardar-sesion]").click();
  await expect(page.getByLabel("Guardado")).toBeVisible();
  const guardado = await page.evaluate(() => JSON.parse(localStorage.getItem("trk_gymu_history_v1") || "[]"));
  const sesion = guardado[guardado.length - 1];
  expect(sesion.empuje).toBe(true);
  expect(sesion.day).toBe("A");
  expect(sesion.logs.a7).toBeUndefined();
});
