/** All money is stored as integer paise (or cents) so rounding is exact. */

export function rupeesToPaise(value: number | string): number {
  const n = typeof value === "string" ? Number(value) : value;
  if (!Number.isFinite(n)) return 0;
  return Math.round(n * 100);
}

export function paiseToRupees(paise: number): number {
  return paise / 100;
}

export function formatMoney(paise: number, currency = "INR"): string {
  const sign = paise < 0 ? "-" : "";
  const abs = Math.abs(paise);
  const rupees = Math.floor(abs / 100);
  const fraction = abs % 100;
  const grouped = rupees.toLocaleString("en-IN");
  const body = `${grouped}.${fraction.toString().padStart(2, "0")}`;
  if (currency === "INR") return `${sign}₹${body}`;
  return `${sign}${currency} ${body}`;
}

/**
 * Split a total into n equal shares that sum exactly to the total.
 * Remainder paise go to the first `remainder` people (stable by given order).
 */
export function splitEqual(totalPaise: number, n: number): number[] {
  if (n <= 0) return [];
  const base = Math.floor(totalPaise / n);
  const remainder = totalPaise - base * n;
  return Array.from({ length: n }, (_, i) => base + (i < remainder ? 1 : 0));
}

export function sharesSum(shares: { amountPaise: number }[]): number {
  return shares.reduce((s, x) => s + x.amountPaise, 0);
}
