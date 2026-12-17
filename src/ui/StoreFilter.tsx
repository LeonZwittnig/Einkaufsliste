interface Props {
  stores: string[];
  selected: string | null;
  onSelect(store: string | null): void;
}

export function StoreFilter({ stores, selected, onSelect }: Props) {
  if (stores.length < 2) return null;
  return (
    <div className="chips filter-bar" role="group" aria-label="Filter nach Geschäft">
      <button className={`chip${selected === null ? ' active' : ''}`} onClick={() => onSelect(null)}>
        Alle
      </button>
      {stores.map((s) => (
        <button
          key={s}
          className={`chip${selected === s ? ' active' : ''}`}
          onClick={() => onSelect(selected === s ? null : s)}
        >
          {s}
        </button>
      ))}
    </div>
  );
}
