import { expect, test, type Browser } from '@playwright/test';
import { addItem, createListViaUi, openAndSignIn, signInAs } from './helpers';

async function newUserPage(browser: Browser, use: object) {
  const context = await browser.newContext({
    ...use,
    permissions: ['clipboard-read', 'clipboard-write'],
  });
  return { context, page: await context.newPage() };
}

test('Teilen, Beitreten, Sync, Rechte, Löschen', async ({ browser }, testInfo) => {
  const use = testInfo.project.use as object;
  const a = await newUserPage(browser, use);
  const b = await newUserPage(browser, use);
  const A = a.page;
  const B = b.page;

  await openAndSignIn(A, 'Anna');
  await createListViaUi(A, 'Gemeinsam');
  await addItem(A, 'Milch');
  await A.getByRole('button', { name: 'Teilen' }).click();
  await expect(A.getByText('Link kopiert')).toBeVisible();
  const link = await A.evaluate(() => navigator.clipboard.readText());
  expect(link).toMatch(/#\/beitreten\//);

  // B öffnet den Link ohne Anmeldung: Anmeldebildschirm, Hash bleibt erhalten.
  await B.goto(link);
  await expect(B.getByRole('button', { name: 'Mit Google anmelden' })).toBeVisible();
  expect(await B.evaluate(() => location.hash)).toMatch(/^#\/beitreten\//);
  await signInAs(B, 'Ben');
  await expect(B.getByText('Geteilte Einkaufsliste hinzufügen?')).toBeVisible({ timeout: 20_000 });
  await B.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(B.locator('.item-row', { hasText: 'Milch' })).toBeVisible({ timeout: 15_000 });

  // A hakt ab -> B sieht es unter Erledigt.
  await A.locator('.item-row', { hasText: 'Milch' }).getByRole('checkbox').click();
  await expect(B.getByRole('button', { name: /Erledigt \(1\)/ })).toBeVisible({ timeout: 5_000 });

  // B: im Listenmenü kein „Löschen“, nur „Liste entfernen“.
  await B.getByRole('button', { name: 'Zurück' }).click();
  const row = B.locator('.list-row', { hasText: 'Gemeinsam' });
  await expect(row).toBeVisible();
  await expect(row.getByLabel('geteilt')).toBeVisible();
  await row.dispatchEvent('contextmenu');
  await row.hover();
  await B.mouse.down();
  await B.waitForTimeout(700);
  await B.mouse.up();
  const dialog = B.getByRole('dialog', { name: 'Gemeinsam' });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Liste entfernen' })).toBeVisible();
  await expect(dialog.getByRole('button', { name: 'Löschen', exact: true })).toHaveCount(0);
  await dialog.getByRole('button', { name: 'Schließen' }).click();

  // B öffnet die Liste, A löscht sie -> B landet auf dem Startbildschirm.
  await row.click();
  await expect(B.getByRole('heading', { name: 'Gemeinsam' })).toBeVisible();
  await A.getByRole('button', { name: 'Zurück' }).click();
  const aRow = A.locator('.list-row', { hasText: 'Gemeinsam' });
  await aRow.hover();
  await A.mouse.down();
  await A.waitForTimeout(700);
  await A.mouse.up();
  await A.getByRole('dialog', { name: 'Gemeinsam' }).getByRole('button', { name: 'Löschen', exact: true }).click();
  await A.getByRole('button', { name: 'Löschen', exact: true }).click();
  await expect(B.getByRole('heading', { name: 'Einkaufslisten' })).toBeVisible({ timeout: 10_000 });
  expect(await B.evaluate(() => location.hash)).toMatch(/^#\/?$/);

  await a.context.close();
  await b.context.close();
});

test('Link mit falschem Code zeigt Fehlertext', async ({ browser }, testInfo) => {
  const use = testInfo.project.use as object;
  const a = await newUserPage(browser, use);
  const c = await newUserPage(browser, use);
  await openAndSignIn(a.page, 'Anna');
  await createListViaUi(a.page, 'Privat');
  await a.page.getByRole('button', { name: 'Teilen' }).click();
  await expect(a.page.getByText('Link kopiert')).toBeVisible();
  const link = await a.page.evaluate(() => navigator.clipboard.readText());
  const bad = link.replace(/\/[^/]+$/, '/' + 'x'.repeat(22));
  expect(bad).not.toBe(link);

  await openAndSignIn(c.page, 'Clara');
  await c.page.evaluate((h) => (location.hash = h), new URL(bad).hash);
  await c.page.getByRole('button', { name: 'Hinzufügen' }).click();
  await expect(c.page.getByText('Der Link ist ungültig oder abgelaufen.')).toBeVisible({ timeout: 15_000 });

  await a.context.close();
  await c.context.close();
});
