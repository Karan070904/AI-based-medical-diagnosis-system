export function parseCsv(text) {
  return text
    .split(/\r?\n/)
    .filter((line) => line.trim())
    .map((line) => line.split(',').map((cell) => cell.trim()));
}

/** Returns a number, or null for blanks and "?" so the row can be skipped. */
export function num(cell) {
  if (cell === undefined || cell === '' || cell === '?') return null;
  const value = Number(cell);
  return Number.isFinite(value) ? value : null;
}

export const complete = (record) => Object.values(record.values).every((v) => v !== null && v !== undefined);
