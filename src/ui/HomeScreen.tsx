import { useEffect, useRef, useState } from 'react';
import { signOut, useAuth } from '../auth';
import { createList, subscribeMyLists } from '../data/lists';
import { subscribeItems } from '../data/items';
import { navigate } from '../router';
import type { ShoppingList } from '../lib/types';
import { notifyError } from './notify';
import { ListMenu } from './ListMenu';
import { NewListSheet } from './NewListSheet';
import { Sheet } from './Sheet';
import { ThemeSheet } from './ThemeSheet';

function useOpenCount(listId: string): number | null {
  const [count, setCount] = useState<number | null>(null);
  useEffect(
    () => subscribeItems(listId, (items) => setCount(items.filter((i) => !i.checked).length)),
    [listId],
  );
  return count;
}

function useLongPress(onLong: () => void, onTap: () => void) {
  const timer = useRef<number | undefined>(undefined);
  const start = useRef<{ x: number; y: number } | null>(null);
  const fired = useRef(false);
  const cancel = () => {
    window.clearTimeout(timer.current);
    start.current = null;
  };
  return {
    onPointerDown: (e: React.PointerEvent) => {
      fired.current = false;
      start.current = { x: e.clientX, y: e.clientY };
      timer.current = window.setTimeout(() => {
        fired.current = true;
        start.current = null;
        onLong();
      }, 500);
    },
    onPointerMove: (e: React.PointerEvent) => {
      const s = start.current;
      if (s && Math.hypot(e.clientX - s.x, e.clientY - s.y) > 10) cancel();
    },
    onPointerUp: cancel,
    onPointerCancel: cancel,
    onPointerLeave: cancel,
    onContextMenu: (e: React.MouseEvent) => e.preventDefault(),
    onClick: () => {
      if (fired.current) {
        fired.current = false;
        return;
      }
      onTap();
    },
  };
}

function ListRow({ list, onMenu }: { list: ShoppingList; onMenu(): void }) {
  const open = useOpenCount(list.id);
  const handlers = useLongPress(onMenu, () => navigate(`#/liste/${list.id}`));
  return (
    <button className="list-row" {...handlers}>
      <span className="emoji-circle" style={{ background: list.color }}>
        {list.emoji}
      </span>
      <span className="list-name">{list.name}</span>
      {list.memberIds.length > 1 && (
        <span className="shared" aria-label="geteilt" title="geteilt">
          👥
        </span>
      )}
      <span className="count">{open ?? ''}</span>
    </button>
  );
}

export function HomeScreen() {
  const { user } = useAuth();
  const uid = user!.uid;
  const [lists, setLists] = useState<ShoppingList[] | null>(null);
  const [menuId, setMenuId] = useState<string | null>(null);
  const [newOpen, setNewOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);

  useEffect(() => subscribeMyLists(uid, setLists), [uid]);
  const menuList = lists?.find((l) => l.id === menuId) ?? null;

  return (
    <div className="screen">
      <header className="topbar home-topbar">
        <h1 className="home-title">Einkaufslisten</h1>
        <button className="avatar-btn" aria-label="Konto" onClick={() => setAccountOpen(true)}>
          {user?.photoURL ? (
            <img src={user.photoURL} alt="" referrerPolicy="no-referrer" />
          ) : (
            <span>{(user?.displayName ?? '?').slice(0, 1).toUpperCase()}</span>
          )}
        </button>
      </header>

      <main className="content">
        {lists === null ? (
          <div className="spinner" aria-label="Lädt" />
        ) : lists.length === 0 ? (
          <p className="empty">Noch keine Liste. Lege unten eine an.</p>
        ) : (
          <div className="list-card">
            {lists.map((l) => (
              <ListRow key={l.id} list={l} onMenu={() => setMenuId(l.id)} />
            ))}
          </div>
        )}
      </main>

      <footer className="bottombar">
        <button className="new-list" onClick={() => setNewOpen(true)}>
          ＋ Neue Liste
        </button>
      </footer>

      <NewListSheet
        open={newOpen}
        onClose={() => setNewOpen(false)}
        title="Neue Liste"
        submitLabel="Erstellen"
        onSubmit={({ name, emoji, color }) => {
          const id = createList(uid, name, emoji, color, (e) => notifyError('Speichern fehlgeschlagen', e));
          navigate(`#/liste/${id}`);
        }}
      />
      {menuList && <ListMenu key={menuList.id} list={menuList} uid={uid} onClose={() => setMenuId(null)} />}
      <Sheet open={accountOpen} onClose={() => setAccountOpen(false)} title="Konto">
        <div className="form">
          <p className="account-name">{user?.displayName ?? user?.email ?? 'Angemeldet'}</p>
          <button
            className="btn-secondary"
            onClick={() => {
              setAccountOpen(false);
              setThemeOpen(true);
            }}
          >
            Farbe und Design
          </button>
          <button
            className="btn-secondary"
            onClick={async () => {
              setAccountOpen(false);
              await signOut();
            }}
          >
            Abmelden
          </button>
        </div>
      </Sheet>
      <ThemeSheet open={themeOpen} onClose={() => setThemeOpen(false)} />
    </div>
  );
}
