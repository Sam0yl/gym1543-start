/**
 * Разбор числового ответа: принимает целые, десятичные (точка или запятая),
 * обыкновенные дроби («5/2») и смешанные числа («1 2/3», «-1 2/3»).
 */
export function parseNumeric(input: string): number | null {
  const orig = input
    .trim()
    .replace(/[\u2212\u2013\u2014]/g, '-')
    .replace(/\u00a0/g, ' ')
    .replace(/\s+/g, ' ');

  if (!orig) return null;

  // Смешанное число: "1 2/3" или "-1 2/3"
  const mixed = orig.match(/^([+-]?\d+)\s+(\d+)\s*\/\s*(\d+)$/);
  if (mixed) {
    const whole = Number(mixed[1]);
    const num = Number(mixed[2]);
    const den = Number(mixed[3]);
    if (!den) return null;
    return whole < 0 ? whole - num / den : whole + num / den;
  }

  const compact = orig.replace(/\s+/g, '').replace(/,/g, '.').replace(/^\+/, '');

  // Обыкновенная дробь: "5/2", "-5/2", "5.5/2"
  const frac = compact.match(
    /^([+-]?(?:\d+(?:\.\d+)?|\.\d+))\/([+-]?(?:\d+(?:\.\d+)?|\.\d+))$/,
  );
  if (frac) {
    const a = Number(frac[1]);
    const b = Number(frac[2]);
    if (!Number.isFinite(a) || !Number.isFinite(b) || b === 0) return null;
    return a / b;
  }

  // Целое или десятичное
  if (/^[+-]?(?:\d+(?:\.\d+)?|\.\d+)$/.test(compact)) {
    const v = Number(compact);
    return Number.isFinite(v) ? v : null;
  }

  return null;
}

export function checkNumeric(
  input: string,
  value: number,
  tolerance: number,
): boolean {
  const v = parseNumeric(input);
  if (v === null) return false;
  return Math.abs(v - value) <= tolerance + 1e-9;
}

export function formatNumber(value: number): string {
  return String(value).replace('.', ',');
}
