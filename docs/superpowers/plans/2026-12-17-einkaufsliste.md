# Einkaufsliste – Bauplan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Web-App (PWA) für geteilte Einkaufslisten mit Aktions-Gültigkeit, Google-Anmeldung und Echtzeit-Sync.

**Architecture:** Single-Page-App (Vite + React + TypeScript) mit Hash-Routing. Reine Logik (Datum, Sortierung, Vorschläge) liegt in `src/lib` und ist voll mit Unit-Tests abgedeckt. Firebase Auth (Google, Redirect) und Firestore (Offline-Cache) über eine dünne Datenschicht in `src/data`. Deploy per GitHub Action auf Firebase Hosting.

**Tech Stack:** Node 22, Vite 8, React 19, TypeScript, Firebase JS SDK 13 (modular), vite-plugin-pwa 2, Vitest 5, @firebase/rules-unit-testing 6, firebase-tools 16 (Emulatoren), Playwright.

**Spec:** `docs/superpowers/specs/2026-12-17-einkaufsliste-design.md`

## Global Constraints

- Oberfläche komplett Deutsch. Code-Bezeichner Englisch.
- Datumsanzeige: `Wt, TT.MM.` (z. B. `Mi, 16.12.`), Bereich mit ` – ` (Halbgeviertstrich mit Leerzeichen). Wochentage `Mo Di Mi Do Fr Sa So`. Kein Jahr.
- Datumswerte intern als `"YYYY-MM-DD"`-String in **Ortszeit**. Nie `new Date("YYYY-MM-DD")` (UTC-Parsing) verwenden.
- „Heute“ = lokales Datum des Geräts.
- Farben: Akzent Blau `#2563eb`, Hintergrund Beige `#f7f3ea`, Karten Weiß `#ffffff`, Abgelaufen Rot `#dc2626`, Gedämpft Grau `#9ca3af`.
- Tippflächen mind. 44 px. Eingabefelder mind. 16 px Schrift. `env(safe-area-inset-*)` beachten.
- Startwerte Geschäfte: `Billa, Billa Plus, Spar, Hofer, Lidl, Penny, Bipa, DM`.
- „Häufig gekauft“: max. 8. Vorschläge im Produktfeld: max. 6.
- Rückgängig-Leiste: 5 Sekunden.
- Einladungscode: 22 Zeichen, zufällig (`crypto.getRandomValues`, Base64url).
- Firestore-Feldpfade in der `products`-Map immer über `new FieldPath('products', key)` setzen (Produktnamen enthalten Punkte).
- Keine Firebase-Zugangsdaten im Repository außer der öffentlichen Web-Konfiguration aus `VITE_FIREBASE_*`-Variablen.

## Review Focus

1. **Datum in anderer Zeitzone / UTC-Falle:** `"2026-12-16"` muss überall als Mittwoch gelten, auch bei Zeitzone `America/New_York`. → Test in Task 2 mit `TZ=America/New_York`.
2. **Jahreswechsel:** Schnellwahl am Mi, 30.12.2026 → Do – Mi = `2026-12-24`–`2026-12-30`; am Do, 31.12. → `2026-12-31`–`2027-01-06`. Sortierung nach Ablaufdatum über den Jahreswechsel korrekt. → Tests in Task 2 und Task 4.
3. **Produktname mit Punkt oder Schrägstrich** („1.5 l Milch“, „Wasch/Spülmittel“): Zähler erhöht sich, keine verschachtelte Map, kein Fehler. → Rules-/Daten-Test in Task 5.
4. **Gleichzeitiges Speichern auf zwei Handys:** Zähler darf keine Erhöhung verlieren → `increment(1)` statt Lesen-und-Schreiben. → Test in Task 5.
5. **Teilen-Link ohne Anmeldung öffnen:** Nach Google-Redirect landet die Person wieder auf `#/beitreten/...` und sieht die Beitrittsfrage. Liste wird auf anderem Gerät gelöscht, während sie offen ist → zurück zum Startbildschirm. → E2E-Tests in Task 10.

---

## Dateistruktur

