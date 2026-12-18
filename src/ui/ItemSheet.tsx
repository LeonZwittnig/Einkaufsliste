import { useState } from 'react';
import { addItem, updateItem } from '../data/items';
import { diffItemPatch } from '../lib/itemdiff';
import { formatRange } from '../lib/dates';
import { suggestProducts } from '../lib/products';
import { appendUnit, type Unit } from '../lib/quantity';
import type { IsoDate, Item, ShoppingList } from '../lib/types';
import { DateRangePicker } from './DateRangePicker';
import { notifyError } from './notify';
import { Sheet } from './Sheet';
import { StoresEditor } from './StoresEditor';

interface Props {
  open: boolean;
  list: ShoppingList;
  uid: string;
  /** null = neuer Eintrag */
  item: Item | null;
  prefillProduct?: string;
  /** Häufig gekaufte Produkte als Schnellwahl (nur bei neuem Eintrag) */
  quick?: string[];
  onClose(): void;
  onDelete(item: Item): void;
}

const UNITS: Unit[] = ['Stk', 'Pkg', 'g', 'kg', 'l'];
const EDIT_STORES = '__edit_stores__';
const fail = (e: unknown) => notifyError(undefined, e);

export function ItemSheet(props: Props) {
  // Inhalt wird nur bei offenem Sheet gemountet, damit der Zustand beim Öffnen frisch ist.
  return (
    <Sheet open={props.open} onClose={props.onClose} title={props.item ? 'Eintrag bearbeiten' : 'Neuer Eintrag'}>
      <Form {...props} />
    </Sheet>
  );
}

function Form({ list, uid, item, prefillProduct, quick = [], onClose, onDelete }: Props) {
  const [store, setStore] = useState(item?.store ?? '');
  const [quantity, setQuantity] = useState(item?.quantity ?? '');
  const [product, setProduct] = useState(item?.product ?? prefillProduct ?? '');
  const [from, setFrom] = useState<IsoDate | undefined>(item?.validFrom);
  const [to, setTo] = useState<IsoDate | undefined>(item?.validTo);
  const [price, setPrice] = useState(item?.price ?? '');
  const [note, setNote] = useState(item?.note ?? '');
  const [showSuggest, setShowSuggest] = useState(!item && !prefillProduct);
  const [calendar, setCalendar] = useState(false);
  const [storesOpen, setStoresOpen] = useState(false);

  const trimmed = product.trim();
  const suggestions = showSuggest && trimmed ? suggestProducts(list.products, trimmed) : [];
  const visibleSuggestions =
    suggestions.length === 1 && suggestions[0] === trimmed ? [] : suggestions;
  const storeOptions = store && !list.stores.includes(store) ? [...list.stores, store] : list.stores;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!trimmed) return;
    const data = {
      product: trimmed,
      store: store || undefined,
      quantity: quantity.trim() || undefined,
      price: price.trim() || undefined,
      note: note.trim() || undefined,
      validFrom: from && to ? from : undefined,
      validTo: from && to ? to : undefined,
    };
    // Offline-first: nicht auf die Bestätigung des Servers warten.
    if (item) {
      // Nur geänderte Felder senden, damit gleichzeitige Änderungen vom anderen Handy bleiben.
      const patch = diffItemPatch(item, data);
      if (Object.keys(patch).length > 0) updateItem(list.id, item.id, patch).catch(fail);
    } else {
      addItem(list.id, uid, data).catch(fail);
    }
    onClose();
  };

  return (
    <>
      <form onSubmit={submit} className="form item-form">
        {!item && quick.length > 0 && (
          <div className="chips quick-bar" aria-label="Häufig gekauft">
            {quick.map((name) => (
              <button
                key={name}
                type="button"
                className={'chip' + (name === trimmed ? ' active' : '')}
                onClick={() => {
                  setProduct(name);
                  setShowSuggest(false);
                }}
              >
                {name}
              </button>
            ))}
          </div>
        )}
        <label className="field">
          <span className="field-label">Geschäft</span>
          <select
            className="text-input"
            value={store}
            onChange={(e) => {
              if (e.target.value === EDIT_STORES) setStoresOpen(true);
              else setStore(e.target.value);
            }}
          >
            <option value="">– kein Geschäft –</option>
            {storeOptions.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
            <option value={EDIT_STORES}>Geschäfte bearbeiten …</option>
          </select>
        </label>

        <div className="field">
          <label className="field-label" htmlFor="f-quantity">
            Menge
          </label>
          <input
            id="f-quantity"
            className="text-input"
            value={quantity}
            maxLength={40}
            autoComplete="off"
            onChange={(e) => setQuantity(e.target.value)}
          />
          <div className="unit-row" role="group" aria-label="Einheit">
            {UNITS.map((u) => (
              <button key={u} type="button" className="chip unit-btn" onClick={() => setQuantity(appendUnit(quantity, u))}>
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="field">
          <label className="field-label" htmlFor="f-product">
            Produkt
          </label>
          <input
            id="f-product"
            className="text-input"
            value={product}
            maxLength={80}
            autoComplete="off"
            autoFocus={!item && !prefillProduct}
            required
            onChange={(e) => {
              setProduct(e.target.value);
              setShowSuggest(true);
            }}
          />
          {visibleSuggestions.length > 0 && (
            <ul className="suggest" role="listbox" aria-label="Vorschläge">
              {visibleSuggestions.map((s) => (
                <li key={s} role="option" aria-selected={false}>
                  <button
                    type="button"
                    className="suggest-item"
                    onClick={() => {
                      setProduct(s);
                      setShowSuggest(false);
                    }}
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>

        <div className="field">
          <span className="field-label">Gültigkeit</span>
          <button type="button" className="text-input date-field" onClick={() => setCalendar(true)}>
            {from && to ? formatRange(from, to) : 'Kein Datum'}
          </button>
        </div>

        <label className="field">
          <span className="field-label">Preis</span>
          <input
            className="text-input"
            value={price}
            maxLength={40}
            autoComplete="off"
            onChange={(e) => setPrice(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field-label">Notiz</span>
          <input
            className="text-input"
            value={note}
            maxLength={200}
            autoComplete="off"
            onChange={(e) => setNote(e.target.value)}
          />
        </label>

        <div className="form-actions">
          {item && (
            <button
              type="button"
              className="btn-danger"
              onClick={() => {
                onDelete(item);
                onClose();
              }}
            >
              Löschen
            </button>
          )}
          <button type="submit" className="btn-primary" disabled={!trimmed}>
            Speichern
          </button>
        </div>
      </form>

      {calendar && (
        <DateRangePicker
          from={from}
          to={to}
          onChange={(f, t) => {
            setFrom(f);
            setTo(t);
          }}
          onClose={() => setCalendar(false)}
        />
      )}
      <StoresEditor
        open={storesOpen}
        listId={list.id}
        stores={list.stores}
        onClose={() => setStoresOpen(false)}
        onRenamed={(o, n) => setStore((s) => (s === o ? n : s))}
      />
    </>
  );
}
