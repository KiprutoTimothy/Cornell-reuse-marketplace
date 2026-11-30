import { CATEGORIES, CONDITIONS, LIMITS } from '../constants/listings';
import { SEARCH_MAX, SORTS, STATUS_FILTERS } from '../lib/browseFilters';

function SelectField({ name, label, values, onChange, options }) {
  const id = `browse-${name}`;
  return (
    <div className="browse-field">
      <label htmlFor={id}>{label}</label>
      <select id={id} value={values[name]} onChange={(e) => onChange(name, e.target.value)}>
        {options.map(([value, text]) => <option key={value} value={value}>{text}</option>)}
      </select>
    </div>
  );
}

function PriceField({ name, label, values, errors, onChange }) {
  const id = `browse-${name}`;
  const error = errors[name];
  return (
    <div className="browse-field browse-field--price">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="number"
        inputMode="decimal"
        min="0"
        max={LIMITS.PRICE_MAX}
        step="0.01"
        placeholder="$"
        value={values[name]}
        onChange={(e) => onChange(name, e.target.value)}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? `${id}-error` : undefined}
      />
      {error && <p id={`${id}-error`} className="browse-field__error" role="alert">{error}</p>}
    </div>
  );
}

// `values` are the control values, `errors` maps a field name to its message.
export default function FilterBar({ values, errors, onChange }) {
  return (
    <form className="browse-filters" role="search" onSubmit={(e) => e.preventDefault()}>
      <div className="browse-field browse-field--search">
        <label htmlFor="browse-q">Search</label>
        <input
          id="browse-q"
          type="search"
          maxLength={SEARCH_MAX}
          placeholder="Search by title or description…"
          value={values.q}
          onChange={(e) => onChange('q', e.target.value)}
        />
      </div>
      <SelectField
        name="category"
        label="Category"
        values={values}
        onChange={onChange}
        options={[['', 'All categories'], ...CATEGORIES]}
      />
      <SelectField
        name="condition"
        label="Condition"
        values={values}
        onChange={onChange}
        options={[['', 'Any condition'], ...CONDITIONS]}
      />
      <PriceField name="minPrice" label="Min price" values={values} errors={errors} onChange={onChange} />
      <PriceField name="maxPrice" label="Max price" values={values} errors={errors} onChange={onChange} />
      <SelectField name="status" label="Status" values={values} onChange={onChange} options={STATUS_FILTERS} />
      <SelectField name="sort" label="Sort by" values={values} onChange={onChange} options={SORTS} />
    </form>
  );
}