```
index.html
package.json, tsconfig.json, vite.config.ts, vitest.config.ts, playwright.config.ts
firebase.json, firestore.rules, firestore.indexes.json, .firebaserc
.env.example
public/icons/icon-192.png, icon-512.png, apple-touch-icon.png
src/main.tsx                    Einstieg, Router, AuthGate
src/styles.css                  Farben, Grundlayout
src/router.ts                   useHashRoute(), navigate()
src/lib/types.ts                ShoppingList, Item, SortMode, QuickRangeKind
src/lib/dates.ts                Datumslogik
src/lib/products.ts             Produkt-Gedächtnis, Vorschläge
src/lib/quantity.ts             Einheiten-Schnellknöpfe
src/lib/arrange.ts              Sortierung, Anpinnen, Filter
src/lib/invite.ts               Einladungscode, Link bauen/parsen
src/firebase.ts                 App, Auth, Firestore (+ Emulator)
src/auth.tsx                    AuthProvider, useAuth, signIn, signOut
src/data/lists.ts               Listen lesen/schreiben
src/data/items.ts               Einträge lesen/schreiben
src/ui/LoginScreen.tsx
src/ui/HomeScreen.tsx, ListMenu.tsx, NewListSheet.tsx
src/ui/ListScreen.tsx, ItemRow.tsx, SortMenu.tsx, StoreFilter.tsx, Snackbar.tsx
src/ui/ItemSheet.tsx, DateRangePicker.tsx, StoresEditor.tsx
src/ui/JoinScreen.tsx
src/ui/Sheet.tsx                Bottom-Sheet-Hülle
tests/lib/*.test.ts             Unit-Tests
tests/rules/firestore.rules.test.ts
e2e/*.spec.ts
.github/workflows/ci.yml, deploy.yml
docs/EINRICHTUNG.md
```

---

### Task 1: Projektgerüst, PWA, CI

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `vitest.config.ts`, `index.html`, `src/main.tsx`, `src/styles.css`, `public/icons/*`, `.gitignore`, `.env.example`, `.github/workflows/ci.yml`
- Test: `tests/lib/smoke.test.ts`

**Interfaces:**
- Produces: npm-Skripte `dev`, `build`, `test` (vitest run), `test:rules`, `test:e2e`, `typecheck`.

- [ ] **Step 1:** Vite-React-TS-Projekt anlegen. `index.html`: `lang="de"`, `<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">`, `apple-mobile-web-app-capable`, `theme-color #2563eb`.
- [ ] **Step 2:** `vite-plugin-pwa` mit `registerType: 'autoUpdate'`, Manifest: `name "Einkaufsliste"`, `short_name "Einkauf"`, `lang "de"`, `display "standalone"`, `background_color "#f7f3ea"`, `theme_color "#2563eb"`, `start_url "./"`, Icons 192/512 (blauer Einkaufswagen auf Weiß, per Skript als PNG erzeugt).
- [ ] **Step 3:** `src/styles.css` mit CSS-Variablen aus Global Constraints; `src/main.tsx` rendert vorerst „Einkaufsliste“.
- [ ] **Step 4:** Smoke-Test `expect(1).toBe(1)`; `npm test` → PASS. `npm run build` → erzeugt `dist/manifest.webmanifest` und `dist/sw.js`.
- [ ] **Step 5:** `ci.yml`: bei Push/PR → `npm ci`, `typecheck`, `test`, `build`, `test:rules`, `test:e2e` (Java 21 via `actions/setup-java`).
- [ ] **Step 6:** Commit `Projektgerüst mit PWA und CI`.

### Task 2: Datumslogik

**Files:**
- Create: `src/lib/types.ts`, `src/lib/dates.ts`
- Test: `tests/lib/dates.test.ts`

**Interfaces:**
- Produces:
  - `type IsoDate = string` (`"YYYY-MM-DD"`)
  - `todayIso(now?: Date): IsoDate`
  - `parseIso(d: IsoDate): Date` (lokale Mitternacht)
  - `toIso(d: Date): IsoDate`
  - `formatDay(d: IsoDate): string`
  - `formatRange(from?: IsoDate, to?: IsoDate): string` (`""` wenn kein Datum)
  - `type QuickRangeKind = 'thu-wed' | 'fri-sat' | 'thu-sat'`
  - `quickRange(kind: QuickRangeKind, today: IsoDate): { from: IsoDate; to: IsoDate }`
  - `type Validity = 'none' | 'active' | 'expired' | 'upcoming'`
  - `validity(from: IsoDate | undefined, to: IsoDate | undefined, today: IsoDate): Validity`
  - `startHint(from: IsoDate, today: IsoDate): string` (`"ab Fr"` oder `"ab 28.12."`)
  - `monthGrid(year: number, month: number): (IsoDate | null)[][]` (Wochen ab Montag)

- [ ] **Step 1: Failing Tests**

