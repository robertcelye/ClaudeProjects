import { expect, type Page } from "@playwright/test";

export const USERS = {
  admin: { email: "admin@produccionesgallardo.com", password: "Admin123!" },
  ventas: { email: "ventas@produccionesgallardo.com", password: "Ventas123!" },
  logistica: { email: "logistica@produccionesgallardo.com", password: "Logistica123!" },
} as const;

export async function login(page: Page, who: keyof typeof USERS) {
  await page.goto("/admin/login");
  await page.getByLabel("Correo").fill(USERS[who].email);
  await page.getByLabel("Contraseña").fill(USERS[who].password);
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL(/\/admin$/);
}

/** "YYYY-MM-DDTHH:MM" dentro de `days` días, para inputs datetime-local. */
export function future(days: number, hhmm: string) {
  return new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10) + "T" + hhmm;
}

/** Falla la prueba si la página emite errores de JavaScript. */
export function trackErrors(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  return errors;
}
