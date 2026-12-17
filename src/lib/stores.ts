/** Prüft einen Geschäftsnamen. `current` = der Name, der gerade umbenannt wird. Gibt eine Fehlermeldung oder null zurück. */
export function checkStoreName(name: string, stores: string[], current?: string): string | null {
  const n = name.trim().toLowerCase();
  if (!n) return 'Name fehlt';
  const cur = current?.trim().toLowerCase();
  if (stores.some((s) => s.trim().toLowerCase() === n && s.trim().toLowerCase() !== cur)) return 'Gibt es schon';
  return null;
}
