# Einkaufsliste – Entwurf

Stand: 17.12.2026

## 1. Zweck

Leon liest vor dem Einkauf die Flugblätter der Geschäfte (Billa, Spar, Hofer, Lidl …).
Er trägt Aktionen in eine Einkaufsliste ein.
Für jedes Produkt will er sehen: Wo gibt es das? Wie lange gilt die Aktion?
Leon nutzt Android, seine Freundin ein iPhone. Beide arbeiten an derselben Liste.

## 2. Ziele, Nicht-Ziele, Anti-Ziele

**Ziele**
- Eintrag in wenigen Sekunden erfassen, am Handy, mit einer Hand.
- Geschäft und Gültigkeit jeder Aktion auf einen Blick sehen.
- Listen in Echtzeit zwischen Android und iPhone synchronisieren.
- Einzelne Listen per Link mit anderen Personen teilen.

**Nicht-Ziele**
- Keine To-do-App: keine Fälligkeiten, Erinnerungen, Unteraufgaben, Tagesplanung.
- Keine Sammel-Ansichten über alle Listen („Mein Tag“, „Wichtig“).
- Kein Verschieben von Einträgen in andere Listen.
- Kein App Store.

**Anti-Ziele** (die App ist gescheitert, auch wenn sie technisch läuft)
- Ein Eintrag braucht mehr Tipps als ein Zettel.
- Ein abgehakter Eintrag ist am anderen Handy nach einigen Sekunden noch offen.
- Daten gehen beim Handywechsel verloren.

## 3. Rahmenbedingungen

- Sprache der Oberfläche: Deutsch.
- Farben: Blau und Weiß bzw. leichtes Beige.
- Vorbild für Aufbau und Bedienung: Microsoft To Do.
- Kostenlos im Betrieb.
- Code liegt im GitHub-Repository `LeonZwittnig/einkaufsliste` (öffentlich).

## 4. Lösungswege

| Weg | Vorteil | Nachteil | Entscheidung |
|---|---|---|---|
| Web-App (PWA) + Firebase | Ein Code für Android und iPhone. Kein App Store. Updates sofort. Offline-fähig. | Fühlt sich etwas weniger „nativ“ an. | **Gewählt** |
| Native App (Flutter) | Echte App. | iPhone braucht Apple-Entwicklerkonto (99 USD/Jahr), sonst läuft die App nur 7 Tage. | verworfen |
| Datenbank Supabase statt Firebase | Unabhängiger Anbieter. | Schwächere Offline-Funktion. Kostenloses Projekt pausiert nach 7 Tagen ohne Nutzung. | verworfen |

### Hosting: Firebase Hosting statt GitHub Pages (Entscheidung von Claude)

Leon wollte die App „über GitHub“ betreiben. Der Code liegt auf GitHub.
Eine GitHub Action veröffentlicht jede Änderung automatisch.

Die veröffentlichte App liegt aber auf **Firebase Hosting** (kostenlos), nicht auf GitHub Pages.
Grund: Die Google-Anmeldung ist Pflicht. Auf iPhone-Safari und in einer PWA auf dem Startbildschirm
funktioniert die Firebase-Google-Anmeldung nur zuverlässig, wenn App und Anmeldung auf derselben
Domain laufen. Auf GitHub Pages ist das nicht möglich.

Adresse der App: `https://<firebase-projekt-id>.web.app`

## 5. Technik

- Vite + React + TypeScript.
- PWA: Web-App-Manifest, Service Worker (vite-plugin-pwa), Icon, Startbildschirm-fähig.
- Firebase Authentication: nur Google-Anmeldung, per Redirect.
- Cloud Firestore mit Offline-Cache (persistentLocalCache).
- Firebase Hosting. Deploy per GitHub Action bei jedem Push auf `main`.
- Firestore-Sicherheitsregeln im Repository, mit Tests im Firestore-Emulator.

## 6. Anmeldung

- Beim ersten Start sieht die Person nur den Knopf „Mit Google anmelden“.
- Nach der Anmeldung hängen alle Listen am Google-Konto.
- Auf einem neuen Handy: anmelden, alle Listen sind wieder da.
- Im Menü des Startbildschirms: Name/Foto der Person und „Abmelden“.

## 7. Startbildschirm