```ts
expect(formatDay('2026-12-16')).toBe('Mi, 16.12.');
expect(formatDay('2027-01-03')).toBe('So, 03.01.');
expect(formatRange('2026-12-16', '2026-12-18')).toBe('Mi, 16.12. – Fr, 18.12.');
expect(formatRange()).toBe('');
// Schnellwahl, heute Do 17.12.2026
expect(quickRange('thu-wed', '2026-12-17')).toEqual({ from: '2026-12-17', to: '2026-12-23' });
expect(quickRange('fri-sat', '2026-12-17')).toEqual({ from: '2026-12-18', to: '2026-12-19' });
expect(quickRange('thu-sat', '2026-12-17')).toEqual({ from: '2026-12-17', to: '2026-12-19' });
// heute Mo 21.12.2026
expect(quickRange('thu-wed', '2026-12-21')).toEqual({ from: '2026-12-17', to: '2026-12-23' });
expect(quickRange('fri-sat', '2026-12-21')).toEqual({ from: '2026-12-25', to: '2026-12-26' });
expect(quickRange('thu-sat', '2026-12-21')).toEqual({ from: '2026-12-24', to: '2026-12-26' });
// Sa 19.12. liegt in Fr–Sa
expect(quickRange('fri-sat', '2026-12-19')).toEqual({ from: '2026-12-18', to: '2026-12-19' });
// Jahreswechsel
expect(quickRange('thu-wed', '2026-12-30')).toEqual({ from: '2026-12-24', to: '2026-12-30' });
expect(quickRange('thu-wed', '2026-12-31')).toEqual({ from: '2026-12-31', to: '2027-01-06' });
// Gültigkeit
expect(validity(undefined, undefined, '2026-12-17')).toBe('none');
expect(validity('2026-12-10', '2026-12-16', '2026-12-17')).toBe('expired');
expect(validity('2026-12-17', '2026-12-17', '2026-12-17')).toBe('active');
expect(validity('2026-12-18', '2026-12-19', '2026-12-17')).toBe('upcoming');
expect(startHint('2026-12-18', '2026-12-17')).toBe('ab Fr');
expect(startHint('2026-12-23', '2026-12-17')).toBe('ab Mi');   // 6 Tage
expect(startHint('2026-12-28', '2026-12-17')).toBe('ab 28.12.'); // 11 Tage
expect(todayIso(new Date(2026, 11, 17, 23, 59))).toBe('2026-12-17');
expect(monthGrid(2026, 11)[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
```

- [ ] **Step 2:** `npm test -- dates` → FAIL (Modul fehlt).
- [ ] **Step 3:** `src/lib/dates.ts` implementieren. `quickRange`: Startwochentag S und Länge L (Do/7, Fr/2, Do/3); `back = (weekday(today) - S + 7) % 7`; wenn `back < L` → Start = heute − back, sonst Start = heute + (7 − back); Ende = Start + L − 1. Datumsrechnung über `new Date(y, m, d + n)`.
- [ ] **Step 4:** `npm test -- dates` → PASS. Zusätzlich `TZ=America/New_York npx vitest run dates` und `TZ=Pacific/Kiritimati npx vitest run dates` → PASS.
- [ ] **Step 5:** Commit `Datumslogik mit Schnellwahl`.

### Task 3: Produkt-Gedächtnis, Vorschläge, Mengen-Einheiten

**Files:**
- Create: `src/lib/products.ts`, `src/lib/quantity.ts`
- Test: `tests/lib/products.test.ts`, `tests/lib/quantity.test.ts`

**Interfaces:**
- Produces:
  - `type ProductStats = Record<string, { name: string; count: number }>`
  - `productKey(name: string): string` (trim, lowercase, mehrfache Leerzeichen → eines)
  - `suggestProducts(stats: ProductStats, query: string, limit = 6): string[]`
  - `topProducts(stats: ProductStats, limit = 8): string[]`
  - `appendUnit(quantity: string, unit: 'Stk' | 'Pkg' | 'g' | 'kg' | 'l'): string`

- [ ] **Step 1: Failing Tests**

```ts
const stats = {
  'milch': { name: 'Milch', count: 9 },
  'hafermilch': { name: 'Hafermilch', count: 12 },
  'mineralwasser': { name: 'Mineralwasser', count: 3 },
  '1.5 l milch': { name: '1.5 l Milch', count: 1 },
};
expect(productKey('  Hafer  Milch ')).toBe('hafer milch');
expect(suggestProducts(stats, 'mi')).toEqual(['Milch', 'Mineralwasser', 'Hafermilch', '1.5 l Milch']); // Anfang vor Enthält, dann count
expect(suggestProducts(stats, 'MILCH')).toEqual(['Milch', 'Hafermilch', '1.5 l Milch']);
expect(suggestProducts(stats, '')).toEqual([]);
expect(suggestProducts(stats, 'milch', 2)).toHaveLength(2);
expect(topProducts(stats)).toEqual(['Hafermilch', 'Milch', 'Mineralwasser', '1.5 l Milch']);
expect(appendUnit('2', 'Stk')).toBe('2 Stk');
expect(appendUnit('', 'Pkg')).toBe('1 Pkg');
expect(appendUnit('300 g', 'kg')).toBe('300 kg');   // ersetzt vorhandene Einheit
expect(appendUnit('1,5', 'l')).toBe('1,5 l');
```

