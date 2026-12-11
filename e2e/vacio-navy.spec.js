import { expect, test } from "@playwright/test";

test("navegador limpio: Navy en kg, sin culpa, y el día A con un solo peso", async ({ page }, info) => {
  test.setTimeout(90000);
  await page.goto("/");
  await expect(page.locator("body")).not.toContainText("Ayer no se pudo");
  await expect(page.locator("body")).not.toContainText("14 nov");
  await expect(page.locator("body")).not.toContainText("Regreso del trote");
  await expect(page.locator("[data-sin-gym]")).toBeVisible();
  await expect(page.locator("[data-meta-semanal]")).toContainText("Esta semana");
  await expect(page.locator("[data-meta-semanal]")).toContainText("0/4");
  await expect(page.locator("[data-meta-semanal]")).not.toContainText("rumbo al");
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/vacio-inicio.png" });

  await page.locator("[data-tab='pesas']").click();
  const navy = page.locator("[data-gym-id='gym-technogym']");
  await expect(navy).toHaveAttribute("aria-checked", "true");
  await expect(navy).toContainText("kg");
  await expect(page.locator("[data-gym-id='habitual']")).toHaveAttribute("aria-checked", "false");
  await expect(page.getByRole("button", { name: /Push/ })).toContainText("sin registro");
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/vacio-gym.png" });

  await page.getByRole("button", { name: /Push/ }).click();
  await page.getByRole("button", { name: "Empezar Push" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();

  const revisar = async (id, peso, reps) => {
    const card = page.locator("[data-ex-id='" + id + "']");
    await card.scrollIntoViewIfNeeded();
    const abrir = card.getByRole("button", { name: "Abrir ejercicio" });
    if (await abrir.count()) await abrir.click();
    await expect(card.locator("[data-set-input='peso']").first()).toHaveValue(peso);
    await expect(card.locator("[data-set-input='reps']").first()).toHaveValue(reps);
    const pesos = await card.evaluate((el) => {
      const out = [];
      el.querySelectorAll("[data-set-input='peso']").forEach((n) => out.push(n.value));
      el.querySelectorAll("span").forEach((n) => {
        const m = (n.textContent || "").trim().match(/^(\d+(?:\.\d+)?)×(\d+)$/);
        if (m) out.push(m[1]);
      });
      return out;
    });
    expect(pesos.length).toBeGreaterThanOrEqual(3);
    expect(new Set(pesos).size).toBe(1);
    await expect(card.getByRole("button", { name: /Variante:/ })).toHaveCount(0);
    for (const serie of ["S1", "S2", "S3"]) await expect(card.getByText(serie, { exact: true })).toBeVisible();
    await expect(card.getByText("S4", { exact: true })).toHaveCount(0);
  };

  const alTitulo = async (id) => {
    await page.evaluate((exId) => {
      const el = document.querySelector("[data-ex-id='" + exId + "']");
      const sc = document.querySelector(".app-scroll");
      const head = document.querySelector(".sess-head");
      if (!el || !sc) return;
      const headH = head ? head.getBoundingClientRect().height : 0;
      const r = el.getBoundingClientRect();
      const scR = sc.getBoundingClientRect();
      sc.scrollTop += r.top - scR.top - headH - 8;
    }, id);
  };
  await revisar("a6", "32.5", "12");
  await alTitulo("a6");
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/vacio-inclinado.png" });
  await revisar("a10", "32.5", "8");
  await alTitulo("a10");
  if (info.project.name === "iphone-14-light-chromium") await page.screenshot({ path: "/opt/cursor/artifacts/vacio-fondos.png" });
});
