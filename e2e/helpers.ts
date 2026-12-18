import { expect, type Page } from '@playwright/test';

let counter = 0;

/**
 * Meldet im Auth-Emulator einen frischen Nutzer an (E-Mail/Passwort im Seitenkontext),
 * weil die Google-Seite des Emulators externe Skripte lädt. Der App-Code bleibt unverändert.
 * Erwartet, dass die Seite bereits geladen ist und den Anmeldebildschirm zeigt.
 */
export async function signInAs(page: Page, name: string): Promise<void> {
  await expect(page.getByRole('button', { name: 'Mit Google anmelden' })).toBeVisible();
  const email = `${name.toLowerCase().replace(/\W+/g, '')}-${Date.now()}-${++counter}-${Math.random()
    .toString(36)
    .slice(2, 8)}@example.com`;
  await page.evaluate(
    async ({ email, name }) => {
      // Abhängigkeit: Vite (Dev-Modus) liefert das vorgebündelte Firebase-Auth-Modul unter diesem
      // Pfad aus; dasselbe Modul, das die App benutzt, damit die Anmeldung in ihrer Auth-Instanz landet.
      const path = '/node_modules/.vite/deps/firebase_auth.js';
      const m = await import(/* @vite-ignore */ path);
      const projectId = m.getAuth().app.options.projectId;
      if (projectId !== 'demo-einkaufsliste') {
        throw new Error(`E2E-Abbruch: App zeigt auf Projekt "${projectId}", erwartet "demo-einkaufsliste" (Emulator).`);
      }
      const cred = await m.createUserWithEmailAndPassword(m.getAuth(), email, 'secret123');
      await m.updateProfile(cred.user, { displayName: name });
    },
    { email, name },
  );
}

/** Öffnet die App, meldet an und lädt neu, damit der Anzeigename im Nutzerobjekt steht. */
export async function openAndSignIn(page: Page, name: string): Promise<void> {
  await page.goto('/');
  await signInAs(page, name);
  await page.reload();
  await expect(page.getByText('Noch keine Liste')).toBeVisible({ timeout: 20_000 });
}

/** Legt über die Oberfläche eine Liste an und wartet auf die Listenansicht. */
export async function createListViaUi(page: Page, name: string): Promise<string> {
  await page.getByRole('button', { name: '＋ Neue Liste' }).click();
  await page.getByLabel('Name der Liste').fill(name);
  await page.getByRole('button', { name: 'Erstellen' }).click();
  await expect(page.getByRole('heading', { name })).toBeVisible();
  await expect(page.getByRole('button', { name: /Eintrag hinzufügen/ })).toBeVisible();
  const hash = await page.evaluate(() => location.hash);
  return hash.replace('#/liste/', '');
}

export async function addItem(page: Page, product: string, opts: { store?: string; quantity?: string } = {}): Promise<void> {
  await page.getByRole('button', { name: /Eintrag hinzufügen/ }).click();
  if (opts.store) await page.locator('select').selectOption(opts.store);
  if (opts.quantity) await page.locator('#f-quantity').fill(opts.quantity);
  await page.locator('#f-product').fill(product);
  await saveItem(page);
  await expect(page.locator('.item-row', { hasText: product }).first()).toBeVisible();
}

export async function saveItem(page: Page): Promise<void> {
  await page.getByRole('button', { name: 'Speichern' }).click();
}