- [ ] **Step 2:** Tests laufen → FAIL.
- [ ] **Step 3:** Implementieren. Gleichstand beim Zähler: alphabetisch (`localeCompare(…, 'de')`). `appendUnit`: führende Zahl (`/^\s*(\d+(?:[.,]\d+)?)/`) behalten, sonst `1`.
- [ ] **Step 4:** Tests → PASS.
- [ ] **Step 5:** Commit `Produktvorschläge und Mengen-Einheiten`.

### Task 4: Anordnung der Einträge (Sortierung, Stern, Filter, Erledigt)

**Files:**
- Modify: `src/lib/types.ts`
- Create: `src/lib/arrange.ts`
- Test: `tests/lib/arrange.test.ts`

**Interfaces:**
- Consumes: `IsoDate` aus Task 2.
- Produces:
  - `interface Item { id: string; product: string; store?: string; quantity?: string; price?: string; note?: string; validFrom?: IsoDate; validTo?: IsoDate; starred: boolean; checked: boolean; createdAt: number; checkedAt?: number }` (Zeiten in ms)
  - `type SortMode = 'order' | 'store' | 'expiry'`
  - `interface Section { title: string | null; items: Item[] }`
  - `arrangeItems(items: Item[], mode: SortMode, storeFilter: string | null): { open: Section[]; done: Item[] }`
  - `storesInUse(items: Item[]): string[]` (aus offenen Einträgen, alphabetisch)

- [ ] **Step 1: Failing Tests** (Hilfsfunktion `item(id, partial)` mit `createdAt` = Index)

```ts
// order: neueste oben, Sterne zuerst
const r1 = arrangeItems([a(1), b(2,{starred:true}), c(3)], 'order', null);
expect(r1.open).toEqual([{ title: null, items: [b, c, a] }]);
// Stern weg → ursprünglicher Platz
expect(arrangeItems([a(1), b(2), c(3)], 'order', null).open[0].items.map(i=>i.id)).toEqual(['c','b','a']);
// done: getrennt, neueste checkedAt oben
expect(arrangeItems([a(1,{checked:true,checkedAt:5}), d(4,{checked:true,checkedAt:9})], 'order', null).done.map(i=>i.id)).toEqual(['d','a']);
// expiry: frühestes validTo oben, ohne Datum am Ende, Jahreswechsel
const r2 = arrangeItems([x(1,{validTo:'2027-01-02'}), y(2), z(3,{validTo:'2026-12-31'})], 'expiry', null);
expect(r2.open[0].items.map(i=>i.id)).toEqual(['z','x','y']);
// store: Gruppen alphabetisch, „Ohne Geschäft“ am Ende, Stern oben in Gruppe
const r3 = arrangeItems([s1(1,{store:'Spar'}), h1(2,{store:'Hofer'}), s2(3,{store:'Spar',starred:true}), n(4)], 'store', null);
expect(r3.open.map(s=>s.title)).toEqual(['Hofer','Spar','Ohne Geschäft']);
expect(r3.open[1].items.map(i=>i.id)).toEqual(['s2','s1']);
// Filter wirkt auf offen und erledigt
const r4 = arrangeItems([s1(1,{store:'Spar'}), h1(2,{store:'Hofer',checked:true,checkedAt:1})], 'order', 'Spar');
expect(r4.open[0].items.map(i=>i.id)).toEqual(['s1']); expect(r4.done).toEqual([]);
expect(storesInUse([s1(1,{store:'Spar'}), h1(2,{store:'Hofer'}), h2(3,{store:'Hofer'}), l(4,{store:'Lidl',checked:true})])).toEqual(['Hofer','Spar']);
// leere Liste
expect(arrangeItems([], 'store', null)).toEqual({ open: [], done: [] });
```

- [ ] **Step 2:** Tests → FAIL.
- [ ] **Step 3:** `arrangeItems` implementieren. Bei `order`/`expiry`: eine Section mit `title: null` (leer → `open: []`). Gleichstand bei `expiry`: `createdAt` absteigend.
- [ ] **Step 4:** Tests → PASS.
- [ ] **Step 5:** Commit `Sortierung, Anpinnen und Filter`.

### Task 5: Firestore-Regeln und Datenschicht

**Files:**
- Create: `firebase.json`, `.firebaserc` (Projekt `demo-einkaufsliste`), `firestore.rules`, `firestore.indexes.json`, `src/lib/invite.ts`, `src/firebase.ts`, `src/data/lists.ts`, `src/data/items.ts`
- Test: `tests/rules/firestore.rules.test.ts`, `tests/lib/invite.test.ts`

