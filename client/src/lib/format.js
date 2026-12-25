const dayFormat = new Intl.DateTimeFormat(undefined, { day: 'numeric', month: 'short', year: 'numeric' });

/** Format a timestamp or a plain YYYY-MM-DD date (read as local, so it never shifts a day). */
export const formatDate = (value) =>
    value ? dayFormat.format(new Date(value.length === 10 ? `${value}T00:00` : value)) : '–';

export const formatMoney = (amount) => `$${amount.toFixed(2)}`;

export const plural = (n, one, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;

/** Local YYYY-MM-DD, offset by some days: the format date inputs use. */
export const isoDay = (offset = 0) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
