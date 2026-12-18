import { useState } from 'react';
import { renameStore, setStores } from '../data/lists';
import { checkStoreName } from '../lib/stores';
import { notifyError } from './notify';
import { Sheet } from './Sheet';

interface Props {
  open: boolean;
  listId: string;
  stores: string[];
  onClose(): void;
  onRenamed?(oldName: string, newName: string): void;
}

const fail = (e: unknown) => notifyError(undefined, e);

export function StoresEditor({ open, listId, stores, onClose, onRenamed }: Props) {
  return (
    <Sheet open={open} onClose={onClose} title="Geschäfte bearbeiten">
      <Editor listId={listId} stores={stores} onClose={onClose} onRenamed={onRenamed} />
    </Sheet>
  );
}

function Editor({ listId, stores, onClose, onRenamed }: Omit<Props, 'open'>) {
  const [newName, setNewName] = useState('');
  const [addError, setAddError] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ old: string; value: string } | null>(null);
  const [editError, setEditError] = useState<string | null>(null);

  const add = (e: React.FormEvent) => {
    e.preventDefault();
    const err = checkStoreName(newName, stores);
    if (err) return setAddError(err);
    setStores(listId, [...stores, newName.trim()]).catch(fail);
    setNewName('');
    setAddError(null);
  };
  const move = (i: number, d: number) => {
    const next = [...stores];
    const [s] = next.splice(i, 1);
    next.splice(i + d, 0, s);
    setStores(listId, next).catch(fail);
  };
  const remove = (name: string) => setStores(listId, stores.filter((s) => s !== name)).catch(fail);
  const commitRename = () => {
    if (!editing) return;
    const v = editing.value.trim();
    if (v === editing.old) return setEditing(null);
    const err = checkStoreName(v, stores, editing.old);
    if (err) return setEditError(err);
    renameStore(listId, editing.old, v).catch(fail);
    onRenamed?.(editing.old, v);
    setEditing(null);
    setEditError(null);
  };

  return (
    <div className="form">
      <ul className="store-list">
        {stores.map((s, i) => (
          <li key={s} className="store-row">
            {editing?.old === s ? (
              <form
                className="store-edit"
                onSubmit={(e) => {
                  e.preventDefault();
                  commitRename();
                }}
              >
                <input
                  className="text-input"
                  aria-label={`${s} umbenennen`}
                  value={editing.value}
                  maxLength={40}
                  autoFocus
                  onChange={(e) => {
                    setEditing({ old: s, value: e.target.value });
                    setEditError(null);
                  }}
                />
                <button type="submit" className="icon-btn" aria-label="Übernehmen">
                  ✓
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label="Abbrechen"
                  onClick={() => {
                    setEditing(null);
                    setEditError(null);
                  }}
                >
                  ✕
                </button>
                {editError && (
                  <div className="field-error" role="alert">
                    {editError}
                  </div>
                )}
              </form>
            ) : (
              <>
                <button
                  type="button"
                  className="store-name"
                  aria-label={`${s} umbenennen`}
                  onClick={() => {
                    setEditing({ old: s, value: s });
                    setEditError(null);
                  }}
                >
                  {s}
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`${s} nach oben`}
                  disabled={i === 0}
                  onClick={() => move(i, -1)}
                >
                  ↑
                </button>
                <button
                  type="button"
                  className="icon-btn"
                  aria-label={`${s} nach unten`}
                  disabled={i === stores.length - 1}
                  onClick={() => move(i, 1)}
                >
                  ↓
                </button>
                <button type="button" className="icon-btn del" aria-label={`${s} löschen`} onClick={() => remove(s)}>
                  ×
                </button>
              </>
            )}
          </li>
        ))}
      </ul>
      <form onSubmit={add} className="store-add">
        <input
          className="text-input"
          placeholder="Neues Geschäft"
          aria-label="Neues Geschäft"
          value={newName}
          maxLength={40}
          onChange={(e) => {
            setNewName(e.target.value);
            setAddError(null);
          }}
        />
        <button type="submit" className="btn-primary" disabled={!newName.trim()}>
          Hinzufügen
        </button>
      </form>
      {addError && (
        <div className="field-error" role="alert">
          {addError}
        </div>
      )}
      <button type="button" className="btn-secondary" onClick={onClose}>
        Fertig
      </button>
    </div>
  );
}
