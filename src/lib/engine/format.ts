/** Number formatting shared by the app, the label and the badge. */

/** Grams with a sensible unit: mg below 1 g, kg and t above. */
export function mass(grams: number, opts: { digits?: number } = {}): { value: string; unit: string } {
  const g = Number.isFinite(grams) ? grams : 0;
  const abs = Math.abs(g);
  if (abs === 0) return { value: '0', unit: 'g' };
  if (abs < 1) return { value: sig(g * 1000, opts.digits ?? 3), unit: 'mg' };
  if (abs < 1000) return { value: sig(g, opts.digits ?? 3), unit: 'g' };
  if (abs < 1_000_000) return { value: sig(g / 1000, opts.digits ?? 3), unit: 'kg' };
  return { value: sig(g / 1_000_000, opts.digits ?? 3), unit: 't' };
}

export function massText(grams: number, digits?: number): string {
  const m = mass(grams, { digits });
  return `${m.value} ${m.unit}`;
}

/** Significant figures without scientific notation, grouped thousands. */
export function sig(n: number, digits = 3): string {
  if (!Number.isFinite(n)) return '–';
  if (n === 0) return '0';
  const abs = Math.abs(n);
  const magnitude = Math.floor(Math.log10(abs));
  const decimals = Math.max(0, digits - 1 - magnitude);
  return n.toLocaleString('en-GB', {
    minimumFractionDigits: Math.min(decimals, 6),
    maximumFractionDigits: Math.min(decimals, 6),
  });
}

export function energy(kwh: number): string {
  if (!Number.isFinite(kwh) || kwh === 0) return '0 kWh';
  if (kwh < 1) return `${sig(kwh * 1000)} Wh`;
  if (kwh < 10_000) return `${sig(kwh)} kWh`;
  return `${sig(kwh / 1000)} MWh`;
}

export function count(n: number): string {
  if (!Number.isFinite(n)) return '–';
  if (n >= 1e9) return `${sig(n / 1e9)} billion`;
  if (n >= 1e6) return `${sig(n / 1e6)} million`;
  return Math.round(n).toLocaleString('en-GB');
}

export function percent(x: number, digits = 0): string {
  if (!Number.isFinite(x)) return '–';
  return `${(x * 100).toFixed(digits)}%`;
}

function pluralWord(w: string): string {
  // Already plural ("tokens", "files"), but not words like "process" or "status".
  if (/[^su]s$/i.test(w) && w.length > 3) return w;
  if (/(s|x|ch|sh)$/i.test(w)) return `${w}es`;
  if (/[^aeiou]y$/i.test(w)) return `${w.slice(0, -1)}ies`;
  return `${w}s`;
}

/** "request" -> "requests", "API call" -> "API calls", "minute streamed" -> "minutes streamed". */
export function plural(unit: string, n = 2): string {
  const u = unit.trim();
  if (n === 1 || !u) return u;
  const words = u.split(/\s+/);
  if (words.length > 1 && /ed$/i.test(words[words.length - 1])) {
    words[0] = pluralWord(words[0]);
    return words.join(' ');
  }
  words[words.length - 1] = pluralWord(words[words.length - 1]);
  return words.join(' ');
}

export function intensity(g: number): string {
  return `${Math.round(g).toLocaleString('en-GB')} g/kWh`;
}
