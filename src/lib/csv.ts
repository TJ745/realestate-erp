/** RFC 4180-ish CSV serialization (quotes, commas, newlines escaped). */
export function toCsv(
  headers: string[],
  rows: (string | number | null)[][],
): string {
  const escape = (value: string | number | null): string => {
    if (value === null) return "";
    const text = String(value);
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
  };
  return [headers, ...rows]
    .map((row) => row.map(escape).join(","))
    .join("\r\n");
}
