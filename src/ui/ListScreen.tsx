import { useAuth } from '../auth';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { clearChecked, deleteItem, restoreItem, setChecked, setStarred, subscribeItems } from '../data/items';
import { renewInvite, subscribeList } from '../data/lists';
import { buildJoinUrl } from '../lib/invite';
import { arrangeItems, storesInUse } from '../lib/arrange';
import { topProducts } from '../lib/products';
import type { Item, ShoppingList, SortMode } from '../lib/types';
import { navigate } from '../router';
import { ItemRow } from './ItemRow';
import { ItemSheet } from './ItemSheet';
import { notifyError } from './notify';
import { Snackbar } from './Snackbar';
import { Sheet } from './Sheet';
import { SortMenu } from './SortMenu';
import { StoreFilter } from './StoreFilter';
import { ThemeSheet } from './ThemeSheet';
import { IconBack, IconChevron, IconMore, IconPeople, IconPlus } from './icons';

interface Props {
  listId: string;
}

const isSort = (v: unknown): v is SortMode => v === 'order' || v === 'store' || v === 'expiry';

function loadSort(listId: string): SortMode {
  try {
    const v = localStorage.getItem(`sort:${listId}`);
    return isSort(v) ? v : 'order';
  } catch {
    return 'order';
  }
}

const fail = (e: unknown) => notifyError(undefined, e);

