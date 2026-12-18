// Prüft, dass der Service Worker die Firebase-Anmeldeseiten (/__/auth/…) nicht an index.html umleitet.
import { readFileSync } from 'node:fs';

const file = process.argv[2] ?? 'dist/sw.js';
let sw;
try {
  sw = readFileSync(file, 'utf8');
} catch {
  console.error(`FEHLER: ${file} fehlt. Führe zuerst "npm run build" aus.`);
  process.exit(1);
}
// workbox schreibt die Denylist als Regex-Literal, z. B. denylist:[/^\/__\//]
if (!/denylist:\s*\[[^\]]*\^\\\/__\\\//.test(sw)) {
  console.error(`FEHLER: ${file} enthält die navigateFallbackDenylist für /__/ nicht.`);
  process.exit(1);
}
console.log(`OK: ${file} schließt /__/ vom Navigations-Fallback aus.`);
