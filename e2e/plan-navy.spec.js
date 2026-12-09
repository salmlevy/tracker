import { expect, test } from "@playwright/test";

const TECHNO = "gym-technogym";

test("día C en Navy: la prensa no pasa de 190 kg y el gif es el de la máquina", async ({ page }, info) => {
  test.setTimeout(90000);
  await page.clock.install({ time: new Date("2026-12-08T18:00:00Z") });
  await page.addInitScript(({ techno }) => {
    const hecho = (w, r) => ({ w, r, done: true, f: true });
    const gyms = [
      { id: "habitual", nombre: "EW", unidad: "lb", incremento: 5 },
      { id: techno, nombre: "Navy", marca: "Technogym", unidad: "kg", incremento: 5 },
    ];
    const hist = [
      {
        date: "2026-10-20T18:00:00",
        day: "C",
        gymId: "habitual",
        logs: { c1: { v: "main", sets: [hecho(275, 12)] }, c11: { v: "main", sets: [hecho(80, 12)] } },
      },
      {
        date: "2026-11-16T18:00:00",
        day: "C",
        gymId: techno,
        logs: {
          c1: { v: "main", sets: [hecho(330.7, 12), hecho(330.7, 12)] },
          c8: { v: "main", sets: [hecho(220.5, 12)] },
          c11: { v: "main", sets: [hecho(88.2, 12)] },
        },
      },
      {
        date: "2026-11-20T18:00:00",
        day: "B",
        gymId: techno,
        logs: { b1: { v: "main", sets: [hecho(100, 10)] } },
      },
      {
        date: "2026-12-02T18:00:00",
        day: "B",
        gymId: techno,
        logs: { b1: { v: "main", sets: [hecho(100, 10)] } },
      },
    ];
    localStorage.setItem("trk_gymu_gyms_v1", JSON.stringify(gyms));
    localStorage.setItem("trk_gymu_gym_sel_v1", JSON.stringify(techno));
    localStorage.setItem("trk_gymu_history_v1", JSON.stringify(hist));
  }, { techno: TECHNO });

  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  const legs = page.getByRole("button", { name: /Legs/ });
  await legs.scrollIntoViewIfNeeded();
  await expect(legs).toContainText("TE TOCA");
  await expect(page.getByRole("button", { name: /Pull/ })).toContainText("hace 18");
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/plan-inicio-claro.png" });
  if (info.project.name === "iphone-14-dark-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/plan-inicio-oscuro.png" });

  await legs.click();
  await page.getByRole("button", { name: "Empezar Legs + Core" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
  const c1 = page.locator("[data-ex-id='c1']");
  await c1.scrollIntoViewIfNeeded();
  const abrir = c1.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir.count()) await abrir.click();
  const peso = c1.locator("[data-set-input='peso']").first();
  await expect(peso).toHaveValue("120");
  const mostrado = Number(await peso.inputValue());
  expect(mostrado).toBeLessThanOrEqual(190);
  expect(mostrado % 10).toBe(0);
  await expect(c1.locator("[data-gif-mini] img")).toHaveAttribute("src", /lever-horizontal-one-leg-press\.gif/);
  await expect.poll(async () => c1.locator("[data-gif-mini] img").evaluate((el) => (el.complete && el.naturalWidth) || 0), { timeout: 15000 }).toBeGreaterThan(0);
  for (const serie of ["S1", "S2", "S3", "S4"]) await expect(c1.getByText(serie, { exact: true })).toBeVisible();
  await expect(c1.locator("[data-pasos]")).toHaveCount(0);
  await expect(c1.getByRole("button", { name: /Variante:/ })).toHaveCount(0);
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/plan-c1-claro.png" });
  if (info.project.name === "iphone-14-dark-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/plan-c1-oscuro.png" });

  const c8 = page.locator("[data-ex-id='c8']");
  await c8.scrollIntoViewIfNeeded();
  const abrir8 = c8.getByRole("button", { name: "Abrir ejercicio" });
  if (await abrir8.count()) await abrir8.click();
  await expect(c8.locator("[data-gif-mini] img")).toHaveAttribute("src", /lever-seated-squat-calf-raise-on-leg-press-machine\.gif/);
  await c8.locator("[data-gif-mini]").click();
  const grande = page.locator("[data-gif-grande] img");
  await expect(grande).toBeVisible();
  await expect.poll(async () => grande.evaluate((el) => (el.complete && el.naturalWidth) || 0), { timeout: 15000 }).toBeGreaterThan(0);
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/plan-c8-gif-claro.png" });
  if (info.project.name === "iphone-14-dark-webkit") await page.screenshot({ path: "/opt/cursor/artifacts/plan-c8-gif-oscuro.png" });
  await page.locator("[data-gif-grande]").click({ position: { x: 8, y: 8 } });

  await page.locator("[data-serie-check]").first().click();
  await page.getByRole("button", { name: "Terminar sesión" }).click();
  await page.locator("[data-esfuerzo-cierre]").getByRole("radio", { name: "Sí" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
  await expect(page.locator("[data-ex-id='c6']")).toBeVisible();
  await expect(page.locator("[data-agregar-extra]")).toBeVisible();
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/plan-extra-claro.png" });
  if (info.project.name === "iphone-14-dark-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/plan-extra-oscuro.png" });
});