export function ListScreen({ listId }: Props) {
  const { user } = useAuth();
  const [sheet, setSheet] = useState<{ item: Item | null } | null>(null);
  const onOpenItem = (item: Item | null) => setSheet({ item });
  const [list, setList] = useState<ShoppingList | null>(null);
  const [items, setItems] = useState<Item[] | null>(null);
  const [sort, setSort] = useState<SortMode>(() => loadSort(listId));
  const [store, setStore] = useState<string | null>(null);
  const [doneOpen, setDoneOpen] = useState(false);
  const [undo, setUndo] = useState<{ item: Item; key: number } | null>(null);
  const [info, setInfo] = useState<{ text: string; key: number } | null>(null);
  const [moreOpen, setMoreOpen] = useState(false);
  const [themeOpen, setThemeOpen] = useState(false);
  const [slow, setSlow] = useState(false);

  useEffect(() => {
    setSort(loadSort(listId));
    setStore(null);
    setUndo(null);
    setInfo(null);
    setMoreOpen(false);
    setSheet(null);
    setList(null);
    setItems(null);
  }, [listId]);

  useEffect(
    () =>
      subscribeList(listId, (l) => {
        if (l === null) navigate('#/');
        else setList(l);
      }),
    [listId],
  );
  useEffect(() => subscribeItems(listId, setItems), [listId]);

  // Offline und Liste nicht im Cache: nach 8 s Hinweis statt endlosem Spinner (Abo läuft weiter).
  const loaded = list !== null;
  useEffect(() => {
    setSlow(false);
    if (loaded) return;
    const t = window.setTimeout(() => setSlow(true), 8000);
    return () => window.clearTimeout(t);
  }, [listId, loaded]);

  const changeSort = (m: SortMode) => {
    setSort(m);
    try {
      localStorage.setItem(`sort:${listId}`, m);
    } catch {
      /* ignore */
    }
  };

  const stores = useMemo(() => storesInUse(items ?? []), [items]);
  // Gewählter Filter verschwunden (z. B. letzter Eintrag erledigt): Filter zurücksetzen.
  const activeStore = stores.length >= 2 && store !== null && stores.includes(store) ? store : null;
  useEffect(() => {
    if (store !== null && activeStore === null) setStore(null);
  }, [store, activeStore]);
  const arranged = useMemo(() => arrangeItems(items ?? [], sort, activeStore), [items, sort, activeStore]);
  const quick = useMemo(() => (list ? topProducts(list.products) : []), [list]);
  const dismissUndo = useCallback(() => setUndo(null), []);
  const dismissInfo = useCallback(() => setInfo(null), []);
  const showInfo = (text: string) => setInfo({ text, key: Date.now() });

  const share = async () => {
    if (!list) return;
    const url = buildJoinUrl(location.origin + location.pathname, list.id, list.inviteCode);
    if (typeof navigator.share === 'function') {
      try {
        await navigator.share({ title: list.name, text: `Einkaufsliste „${list.name}“`, url });
      } catch (e) {
        // Abbruch durch die Person ist kein Fehler.
        if ((e as { name?: string }).name !== 'AbortError') notifyError('Teilen fehlgeschlagen', e);
      }
      return;
    }
    try {
      await navigator.clipboard.writeText(url);
      showInfo('Link kopiert');
    } catch (e) {
      notifyError('Link konnte nicht kopiert werden', e);
    }
  };
  const renew = () => {
    if (!list) return;
    if (!confirm('Link erneuern? Der alte Link funktioniert dann nicht mehr.')) return;
    setMoreOpen(false);
    // Offline-first: nicht auf den Server warten.
    renewInvite(list.id).catch(fail);
    showInfo('Neuer Link erstellt');
  };
  const isOwner = !!list && !!user && list.ownerId === user.uid;

  const doDelete = (item: Item): Promise<unknown> => {
    const key = Date.now();
    const p = deleteItem(listId, item);
    p.catch((e) => {
      fail(e);
      setUndo((u) => (u?.key === key ? null : u));
    });
    setInfo(null);
    setUndo({ item, key });
    return p;
  };
  const doRestore = () => {
    if (!undo) return;
    restoreItem(listId, undo.item).catch(fail);
    setUndo(null);
  };

  const rowProps = {
    onOpen: (i: Item) => onOpenItem(i),
    onToggleChecked: (i: Item) => void setChecked(listId, i.id, !i.checked).catch(fail),
    onToggleStar: (i: Item) => void setStarred(listId, i.id, !i.starred).catch(fail),
    onDelete: doDelete,
  };

  const openCount = arranged.open.reduce((n, s) => n + s.items.length, 0);

  return (
    <div className="screen list-screen">
      <header className="topbar">
        <button className="icon-btn" aria-label="Zurück" onClick={() => navigate('#/')}>
          <IconBack />
        </button>
        <span className="topbar-spacer" />
        <button className="icon-btn share-btn" aria-label="Teilen" disabled={!list} onClick={() => void share()}>
          <IconPeople />
          {list && list.memberIds.length > 1 && <span className="member-count">{list.memberIds.length}</span>}
        </button>
        <SortMenu mode={sort} onChange={changeSort} />
        <button className="icon-btn" aria-label="Mehr" onClick={() => setMoreOpen(true)}>
          <IconMore />
        </button>
      </header>
      <h1 className="list-title">
        {list && (
          <span className="list-title-emoji" aria-hidden="true">
            {list.emoji}
          </span>
        )}
        {list?.name ?? ''}
      </h1>
      <StoreFilter stores={stores} selected={activeStore} onSelect={setStore} />

      <main className="content list-content">
        {list === null && slow ? (
          <div className="empty">
            <p>Liste nicht verfügbar. Keine Verbindung?</p>
            <button className="btn-secondary" onClick={() => navigate('#/')}>
              Zum Startbildschirm
            </button>
          </div>
        ) : items === null || list === null ? (
          <div className="spinner" aria-label="Lädt" />
        ) : (
          <>
            {openCount === 0 && arranged.done.length === 0 && (
              <p className="empty">Die Liste ist leer. Tippe auf ＋, um einen Eintrag hinzuzufügen.</p>
            )}
            {arranged.open.map((section, idx) =>
              section.items.length === 0 ? null : (
                <section key={section.title ?? `s${idx}`}>
                  {section.title && <h2 className="section-title">{section.title}</h2>}
                  <div className="item-list">
                    {section.items.map((it) => (
                      <ItemRow key={it.id} item={it} {...rowProps} />
                    ))}
                  </div>
                </section>
              ),
            )}
            {arranged.done.length > 0 && (
              <section className="done-section">
                <div className="done-head">
                  <button
                    className="done-toggle"
                    aria-expanded={doneOpen}
                    aria-label={`Erledigt (${arranged.done.length})`}
                    onClick={() => setDoneOpen((o) => !o)}
                  >
                    <IconChevron open={doneOpen} />
                    Erledigt <span className="done-count">{arranged.done.length}</span>
                  </button>
                  <button
                    className="done-clear"
                    onClick={() => {
                      if (confirm('Alle erledigten Einträge löschen?')) clearChecked(listId).catch(fail);
                    }}
                  >
                    Erledigte löschen
                  </button>
                </div>
                {doneOpen && (
                  <div className="item-list">
                    {arranged.done.map((it) => (
                      <ItemRow key={it.id} item={it} {...rowProps} />
                    ))}
                  </div>
                )}
              </section>
            )}
          </>
        )}
      </main>

      {list && (
        <button className="fab" aria-label="Eintrag hinzufügen" onClick={() => onOpenItem(null)}>
          <IconPlus />
        </button>
      )}

      {sheet && list && user && (
        <ItemSheet
          open
          list={list}
          uid={user.uid}
          item={sheet.item}
          quick={quick}
          onClose={() => setSheet(null)}
          onDelete={(i) => void doDelete(i).catch(() => undefined)}
        />
      )}

      <Sheet open={moreOpen} onClose={() => setMoreOpen(false)} title="Liste">
        <div className="menu">
          <button
            className="menu-item"
            onClick={() => {
              setMoreOpen(false);
              setThemeOpen(true);
            }}
          >
            Farbe und Design
          </button>
          {isOwner && (
            <button className="menu-item" onClick={renew}>
              Link erneuern
            </button>
          )}
        </div>
      </Sheet>
      <ThemeSheet open={themeOpen} onClose={() => setThemeOpen(false)} />

      {info && !undo && <Snackbar key={info.key} message={info.text} onDismiss={dismissInfo} />}

      {undo && (
        <Snackbar
          key={undo.key}
          message="Eintrag gelöscht"
          actionLabel="Rückgängig"
          onAction={doRestore}
          onDismiss={dismissUndo}
        />
      )}
    </div>
  );
}
