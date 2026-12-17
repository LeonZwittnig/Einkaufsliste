import { useState } from 'react';
import { deleteList, leaveList, updateListMeta } from '../data/lists';
import type { ShoppingList } from '../lib/types';
import { NewListSheet } from './NewListSheet';
import { notifyError } from './notify';
import { Sheet } from './Sheet';

interface Props {
  list: ShoppingList | null;
  uid: string;
  onClose(): void;
}

type Mode = 'menu' | 'rename' | 'style' | 'confirm-delete';

export function ListMenu({ list, uid, onClose }: Props) {
  const [mode, setMode] = useState<Mode>('menu');
  if (!list) return null;
  const isOwner = list.ownerId === uid;

  // Schreibvorgänge nie abwarten (offline lösen sie sich erst bei Verbindung): sofort schließen.
  const run = (fn: () => Promise<void>) => {
    fn().catch((e) => notifyError('Speichern fehlgeschlagen', e));
    onClose();
  };

  if (mode === 'rename') {
    return (
      <NewListSheet
        open
        onClose={onClose}
        title="Umbenennen"
        submitLabel="Speichern"
        initial={list}
        onSubmit={({ name }) => {
          updateListMeta(list.id, { name }).catch((e) => notifyError('Speichern fehlgeschlagen', e));
        }}
        withStyle={false}
        key="rename"
      />
    );
  }
  if (mode === 'style') {
    return (
      <NewListSheet
        open
        onClose={onClose}
        title="Emoji und Farbe"
        submitLabel="Speichern"
        withName={false}
        initial={list}
        onSubmit={({ emoji, color }) => {
          updateListMeta(list.id, { emoji, color }).catch((e) => notifyError('Speichern fehlgeschlagen', e));
        }}
        key="style"
      />
    );
  }

  return (
    <Sheet open onClose={onClose} title={list.name}>
      {mode === 'menu' ? (
        <div className="menu">
          <button className="menu-item" onClick={() => setMode('rename')}>
            Umbenennen
          </button>
          <button className="menu-item" onClick={() => setMode('style')}>
            Emoji und Farbe ändern
          </button>
          {isOwner ? (
            <button className="menu-item danger" onClick={() => setMode('confirm-delete')}>
              Löschen
            </button>
          ) : (
            <button
              className="menu-item danger"
              onClick={() => run(() => leaveList(list.id, uid))}
            >
              Liste entfernen
            </button>
          )}
        </div>
      ) : (
        <div className="form">
          <p>Liste ‚{list.name}' für alle löschen?</p>
          <button
            className="btn-danger"
            onClick={() => run(() => deleteList(list.id))}
          >
            Löschen
          </button>
          <button className="btn-secondary" onClick={() => setMode('menu')}>
            Abbrechen
          </button>
        </div>
      )}
    </Sheet>
  );
}