```
☰ Einkaufslisten                     (Foto)
──────────────────────────────────────
🛒  Wocheneinkauf               👥   7
🏠  Drogerie                         3
🎉  Party Samstag               👥  12
──────────────────────────────────────
＋ Neue Liste
```

- Jede Zeile zeigt: Emoji in Listenfarbe, Name, Symbol „geteilt“ (nur wenn mehr als 1 Mitglied), Anzahl offener Einträge.
- Reihenfolge der Listen: nach Erstellungsdatum, älteste oben.
- Tippen öffnet die Listenansicht.
- Langes Drücken öffnet ein Menü:
  - Umbenennen
  - Emoji und Farbe ändern
  - Löschen (nur Ersteller) bzw. „Liste entfernen“ (Mitglied, entfernt nur sich selbst)
- „＋ Neue Liste“ fragt Name und Emoji ab und öffnet danach die neue Liste.

## 8. Listenansicht

```
‹ Wocheneinkauf               Sortierung ▾   ⤴
[Alle] [Hofer] [Billa] [Spar]            ← Filter nach Geschäft
──────────────────────────────────────────────
☐ Hofer · 2 Stk · Avocado · 1,49 €          ★
  Mi, 16.12. – Fr, 18.12.
☐ Billa · 1 Pkg · Kaffee · -25 %            ☆
  Do, 10.12. – Mi, 16.12.        (Datum rot)
☐ Spar · 300 g · Schinken                   ☆
☐ Lidl · 1 Pkg · Lachs        (grau)        ☆
  ab Fr · Fr, 18.12. – Sa, 19.12.
▸ Erledigt (4)                [Erledigte löschen]
   ☑ ~~Lidl · 1 Pkg · Butter~~
──────────────────────────────────────────────
[Milch] [Eier] [Brot] [Butter]     ← häufig gekauft
[ ＋ Eintrag hinzufügen                     ]
```

### Kopfzeile
- Links: Pfeil zurück zum Startbildschirm.
- Mitte: Listenname.
- Rechts: Sortierung (Auswahlmenü) und Teilen-Knopf.

### Zeile
- Reihenfolge von links nach rechts: Checkbox, Geschäft, Menge, Produkt, Preis (falls vorhanden), Stern ganz rechts.
- Zweite Zeile (klein): Gültigkeit, falls vorhanden. Notiz, falls vorhanden.
- Leere Felder erscheinen nicht.

### Abhaken
- Checkbox abhaken: Eintrag wird durchgestrichen und wandert in den Bereich „Erledigt“ ganz unten.
- „Erledigt“ ist zuklappbar (Standard: zugeklappt). Neueste Erledigte oben.
- Häkchen entfernen: Eintrag kehrt an seinen ursprünglichen Platz zurück.
- Knopf „Erledigte löschen“ löscht alle erledigten Einträge der Liste, nach Rückfrage.

### Stern
- Stern ganz rechts. Gefüllter Stern = angepinnt.
- Angepinnte Einträge stehen oben, über allen anderen offenen Einträgen.
- Stern entfernen: Eintrag kehrt an seinen ursprünglichen Platz zurück.

### Sortierung (Auswahlmenü oben)
1. **Reihenfolge** (Standard): neuester Eintrag oben.
2. **Nach Geschäft**: Überschrift pro Geschäft, Geschäfte alphabetisch, darin Reihenfolge wie bei 1.
   Einträge ohne Geschäft unter „Ohne Geschäft“ am Ende.
3. **Nach Ablaufdatum**: frühestes Bis-Datum oben. Einträge ohne Datum am Ende.

Angepinnte Einträge stehen bei 1 und 3 ganz oben. Bei 2 stehen sie oben in ihrer Geschäftsgruppe (Entscheidung von Claude).
Die gewählte Sortierung merkt sich die App pro Liste und pro Gerät.

### Filter nach Geschäft
- Leiste mit Chips unter der Kopfzeile: „Alle“ plus jedes Geschäft, das in offenen Einträgen vorkommt.
- Ein Chip zeigt nur die Einträge dieses Geschäfts. Erledigte werden mitgefiltert.
- Der Filter wirkt zusätzlich zur Sortierung. Er wird nicht gespeichert.

### Status der Gültigkeit (heute = Datum am Gerät)
- **Abgelaufen** (Bis-Datum vor heute): Datum in Rot. Eintrag bleibt in der Liste.
- **Startet erst** (Von-Datum nach heute): Eintrag grau, mit Hinweis „ab Fr“ (Wochentag des Von-Datums;
  liegt das Von-Datum mehr als 6 Tage entfernt: „ab 28.12.“).
