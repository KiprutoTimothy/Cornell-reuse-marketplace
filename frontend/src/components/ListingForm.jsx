import { useState } from 'react';
import { ApiError, errorSummary } from '../api/client';
import { CATEGORIES, CONDITIONS } from '../constants/listings';
import { validatePhotos } from '../lib/photos';

const EMPTY = { title: '', category: '', condition: '', price: '', description: '', location: '' };

const toFormValues = (l) =>
  l
    ? { title: l.title, category: l.category, condition: l.condition, price: String(l.price),
        description: l.description ?? '', location: l.location ?? '' }
    : EMPTY;

function validate(v) {
  const e = {};
  if (!v.title.trim()) e.title = 'Title is required.';
  if (!v.category) e.category = 'Choose a category.';
  if (!v.condition) e.condition = 'Choose a condition.';
  if (v.price.trim() === '' || Number.isNaN(Number(v.price)) || Number(v.price) < 0) {
    e.price = 'Enter a price of 0 or more (0 = free).';
  }
  return e;
}

// onSubmit(payload, files) may throw; the form shows the error.
export default function ListingForm({ initial, onSubmit, submitLabel = 'Save', withPhotos = false }) {
  const base = toFormValues(initial);
  const [values, setValues] = useState(base);
  const [files, setFiles] = useState([]);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const set = (name) => (e) => setValues((v) => ({ ...v, [name]: e.target.value }));

  function onFiles(e) {
    const picked = Array.from(e.target.files);
    const problem = validatePhotos(picked);
    setErrors((prev) => ({ ...prev, photos: problem }));
    setFiles(problem ? [] : picked);
    if (problem) e.target.value = '';
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setFormError('');
    const clientErrors = validate(values);
    if (Object.keys(clientErrors).length) return setErrors(clientErrors);

    // Only send fields that changed (all required fields count as changed on create)
    const payload = {};
    for (const key of Object.keys(EMPTY)) {
      if (values[key] === base[key]) continue;
      payload[key] = key === 'price' ? Number(values[key]) : values[key].trim();
    }
    if (!initial) {
      // create: required fields always go
      Object.assign(payload, {
        title: values.title.trim(), category: values.category,
        condition: values.condition, price: Number(values.price),
      });
    } else if (Object.keys(payload).length === 0) {
      return setFormError('No changes to save.');
    }

    setErrors({});
    setSaving(true);
    try {
      await onSubmit(payload, files);
    } catch (err) {
      if (err instanceof ApiError && err.status === 400 && err.details.length) {
        const byField = {};
        err.details.forEach((d) => { byField[d.field] = d.message; });
        setErrors(byField);
      } else {
        setFormError(errorSummary(err));
      }
    } finally {
      setSaving(false);
    }
  }

  const field = (name, label, input) => (
    <label style={{ display: 'block', marginBottom: 12 }}>
      <div>{label}</div>
      {input}
      {errors[name] && <div role="alert" style={{ color: 'crimson' }}>{errors[name]}</div>}
    </label>
  );

  return (
    <form onSubmit={handleSubmit} noValidate>
      {field('title', 'Title *', <input value={values.title} onChange={set('title')} />)}
      {field('category', 'Category *',
        <select value={values.category} onChange={set('category')}>
          <option value="">Select…</option>
          {CATEGORIES.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>)}
      {field('condition', 'Condition *',
        <select value={values.condition} onChange={set('condition')}>
          <option value="">Select…</option>
          {CONDITIONS.map(([v, l]) => <option key={v} value={v}>{l}</option>)}
        </select>)}
      {field('price', 'Price (USD, 0 = free) *',
        <input type="number" min="0" step="0.01" value={values.price} onChange={set('price')} />)}
      {field('description', 'Description',
        <textarea rows={4} value={values.description} onChange={set('description')} />)}
      {field('location', 'Pickup location',
        <input value={values.location} onChange={set('location')} />)}
      {withPhotos && field('photos', 'Photos (up to 5; JPEG, PNG or WebP; 5 MB each)',
        <input type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={onFiles} />)}

      {formError && <div role="alert" style={{ color: 'crimson' }}>{formError}</div>}
      <button type="submit" disabled={saving}>{saving ? 'Saving…' : submitLabel}</button>
    </form>
  );
}