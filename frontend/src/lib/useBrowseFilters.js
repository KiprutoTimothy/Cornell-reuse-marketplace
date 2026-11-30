import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  DEFAULT_SORT, FILTER_KEYS, TEXT_KEYS, readFilters, readPage, validateFilters,
} from './browseFilters';

const DEBOUNCE_MS = 300;
const EMPTY_TEXT = { q: '', minPrice: '', maxPrice: '' };
const pickText = (f) => Object.fromEntries(TEXT_KEYS.map((k) => [k, f[k]]));

// Browse filters live in the URL (shareable, back button works). Text inputs are
// kept in a local draft first and written to the URL once typing pauses, so a
// controlled input never waits on a router navigation.
export function useBrowseFilters() {
  const [params, setParams] = useSearchParams();
  const filters = useMemo(() => readFilters(params), [params]);
  const page = readPage(params);

  const [draft, setDraft] = useState(() => pickText(filters));
  const [errors, setErrors] = useState({});
  // Trimmed text values last written to, or read from, the URL.
  const synced = useRef(pickText(filters));

  // The URL changed from outside (back button, pasted link): replace the drafts.
  useEffect(() => {
    const url = pickText(filters);
    if (TEXT_KEYS.some((k) => url[k] !== synced.current[k])) {
      synced.current = url;
      setDraft(url);
      setErrors({});
    }
  }, [filters]);

  // Write the drafts to the URL after a pause. Invalid fields are skipped and
  // reported in `errors`; valid ones still go through.
  useEffect(() => {
    if (TEXT_KEYS.every((k) => draft[k].trim() === synced.current[k])) return undefined;
    const timer = setTimeout(() => {
      const found = validateFilters(draft);
      setErrors(found);
      const next = Object.fromEntries(
        TEXT_KEYS.map((k) => [k, found[k] ? synced.current[k] : draft[k].trim()]),
      );
      if (TEXT_KEYS.every((k) => next[k] === synced.current[k])) return;
      synced.current = next;
      setParams((prev) => {
        const out = new URLSearchParams(prev);
        TEXT_KEYS.forEach((k) => (next[k] ? out.set(k, next[k]) : out.delete(k)));
        out.delete('page');
        return out;
      }, { replace: true });
    }, DEBOUNCE_MS);
    return () => clearTimeout(timer);
  }, [draft, setParams]);

  const update = useCallback((mutate) => {
    setParams((prev) => {
      const out = new URLSearchParams(prev);
      mutate(out);
      out.delete('page');
      return out;
    }, { replace: true });
  }, [setParams]);

  const setField = useCallback((name, value) => {
    if (TEXT_KEYS.includes(name)) {
      setDraft((d) => ({ ...d, [name]: value }));
    } else {
      update((out) => (value && !(name === 'sort' && value === DEFAULT_SORT) ? out.set(name, value) : out.delete(name)));
    }
  }, [update]);

  const clearField = useCallback((name) => {
    if (TEXT_KEYS.includes(name)) {
      synced.current = { ...synced.current, [name]: '' };
      setDraft((d) => ({ ...d, [name]: '' }));
      setErrors((e) => ({ ...e, [name]: undefined }));
    }
    update((out) => out.delete(name));
  }, [update]);

  const clearAll = useCallback(() => {
    synced.current = EMPTY_TEXT;
    setDraft(EMPTY_TEXT);
    setErrors({});
    update((out) => FILTER_KEYS.forEach((k) => k !== 'sort' && out.delete(k)));
  }, [update]);

  const goToPage = useCallback((p, { replace = false } = {}) => {
    setParams((prev) => {
      const out = new URLSearchParams(prev);
      if (p > 1) out.set('page', String(p)); else out.delete('page');
      return out;
    }, { replace });
  }, [setParams]);

  return {
    filters, // what is applied (and fetched)
    values: { ...filters, ...draft }, // what the controls show
    errors,
    page,
    setField,
    clearField,
    clearAll,
    goToPage,
  };
}
