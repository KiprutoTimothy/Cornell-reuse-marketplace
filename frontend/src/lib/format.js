export const formatPrice = (p) => (p === 0 ? 'Free' : `$${Number(p).toFixed(2)}`);
export const labelFor = (pairs, value) => pairs.find(([v]) => v === value)?.[1] ?? value;