// Removable tags for the filters that are currently narrowing the results.
export default function ActiveFilters({ chips, onRemove, onClearAll }) {
  if (chips.length === 0) return null;
  return (
    <div className="browse-active">
      <ul className="browse-active__list" aria-label="Active filters">
        {chips.map(({ key, label }) => (
          <li key={key}>
            <button
              type="button"
              className="browse-chip"
              aria-label={`Remove filter: ${label}`}
              onClick={() => onRemove(key)}
            >
              {label} <span aria-hidden="true">×</span>
            </button>
          </li>
        ))}
      </ul>
      <button type="button" className="browse-link-button" onClick={onClearAll}>Clear all</button>
    </div>
  );
}
