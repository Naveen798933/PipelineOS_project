// Mongoose references may be ObjectIds, populated documents, or null.
export const refId = (value: unknown): string => {
  if (value == null) return '';
  const id = (typeof value === 'object' && '_id' in value) ? value._id : value;
  return id == null ? '' : String(id);
};

export const pageSize = (value: unknown, fallback: number): number =>
  Math.min(100, Math.max(1, typeof value === 'string' || typeof value === 'number' ? parseInt(String(value), 10) || fallback : fallback));

export const csvCell = (value: unknown): string => {
  let text = String(value ?? '');
  if (typeof value === 'string' && /^[\s]*[=+@-]|^[\t\r\n]/.test(text)) text = "'" + text;
  return '"' + text.replace(/"/g, '""') + '"';
};
