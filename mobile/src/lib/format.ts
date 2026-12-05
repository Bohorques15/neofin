// Formatting helpers. All user-visible output is Spanish (Mexico).
// Format digits with the Spanish (Mexico) locale and render the USD symbol explicitly.
const USD_FORMATTER = new Intl.NumberFormat('es-MX', {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export const MONTHS_SHORT = [
  'Ene',
  'Feb',
  'Mar',
  'Abr',
  'May',
  'Jun',
  'Jul',
  'Ago',
  'Sep',
  'Oct',
  'Nov',
  'Dic',
] as const;

const USD_WHOLE_FORMATTER = new Intl.NumberFormat('es-MX', {
  maximumFractionDigits: 0,
});

function formatDollars(amount: number, formatter: Intl.NumberFormat): string {
  const sign = amount < 0 ? '-' : '';
  return `${sign}$${formatter.format(Math.abs(amount))}`;
}

/** Formats an amount as USD currency: 2200 -> "$2,200.00". */
export function formatUSD(amount: number): string {
  return formatDollars(amount, USD_FORMATTER);
}

/** Whole-dollar USD currency for compact chips/labels: 5000 -> "$5,000". */
export function formatUSDWhole(amount: number): string {
  return formatDollars(amount, USD_WHOLE_FORMATTER);
}

/**
 * Sign-aware amount formatting: 2200 -> "+$2,200.00", -85.4 -> "-$85.40".
 * Zero is rendered without a sign.
 */
export function formatSignedUSD(amount: number): string {
  return amount > 0 ? `+${formatUSD(amount)}` : formatUSD(amount);
}

/**
 * Formats a 0-100 percentage value: 72 -> "72%", 8.5 (digits 1) -> "8.5%".
 */
export function formatPercent(value: number, fractionDigits = 0): string {
  return new Intl.NumberFormat('es-MX', {
    style: 'percent',
    minimumFractionDigits: fractionDigits,
    maximumFractionDigits: fractionDigits,
  }).format(value / 100);
}

/** Compact chart labels mirroring the design axis: 2000 -> "2k", 1500 -> "1.5k". */
export function formatCompactNumber(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1000) {
    const thousands = value / 1000;
    const fixed = thousands.toFixed(1);
    const trimmed = fixed.endsWith('.0') ? fixed.slice(0, -2) : fixed;
    return `${trimmed}k`;
  }
  return String(Math.round(value));
}

/** Formats a Date as the transaction timestamp label: "14 May · 10:30". */
export function formatTimestampLabel(date: Date): string {
  const day = String(date.getDate()).padStart(2, '0');
  const month = MONTHS_SHORT[date.getMonth()];
  const hours = String(date.getHours()).padStart(2, '0');
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${day} ${month} · ${hours}:${minutes}`;
}

/** True when both dates fall on the same calendar day. */
export function isSameCalendarDay(a: Date, b: Date): boolean {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

/** Day-pill wording: "Hoy, 15 Sep" for today's date, "05 Sep" otherwise (zero-padded, matching formatTimestampLabel day keys). */
export function formatDayLabel(date: Date, reference: Date = new Date()): string {
  const day = `${String(date.getDate()).padStart(2, '0')} ${MONTHS_SHORT[date.getMonth()]}`;
  return isSameCalendarDay(date, reference) ? `Hoy, ${day}` : day;
}

/** 12-hour time-pill wording: "1:32 AM". */
export function formatTimeLabel(date: Date): string {
  const hours24 = date.getHours();
  const hours12 = hours24 % 12 === 0 ? 12 : hours24 % 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hours12}:${minutes} ${hours24 < 12 ? 'AM' : 'PM'}`;
}

export function parseMoney(text: string): number {
  const clean = text.trim().replace(',', '.');
  return /^-?\d+(\.\d{1,2})?$/.test(clean) && Number.isSafeInteger(Math.round(Number(clean) * 100))
    ? Number(clean) : NaN;
}
