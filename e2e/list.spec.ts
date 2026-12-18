import { expect, test } from '@playwright/test';
import { formatRange, quickRange, todayIso } from '../src/lib/dates';
import { addItem, saveItem, createListViaUi, openAndSignIn } from './helpers';

test.beforeEach(async ({ page }) => {
  await openAndSignIn(page, 'Anna');
  await createListViaUi(page, 'Wocheneinkauf');
});

const rows = (page: import('@playwright/test').Page) => page.locator('.item-row');

test('Speichern ist beim Öffnen des Eintragsformulars sichtbar', async ({ page }) => {
  // Kopfzeile der Liste darf die Seite nicht verbreitern (sonst wächst der mobile Viewport).
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: /Eintrag hinzufügen/ }).click();
  await expect(page.getByRole('button', { name: 'Speichern' })).toBeInViewport();
});

test('Neue Liste öffnet die Liste ohne Rücksprung', async ({ page }) => {
  await page.waitForTimeout(2000);
  expect(await page.evaluate(() => location.hash)).toMatch(/^#\/liste\//);
  await expect(page.getByRole('heading', { name: 'Wocheneinkauf' })).toBeVisible();
});

test('Eintrag mit Geschäft, Menge und Schnellwahl Fr – Sa', async ({ page }) => {
  await page.getByRole('button', { name: /Eintrag hinzufügen/ }).click();
  await page.locator('select').selectOption('Hofer');
  await page.locator('#f-quantity').fill('2');
  await page.getByRole('button', { name: 'Stk', exact: true }).click();
  await page.locator('#f-product').fill('Avocado');
  await page.locator('.date-field').click();
  await page.getByRole('button', { name: 'Fr – Sa' }).click();
  await saveItem(page);

  const range = quickRange('fri-sat', todayIso());
  const expected = formatRange(range.from, range.to);
  const row = rows(page).filter({ hasText: 'Avocado' });
  await expect(row.locator('.item-main')).toHaveText('Hofer · 2 Stk · Avocado');
  await expect(row.locator('.item-sub')).toContainText(expected);
});

test('Abhaken verschiebt nach Erledigt und zurück', async ({ page }) => {
  await addItem(page, 'Brot');
  await page.getByRole('checkbox', { name: 'Abhaken' }).click();
  await expect(page.getByRole('button', { name: /Erledigt \(1\)/ })).toBeVisible();
  await expect(rows(page)).toHaveCount(0);
  await page.getByRole('button', { name: /Erledigt \(1\)/ }).click();
  await expect(rows(page)).toHaveCount(1);
  await page.getByRole('checkbox', { name: 'Als offen markieren' }).click();
  await expect(page.getByRole('button', { name: /Erledigt/ })).toHaveCount(0);
  await expect(rows(page).first()).toContainText('Brot');
});

test('Stern pinnt oben und löst sich wieder', async ({ page }) => {
  await addItem(page, 'Alpha');
  await addItem(page, 'Beta');
  // Standard: neuer Eintrag oben -> Beta, Alpha
  await expect(rows(page).first()).toContainText('Beta');
  await rows(page).filter({ hasText: 'Alpha' }).getByRole('button', { name: 'Anpinnen' }).click();
  await expect(rows(page).first()).toContainText('Alpha');
  await rows(page).filter({ hasText: 'Alpha' }).getByRole('button', { name: 'Anpinnen aufheben' }).click();
  await expect(rows(page).first()).toContainText('Beta');
});

test('Wischen löscht, Rückgängig stellt wieder her', async ({ page }) => {
  await addItem(page, 'Butter');
  const row = rows(page).filter({ hasText: 'Butter' });
  const box = (await row.boundingBox())!;
  const y = box.y + box.height / 2;
  // Start im Textbereich (Schaltflächen am Rand starten keine Wischgeste), 55 % der Breite nach links.
  const startX = box.x + box.width * 0.7;
  await page.mouse.move(startX, y);
  await page.mouse.down();
  await page.mouse.move(startX - box.width * 0.3, y, { steps: 8 });
  await page.mouse.move(startX - box.width * 0.55, y, { steps: 8 });
  await page.mouse.up();
  await expect(page.getByText('Eintrag gelöscht')).toBeVisible();
  await expect(rows(page)).toHaveCount(0);
  await page.getByRole('button', { name: 'Rückgängig' }).click();
  await expect(rows(page).filter({ hasText: 'Butter' })).toBeVisible();
});

test('Vorschlag und Häufig-gekauft-Chip füllen nur das Produkt', async ({ page }) => {
  await page.getByRole('button', { name: /Eintrag hinzufügen/ }).click();
  await page.locator('select').selectOption('Spar');
  await page.locator('#f-quantity').fill('3');
  await page.locator('#f-product').fill('Avocado');
  await saveItem(page);
  await expect(rows(page).filter({ hasText: 'Avocado' })).toBeVisible();

  await page.getByRole('button', { name: /Eintrag hinzufügen/ }).click();
  await page.locator('#f-product').fill('Av');
  await page.getByRole('option', { name: 'Avocado' }).getByRole('button').click();
  await expect(page.locator('#f-product')).toHaveValue('Avocado');
  await page.getByRole('button', { name: 'Schließen' }).click();

  // Häufig gekaufte Produkte stehen im Formular, das der Plus-Knopf öffnet.
  await page.getByRole('button', { name: /Eintrag hinzufügen/ }).click();
  const chip = page.getByLabel('Häufig gekauft').getByRole('button', { name: 'Avocado' });
  await expect(chip).toBeVisible();
  await chip.click();
  await expect(page.locator('#f-product')).toHaveValue('Avocado');
  await expect(page.locator('#f-quantity')).toHaveValue('');
  await expect(page.locator('select')).toHaveValue('');
  await expect(page.locator('.date-field')).toHaveText('Kein Datum');
});

test('Produkt mit Punkt zweimal anlegen ergibt Chip ohne Fehler', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', (e) => errors.push(e.message));
  await addItem(page, '1.5 l Milch');
  await addItem(page, '1.5 l Milch');
  await page.getByRole('button', { name: /Eintrag hinzufügen/ }).click();
  await expect(page.getByLabel('Häufig gekauft').getByRole('button', { name: '1.5 l Milch' })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await expect(page.getByText(/fehlgeschlagen/)).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Farbauswahl ändert die Akzentfarbe und bleibt nach Neuladen', async ({ page }) => {
  await page.getByRole('button', { name: 'Mehr' }).click();
  await page.getByRole('button', { name: 'Farbe und Design' }).click();
  await page.getByRole('radio', { name: 'Aqua Splash' }).click();
  await page.getByRole('radio', { name: 'Dunkel' }).click();
  const accent = () => page.evaluate(() => document.documentElement.style.getPropertyValue('--accent'));
  expect(await accent()).toBe('#3fbfb0');
  await page.reload();
  await expect(page.getByRole('button', { name: /Eintrag hinzufügen/ })).toBeVisible();
  expect(await accent()).toBe('#3fbfb0');
  expect(await page.evaluate(() => document.documentElement.dataset.mode)).toBe('dark');
});

test('Untere Schaltfläche eines normalen Sheets endet über dem Bildschirmrand', async ({ page }) => {
  await page.getByRole('button', { name: 'Sortierung' }).click();
  const last = page.getByRole('dialog', { name: 'Sortierung' }).getByRole('radio').last();
  const box = (await last.boundingBox())!;
  const vh = await page.evaluate(() => innerHeight);
  expect(box.y + box.height).toBeLessThanOrEqual(vh - 8);
});
