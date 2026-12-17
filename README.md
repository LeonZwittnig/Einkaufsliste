# Einkaufsliste

Web-App (PWA) für geteilte Einkaufslisten. Sie zeigt, bis wann eine Aktion gilt. Die Anmeldung läuft über Google. Änderungen erscheinen in Echtzeit auf allen Handys.

**Einrichtung und Veröffentlichung:** siehe [docs/EINRICHTUNG.md](docs/EINRICHTUNG.md).

## Voraussetzungen

- Node 22
- Java 25 (nur für die Firebase-Emulatoren)

## Befehle

| Befehl | Zweck |
| --- | --- |
| `npm run dev:emu` | App lokal mit Emulatoren starten |
| `npm test` | Unit-Tests |
| `npm run test:rules` | Firestore-Regeln testen |
| `npm run test:e2e` | End-to-End-Tests |
| `npm run build` | Produktions-Build |

`npm run icons` erzeugt die App-Symbole. Playwright muss dafür über `NODE_PATH` erreichbar sein.
