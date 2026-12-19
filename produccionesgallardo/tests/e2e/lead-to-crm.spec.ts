import { expect, test } from "@playwright/test";
import { future, login, trackErrors } from "./helpers";

test("un cliente cotiza desde el catálogo y el equipo de ventas ve el lead en el CRM", async ({ page }) => {
  const errors = trackErrors(page);
  const name = `Cliente E2E ${Date.now().toString(36)}`;
  // Número único por corrida: el mismo WhatsApp reutilizaría (y renombraría) al cliente existente.
  const phone = `099${String(Date.now()).slice(-7)}`;

  // Vista 2 → 3: elegir un equipo del catálogo
  await page.goto("/catalogo");
  await page.getByPlaceholder(/Buscar equipo/).fill("pantalla");
  await page.locator("main button.panel").first().click();
  await page.getByText("Incluir en mi cotización").click();
  await expect(page).toHaveURL(/\/cotizar/);

  // Paso 1: evento
  await page.getByRole("button", { name: "Corporativo" }).click();
  const dates = page.locator('input[type="datetime-local"]');
  await dates.nth(0).fill(future(45, "08:00"));
  await dates.nth(1).fill(future(45, "18:00"));
  await page.getByRole("button", { name: /Continuar/ }).click();

  // Paso 2: equipos (ya viene uno preseleccionado)
  await expect(page.locator("aside").getByText("Equipos (1)")).toBeVisible();
  await page.getByRole("button", { name: /Continuar/ }).click();
  // Paso 3: detalles
  await page.getByRole("button", { name: /Continuar/ }).click();
  // Paso 4: contacto
  await page.locator('input[autocomplete="name"]').fill(name);
  await page.locator('input[type="email"]').fill("e2e@example.com");
  await page.locator('input[type="tel"]').fill(phone);
  await page.getByRole("button", { name: /Enviar solicitud/ }).click();

  // Vista 4: confirmación con ticket
  await expect(page).toHaveURL(/\/cotizar\/confirmacion\/PG-\d{4}-[A-Z0-9]{4}$/, { timeout: 20_000 });
  const ticket = page.url().split("/").pop()!;
  await expect(page.getByText(ticket)).toBeVisible();

  // Vista 7: el lead aparece en el pipeline
  await login(page, "ventas");
  await page.goto("/admin/crm");
  const card = page.getByRole("link", { name });
  await expect(card).toBeVisible();
  await card.click();
  await expect(page).toHaveURL(/\/admin\/solicitudes\//);
  await expect(page.getByText(`Ticket ${ticket}`)).toBeVisible();
  expect(errors).toEqual([]);
});
