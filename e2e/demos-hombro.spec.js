import { expect, test } from "@playwright/test";

async function openPush(page) {
  await page.goto("/");
  await page.locator("[data-tab='pesas']").click();
  await page.getByRole("button", { name: /Push/ }).click();
  await page.getByRole("button", { name: "Empezar Push" }).click();
  await expect(page.locator(".sess-head")).toBeVisible();
}

test("el calentamiento isométrico muestra su gif y la referencia", async ({ page }, info) => {
  await openPush(page);

  const h4 = page.locator("[data-ex-id='h4']");
  await h4.scrollIntoViewIfNeeded();
  const h4Gif = h4.locator("[data-gif-mini] img");
  await expect(h4Gif).toHaveAttribute("src", /\/previews\/h4\.gif/);
  await expect.poll(async () => h4Gif.evaluate((el) => el.naturalWidth || 0)).toBeGreaterThan(0);
  await h4.locator("[data-gif-mini]").click();
  const grande = page.locator("[data-gif-grande] img");
  await expect(grande).toHaveAttribute("src", /\/previews\/h4\.gif/);
  await expect.poll(async () => grande.evaluate((el) => el.naturalWidth || 0)).toBeGreaterThan(0);
  await page.locator("[data-gif-grande]").click({ position: { x: 8, y: 8 } });
  await expect(page.locator("[data-gif-grande]")).toHaveCount(0);
  await h4.getByRole("button", { name: "Técnica y notas" }).click();
  const ref = h4.getByRole("link", { name: "Referencia: Isométrico de abducción en pared" });
  await expect(ref).toHaveAttribute("href", "https://www.columbiadoctors.org/health-library/multimedia/shoulder-abduction-isometric-1/");
  await expect(h4.locator("[data-demo-nota]")).toHaveCount(0);
  await expect(h4.locator("[data-tips]")).toContainText("Codo a 90° y la palma como para dar la mano");
  await expect(h4.locator("[data-tips]")).toContainText("Antebrazo y codo cerca de la pared. Empuja el codo");
  await expect(h4.locator("[data-tips]")).not.toContainText("Dorso de la mano");
  const refBox = await ref.boundingBox();
  expect(refBox.height).toBeGreaterThanOrEqual(44);
  expect(refBox.width).toBeGreaterThanOrEqual(44);

  const esc = page.locator("[data-ex-id='wEsc']");
  await esc.scrollIntoViewIfNeeded();
  await esc.getByRole("button", { name: "Técnica y notas" }).click();
  const escGif = esc.locator("[data-gif-mini] img");
  await expect(escGif).toHaveAttribute("src", /\/previews\/wEsc\.gif/);
  await expect.poll(async () => escGif.evaluate((el) => el.naturalWidth || 0)).toBeGreaterThan(0);
  await expect(esc.locator("[data-tips]")).toContainText("sin peso");
  await expect(esc).toContainText("Apriete de escápulas");

  if (info.project.name === "iphone-14-light-chromium") {
    const alinear = (id) => page.locator("[data-ex-id='" + id + "']").evaluate((node) => {
      const sc = node.closest(".app-scroll");
      const head = document.querySelector(".sess-head");
      const bajo = head ? head.getBoundingClientRect().bottom : 0;
      sc.scrollTop += node.getBoundingClientRect().top - bajo - 8;
    });
    await alinear("h4");
    await page.screenshot({ path: "/opt/cursor/artifacts/ficha-h4-columbia-iphone14.png" });
    await alinear("wEsc");
    await page.screenshot({ path: "/opt/cursor/artifacts/ficha-escapulas-iphone14.png" });
  }
});