- Sonst: normale Anzeige.

### Häufig gekauft
- Leiste mit Chips direkt über dem Eingabefeld.
- Zeigt die bis zu 8 Produkte dieser Liste mit der höchsten Anzahl an Einträgen.
- Ein Tipp öffnet das Formular „Neuer Eintrag“ mit ausgefülltem Produktnamen. Sonst nichts ausgefüllt.

### Bearbeiten und Löschen
- Tippen auf eine Zeile öffnet das Formular mit den Werten des Eintrags.
- Nach links wischen löscht den Eintrag. Eine Leiste „Eintrag gelöscht – Rückgängig“ erscheint 5 Sekunden.

## 9. Formular „Eintrag“

Öffnet sich als Blatt von unten. Felder in dieser Reihenfolge:

1. **Geschäft** – Auswahl aus der Geschäfte-Liste der Liste. Letzter Punkt: „Geschäfte bearbeiten …“.
   Optional.
2. **Menge** – freier Text, z. B. „1 Pkg“, „2 Stück“, „300 g“.
   Darunter Schnellknöpfe: Stk, Pkg, g, kg, l. Ein Tipp hängt die Einheit an die Zahl an. Optional.
3. **Produkt** – Textfeld mit Vorschlägen. **Pflichtfeld.**
   - Ab dem 1. Buchstaben: Vorschläge aus früheren Produkten dieser Liste.
   - Treffer: Name beginnt mit dem Text, danach Name enthält den Text. Groß-/Kleinschreibung egal.
   - Innerhalb dieser Gruppen: oft gekaufte oben. Höchstens 6 Vorschläge.
   - Tipp auf Vorschlag übernimmt den Namen.
4. **Gültigkeit** – optional. Feld zeigt „Kein Datum“ oder z. B. „Mi, 16.12. – Fr, 18.12.“. Tipp öffnet den Kalender.
5. **Preis** – freier Text, z. B. „1,99 €“, „-25 %“, „1+1 gratis“. Optional.
6. **Notiz** – freier Text, z. B. „nur mit App“. Optional.

Knöpfe: „Speichern“ und bei bestehendem Eintrag „Löschen“.

### Kalender (Gültigkeit)
- Monatsansicht, Woche beginnt mit Montag, deutsche Monats- und Wochentagsnamen.
- Erster Tipp = Von. Zweiter Tipp = Bis. Tippt man ein Bis vor dem Von, wird das neue Datum zum Von.
- Ein Von ohne Bis ist nicht speicherbar: Gültigkeit hat immer Von und Bis (gleicher Tag erlaubt).
- Schnellwahl-Knöpfe über dem Kalender: **Do – Mi**, **Fr – Sa**, **Do – Sa**.
  - Ein Tipp setzt Von und Bis sofort.
  - Regel: Die App nimmt den Zeitraum, der heute einschließt. Gibt es keinen, nimmt sie den nächsten.
  - Beispiele für Do, 17.12.2026: Do – Mi = 17.12.–23.12. · Fr – Sa = 18.12.–19.12. · Do – Sa = 17.12.–19.12.
  - Beispiel für Mo, 21.12.2026: Do – Mi = 17.12.–23.12. · Fr – Sa = 25.12.–26.12. · Do – Sa = 24.12.–26.12.
- Knopf „Kein Datum“ entfernt die Gültigkeit.

### Datumsformat
- Immer: Wochentag abgekürzt, Komma, Tag.Monat. Beispiel: „Mi, 16.12. – Fr, 18.12.“
- Wochentage: Mo, Di, Mi, Do, Fr, Sa, So. Tag und Monat zweistellig.
- Kein Jahr in der Anzeige.

## 10. Geschäfte bearbeiten

- Jede Liste hat ihre eigene Geschäfte-Liste. Alle Mitglieder sehen und bearbeiten dieselbe.
- Startwerte einer neuen Liste: Billa, Billa Plus, Spar, Hofer, Lidl, Penny, Bipa, DM.
- Hinzufügen, umbenennen, löschen, Reihenfolge per Ziehen ändern.
- Umbenennen ändert auch alle Einträge dieser Liste mit dem alten Namen.
- Löschen entfernt das Geschäft nur aus der Auswahl. Bestehende Einträge behalten den Namen.