**Interfaces:**
- Consumes: `Item`, `ProductStats`, `productKey`, `IsoDate`.
- Produces:
  - `interface ShoppingList { id: string; name: string; emoji: string; color: string; ownerId: string; memberIds: string[]; inviteCode: string; stores: string[]; products: ProductStats; createdAt: number }`
  - `newInviteCode(): string`; `buildJoinUrl(base: string, listId: string, code: string): string` → `${base}#/beitreten/${listId}/${code}`; `parseJoinHash(hash: string): { listId: string; code: string } | null`
  - `src/firebase.ts`: `export const app, auth, db`; Emulator-Verbindung wenn `import.meta.env.VITE_USE_EMULATORS === 'true'` (Auth 9099, Firestore 8080). Firestore mit `persistentLocalCache({ tabManager: persistentMultipleTabManager() })`.
  - `lists.ts`: `subscribeMyLists(uid, cb: (l: ShoppingList[]) => void): Unsubscribe`, `subscribeList(id, cb: (l: ShoppingList | null) => void)`, `createList(uid, name, emoji, color): Promise<string>`, `updateListMeta(id, patch: Partial<Pick<ShoppingList,'name'|'emoji'|'color'>>)`, `deleteList(id)` (löscht auch alle Einträge per Batch), `leaveList(id, uid)`, `joinList(id, uid, code)`, `renewInvite(id): Promise<string>`, `setStores(id, stores: string[])`, `renameStore(id, oldName, newName)` (Liste + alle Einträge mit `store == oldName`, ein Batch)
  - `items.ts`: `subscribeItems(listId, cb: (items: Item[]) => void)`, `addItem(listId, uid, data: Omit<Item,'id'|'createdAt'|'checked'|'starred'|'checkedAt'>): Promise<void>` (Batch: Eintrag + `products.<key>` per `FieldPath` mit `{ name, count: increment(1) }`), `updateItem(listId, id, patch: Partial<Item>)`, `setChecked(listId, id, checked)` (setzt/entfernt `checkedAt`), `setStarred(listId, id, starred)`, `deleteItem(listId, id): Promise<Item>` (gibt gelöschten Eintrag zurück), `restoreItem(listId, item: Item)`, `clearChecked(listId)`
  - Zeiten in Firestore als `serverTimestamp()`; beim Lesen → ms (`toMillis()`, bei ausstehendem Schreibvorgang `Date.now()` via `{ serverTimestamps: 'estimate' }`).

- [ ] **Step 1: Failing Rules-Tests** (`@firebase/rules-unit-testing`, Projekt `demo-einkaufsliste`)

```ts
it('Mitglied liest und schreibt Liste und Einträge');
it('Fremder kann Liste und Einträge weder lesen noch schreiben');
it('Fremder tritt mit richtigem Code bei: memberIds += eigene uid, joinCode == inviteCode'); // assertSucceeds
it('Fremder mit falschem Code scheitert');                                              // assertFails
it('Fremder kann beim Beitritt keine fremde uid hinzufügen und kein anderes Feld ändern');
it('Mitglied kann Liste nicht löschen, ownerId und inviteCode nicht ändern');
it('Ersteller löscht Liste und erneuert inviteCode');
it('Mitglied entfernt nur sich selbst aus memberIds');
it('Produktzähler: zwei Mitglieder erhöhen "1.5 l milch" per increment → count == 2, Map-Schlüssel enthält Punkt');
it('Liste anlegen nur mit ownerId == auth.uid und memberIds == [auth.uid]');
```

Lesen beim Beitritt: Ein Nicht-Mitglied darf die Liste **nicht** lesen; `joinList` schreibt blind per `updateDoc` mit `memberIds: arrayUnion(uid), joinCode: code` und liest danach.
- [ ] **Step 2:** `npm run test:rules` (= `firebase emulators:exec --only firestore "vitest run tests/rules"`) → FAIL.
- [ ] **Step 3:** `firestore.rules` schreiben; Beitrittsregel: `!isMember() && request.resource.data.joinCode == resource.data.inviteCode && request.resource.data.memberIds.toSet() == resource.data.memberIds.toSet().union([request.auth.uid].toSet()) && request.resource.data.diff(resource.data).affectedKeys().hasOnly(['memberIds','joinCode'])`.
- [ ] **Step 4:** Invite-Tests (`parseJoinHash('#/beitreten/abc/XYZ_-1')` → `{listId:'abc',code:'XYZ_-1'}`, ungültig → `null`, `newInviteCode()` Länge 22, nur `[A-Za-z0-9_-]`) schreiben, implementieren.
- [ ] **Step 5:** `src/firebase.ts`, `lists.ts`, `items.ts` implementieren. `npm run test:rules` und `npm test` → PASS. `npm run typecheck` → keine Fehler.
- [ ] **Step 6:** Commit `Firestore-Regeln und Datenschicht`.