## 11. Produkt-Gedächtnis

- Jede Liste merkt sich ihre Produkte mit einem Zähler.
- Speichern eines neuen Eintrags erhöht den Zähler des Produkts um 1.
- Gleichheit: Name ohne Leerzeichen am Rand, Groß-/Kleinschreibung egal.
  Angezeigt wird die zuletzt verwendete Schreibweise.

## 12. Teilen

- Teilen-Knopf rechts oben öffnet das Teilen-Menü des Handys (Web Share API) mit Text und Link.
  Ohne Teilen-Menü: Link in die Zwischenablage kopieren, Meldung „Link kopiert“.
- Link: `https://<app>/#/beitreten/<listId>/<einladungscode>`.
- Wer den Link öffnet: Anmeldung mit Google (falls nötig), dann Frage „Liste ‚Wocheneinkauf' hinzufügen?“.
  Danach erscheint die Liste im eigenen Startbildschirm.
- Rechte eines Mitglieds: alles außer die Liste löschen. Mitglieder dürfen den Link weiter teilen.
- Ersteller: kann in der Listenansicht über „Teilen“ auch den Einladungscode erneuern (alter Link wird ungültig).

## 13. Daten (Firestore)

```
lists/{listId}
  name, emoji, color
  ownerId, memberIds[]           // Google-UIDs
  inviteCode                     // zufällig, 22 Zeichen
  stores[]                       // Namen, in Reihenfolge
  products { <schlüssel>: { name, count } }
  createdAt

lists/{listId}/items/{itemId}
  store?, quantity?, product, price?, note?
  validFrom?, validTo?           // "YYYY-MM-DD", beide oder keins
  starred, checked
  createdAt, checkedAt?
  updatedBy
```

- Startbildschirm-Abfrage: `lists where memberIds array-contains uid`.
- Anzahl offener Einträge: aus der Liste der Einträge im Cache, keine eigene Zählung.

### Sicherheitsregeln
- Lesen/Schreiben einer Liste und ihrer Einträge: nur Mitglieder.
- Liste löschen, `ownerId` und `inviteCode` ändern: nur Ersteller.
- Beitreten: Ein Nicht-Mitglied darf nur sich selbst zu `memberIds` hinzufügen und nur, wenn es den
  richtigen `inviteCode` mitschickt (Feld `joinCode` im Update, Regel vergleicht mit `resource.data.inviteCode`).
- Mitglied entfernt sich selbst: darf nur die eigene UID aus `memberIds` entfernen.

## 14. Design

- Farben: Blau als Akzent (Kopfzeile, Knöpfe, Checkbox, Stern), Hintergrund leichtes Beige, Karten weiß.
- Große Tippflächen (mind. 44 px). Schrift mindestens 16 px in Eingabefeldern (verhindert Zoom am iPhone).
- Aufbau wie Microsoft To Do: Startbildschirm mit Listen, Listenansicht mit Eingabezeile unten.
- Sichere Bereiche am iPhone beachten (Notch, Home-Leiste).

## 15. Offline

- Firestore-Offline-Cache: Lesen, Abhaken, Hinzufügen ohne Netz.
- Änderungen werden bei Netz automatisch synchronisiert.
- Die App-Dateien liegen im Service Worker: Start ohne Netz möglich (nach erster Anmeldung).

## 16. Einrichtung durch Leon

Leon legt einmal ein Firebase-Projekt an. Eine Schritt-für-Schritt-Anleitung (Deutsch) liegt im Repository.
Sie deckt ab: Projekt anlegen, Google-Anmeldung aktivieren, Firestore anlegen, Hosting aktivieren,
Zugangsdaten als GitHub-Secrets hinterlegen.

## 17. Tests

- Reine Logik mit Unit-Tests (Vitest): Datumsformat, Schnellwahl-Zeiträume, Gültigkeits-Status,
  Sortierung/Anpinnen, Vorschläge, Produkt-Gedächtnis.
- Sicherheitsregeln mit Tests im Firestore-Emulator.
- Oberfläche: Playwright-Test gegen den Firebase-Emulator für die Hauptabläufe.

## 18. Offen für den Entwickler

- Genaue Farbtöne, Abstände, Icons.
- Animationen beim Abhaken und Verschieben.
- Auswahl der Emojis und Farben für Listen.