### Task 6: Anmeldung, Routing, Startbildschirm

**Files:**
- Create: `src/router.ts`, `src/auth.tsx`, `src/ui/LoginScreen.tsx`, `src/ui/HomeScreen.tsx`, `src/ui/ListMenu.tsx`, `src/ui/NewListSheet.tsx`, `src/ui/Sheet.tsx`
- Modify: `src/main.tsx`

**Interfaces:**
- Consumes: `subscribeMyLists`, `createList`, `updateListMeta`, `deleteList`, `leaveList`, `subscribeItems`.
- Produces:
  - `type Route = { name: 'home' } | { name: 'list'; id: string } | { name: 'join'; listId: string; code: string }`; `useHashRoute(): Route`; `navigate(hash: string): void`. Hashes: `#/`, `#/liste/<id>`, `#/beitreten/<id>/<code>`.
  - `useAuth(): { user: User | null; loading: boolean }`, `signIn()` (`signInWithRedirect` + `GoogleAuthProvider`), `signOut()`.
  - `Sheet` Props: `{ open: boolean; onClose(): void; title: string; children }`.

- [ ] **Step 1:** `AuthProvider` mit `onAuthStateChanged` und `getRedirectResult` beim Start. Solange `loading`: leerer Bildschirm mit Spinner. Ohne `user`: `LoginScreen` mit Titel „Einkaufsliste“ und Knopf „Mit Google anmelden“. Der Hash bleibt beim Redirect erhalten.
- [ ] **Step 2:** `HomeScreen` nach Spec Abschnitt 7: Kopfzeile „Einkaufslisten“ mit Google-Foto rechts (Tipp → Menü mit Name und „Abmelden“). Zeilen: Emoji in Farbkreis, Name, 👥-Symbol bei `memberIds.length > 1`, Zahl offener Einträge (je Liste `subscribeItems`, `!checked` zählen). Sortiert nach `createdAt` aufsteigend. Leerer Zustand: „Noch keine Liste. Lege unten eine an.“
- [ ] **Step 3:** Langes Drücken (500 ms, `pointerdown`/`pointerup`, Abbruch bei Bewegung > 10 px) öffnet `ListMenu`: „Umbenennen“, „Emoji und Farbe ändern“, „Löschen“ (nur Ersteller, Rückfrage „Liste ‚X' für alle löschen?“) bzw. „Liste entfernen“ (Mitglied).
- [ ] **Step 4:** `NewListSheet`: Name (Pflicht), Emoji-Auswahl (🛒 🏠 🎉 🥦 🧴 🍷 🎄 🐶), Farbe (Blau, Grün, Orange, Rot, Lila, Grau). „Erstellen“ → `createList` → `navigate('#/liste/<id>')`.
- [ ] **Step 5:** Manuell mit Emulatoren prüfen (`npm run dev:emu` = Emulatoren + `vite` mit `VITE_USE_EMULATORS=true`): Anmelden, Liste anlegen, umbenennen, löschen. `npm run typecheck` und `npm test` → PASS.
- [ ] **Step 6:** Commit `Anmeldung und Startbildschirm`.

### Task 7: Listenansicht

**Files:**
- Create: `src/ui/ListScreen.tsx`, `src/ui/ItemRow.tsx`, `src/ui/SortMenu.tsx`, `src/ui/StoreFilter.tsx`, `src/ui/Snackbar.tsx`

**Interfaces:**
- Consumes: `arrangeItems`, `storesInUse`, `formatRange`, `validity`, `startHint`, `todayIso`, `topProducts`, `subscribeList`, `subscribeItems`, `setChecked`, `setStarred`, `deleteItem`, `restoreItem`, `clearChecked`.
- Produces: `ListScreen` ruft `onOpenItem(item | null, prefillProduct?: string)`, das in Task 8 das `ItemSheet` öffnet.

- [ ] **Step 1:** Kopfzeile: „‹“ → `#/`, Listenname, `SortMenu` (Reihenfolge / Nach Geschäft / Nach Ablaufdatum; gespeichert in `localStorage` unter `sort:<listId>`), Teilen-Knopf (Task 9).
- [ ] **Step 2:** `StoreFilter`-Chips „Alle“ + `storesInUse`; nur sichtbar, wenn mindestens 2 Geschäfte in Gebrauch.
- [ ] **Step 3:** `ItemRow` nach Spec Abschnitt 8 „Zeile“: Checkbox links, `Geschäft · Menge · Produkt · Preis` (leere weglassen), Stern rechts. Zweite Zeile: Startet-erst-Hinweis, Gültigkeit, Notiz. `expired` → Datum rot; `upcoming` → Zeile grau + `startHint`. Erledigt → durchgestrichen, gedämpft. Tippen → `onOpenItem(item)`.
- [ ] **Step 4:** Wischen nach links (Pointer Events, ab 40 % Breite → löschen, sonst zurückschnappen) → `deleteItem` → `Snackbar` „Eintrag gelöscht“ mit „Rückgängig“ (5 s) → `restoreItem`.
- [ ] **Step 5:** Bereich „Erledigt (n)“ zugeklappt, Tipp klappt auf; Knopf „Erledigte löschen“ mit `confirm('Alle erledigten Einträge löschen?')`.
- [ ] **Step 6:** Unten fix: Chips `topProducts(list.products)` → `onOpenItem(null, name)`; Knopf „＋ Eintrag hinzufügen“ → `onOpenItem(null)`.
- [ ] **Step 7:** `subscribeList` liefert `null` (gelöscht oder entfernt) → `navigate('#/')`.
- [ ] **Step 8:** Manuell mit Emulatoren prüfen; `npm run typecheck` → PASS. Commit `Listenansicht`.

### Task 8: Eintrag-Formular, Kalender, Geschäfte bearbeiten

**Files:**
- Create: `src/ui/ItemSheet.tsx`, `src/ui/DateRangePicker.tsx`, `src/ui/StoresEditor.tsx`
- Modify: `src/ui/ListScreen.tsx`

**Interfaces:**
- Consumes: `suggestProducts`, `appendUnit`, `quickRange`, `formatRange`, `monthGrid`, `formatDay`, `addItem`, `updateItem`, `deleteItem`, `setStores`, `renameStore`.
- Produces: `DateRangePicker` Props `{ from?: IsoDate; to?: IsoDate; onChange(from?: IsoDate, to?: IsoDate): void; onClose(): void }`.

- [ ] **Step 1:** `ItemSheet` Felder in Reihenfolge Geschäft → Menge → Produkt → Gültigkeit → Preis → Notiz (Spec Abschnitt 9). Geschäft: `<select>` mit „– kein Geschäft –“, `list.stores`, „Geschäfte bearbeiten …“. Menge: Textfeld + Knöpfe `Stk Pkg g kg l` (`appendUnit`). Produkt: Textfeld, Autofokus bei neuem Eintrag ohne Vorbelegung, Vorschlagsliste `suggestProducts` unter dem Feld, Tipp übernimmt. „Speichern“ deaktiviert bei leerem/nur Leerzeichen-Produkt. Werte getrimmt; leere optionale Felder werden nicht gespeichert (bei Bearbeiten per `deleteField()` entfernt). Bearbeiten zeigt zusätzlich „Löschen“.
- [ ] **Step 2:** `DateRangePicker`: Schnellwahl `Do – Mi`, `Fr – Sa`, `Do – Sa` (setzt sofort und schließt), Monatsansicht mit Mo–So-Kopf, Pfeile ‹ ›, deutscher Monatsname + Jahr. Tippen: erster = Von, zweiter = Bis; zweiter < Von → wird neues Von. Bereich blau hinterlegt, heute umrandet. Knöpfe „Kein Datum“ und „Fertig“ (deaktiviert solange nur Von gewählt).
- [ ] **Step 3:** `StoresEditor` (Spec Abschnitt 10): Liste mit Umbenennen (Textfeld, `renameStore`), Löschen (×), Hinzufügen-Feld, Verschieben per ↑/↓-Knöpfen (`setStores`). Doppelte Namen (ohne Groß-/Kleinschreibung) ablehnen mit „Gibt es schon“.
- [ ] **Step 4:** Manuell mit Emulatoren prüfen: Eintrag mit allen Feldern, Schnellwahl, Bearbeiten, Vorschläge nach 2 Einträgen. `npm run typecheck` → PASS.
- [ ] **Step 5:** Commit `Eintrag-Formular und Kalender`.

### Task 9: Teilen und Beitreten

**Files:**
- Create: `src/ui/JoinScreen.tsx`
- Modify: `src/ui/ListScreen.tsx`, `src/main.tsx`

**Interfaces:**
- Consumes: `buildJoinUrl`, `parseJoinHash`, `joinList`, `renewInvite`.

- [ ] **Step 1:** Teilen-Knopf: `navigator.share({ title: list.name, text: 'Einkaufsliste „<Name>“', url })`; ohne `navigator.share` → `navigator.clipboard.writeText(url)` + Snackbar „Link kopiert“. Basis-URL: `location.origin + location.pathname`. Für den Ersteller zusätzlich Menüpunkt „Link erneuern“ mit Rückfrage („Der alte Link funktioniert dann nicht mehr.“).
- [ ] **Step 2:** `JoinScreen`: Bereits Mitglied → direkt `#/liste/<id>`. Sonst Frage „Geteilte Einkaufsliste hinzufügen?“ mit „Hinzufügen“ / „Abbrechen“. Hinzufügen → `joinList` → `#/liste/<id>`. Fehler → „Der Link ist ungültig oder abgelaufen.“ + Knopf „Zum Startbildschirm“.
- [ ] **Step 3:** `npm run typecheck` → PASS. Commit `Teilen per Link`.

### Task 10: End-to-End-Tests

**Files:**
- Create: `playwright.config.ts`, `e2e/helpers.ts`, `e2e/list.spec.ts`, `e2e/share.spec.ts`

**Interfaces:**
- Consumes: Auth-Emulator (Google-Anmeldung über die Emulator-Seite „Add new account“), `npm run dev:emu`.
- Produces: `signInAs(page, name, email)` in `e2e/helpers.ts`.

- [ ] **Step 1:** `playwright.config.ts`: Gerät `Pixel 7` und `iPhone 14`, `webServer` = Vite mit Emulatoren, `trace: 'off'`. Skript `test:e2e` = `firebase emulators:exec --only auth,firestore "playwright test"`.
- [ ] **Step 2:** `list.spec.ts`:
  - Anmelden, Liste „Wocheneinkauf“ anlegen, Eintrag Hofer / `2 Stk` / Avocado / Schnellwahl `Fr – Sa` speichern → Zeile zeigt `Hofer · 2 Stk · Avocado` und das von `quickRange('fri-sat', todayIso())` erwartete `formatRange`.
  - Abhaken → Eintrag unter „Erledigt (1)“; Häkchen weg → wieder oben.
  - Zwei Einträge A, B; Stern auf A → A oben; Stern weg → B oben.
  - Wischen löscht, „Rückgängig“ stellt wieder her.
  - Neuer Eintrag „Av“ → Vorschlag „Avocado“ erscheint; Chip „Avocado“ über dem Eingabefeld befüllt nur das Produkt.
  - Produkt „1.5 l Milch“ zweimal anlegen → Chip „1.5 l Milch“ sichtbar, keine Fehlermeldung.
- [ ] **Step 3:** `share.spec.ts` (zwei Browser-Kontexte):
  - A legt Liste an und liest den Link aus (Clipboard-Fallback). B öffnet Link **ohne** Anmeldung → Anmeldung → Beitrittsfrage → Liste sichtbar.
  - A hakt Eintrag ab → bei B innerhalb von 5 s unter „Erledigt“.
  - B sieht kein „Löschen“ im Listenmenü, nur „Liste entfernen“.
  - A löscht Liste, während B sie offen hat → B landet auf dem Startbildschirm.
  - Link mit falschem Code → „Der Link ist ungültig oder abgelaufen.“
- [ ] **Step 4:** `npm run test:e2e` → alle PASS.
- [ ] **Step 5:** Commit `End-to-End-Tests`.

### Task 11: Deploy und Einrichtungsanleitung

**Files:**
- Create: `.github/workflows/deploy.yml`, `docs/EINRICHTUNG.md`, `README.md`

- [ ] **Step 1:** `deploy.yml`: bei Push auf `main`, nur wenn Secret `FIREBASE_SERVICE_ACCOUNT` gesetzt; `npm ci`, `npm test`, `npm run build` mit `VITE_FIREBASE_*` aus Repository-Variablen, dann `FirebaseExtended/action-hosting-deploy@v0` (`channelId: live`) und `firebase deploy --only firestore:rules`. `authDomain` = `<projekt-id>.web.app`.
- [ ] **Step 2:** `docs/EINRICHTUNG.md` auf Deutsch, Schritt für Schritt mit Klickpfaden: Firebase-Projekt anlegen (Spark), Web-App registrieren, Google-Anmeldung aktivieren, `<projekt-id>.web.app` als autorisierte Domain prüfen, Firestore (Region `europe-west3`) anlegen, Hosting aktivieren, Dienstkonto-Schlüssel erzeugen, GitHub-Secret und -Variablen eintragen, App am Android und iPhone zum Startbildschirm hinzufügen.
- [ ] **Step 3:** `README.md`: Zweck, Link zur Anleitung, Befehle für Entwicklung.
- [ ] **Step 4:** Workflow-Syntax prüfen (`npx --yes action-validator .github/workflows/deploy.yml` oder `actionlint`), `npm run build` → PASS.
- [ ] **Step 5:** Commit `Deploy und Einrichtungsanleitung`.
