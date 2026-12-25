import { MAX_PRICE_CENTS, MIN_PRICE_CENTS, PLATFORM_FEE_RATE } from "./site";

export type EarningSplit = {
  grossCents: number;
  feeCents: number;
  netCents: number;
  feePercent: number;
};

/**
 * Split a paid sale between the platform and the creator.
 * The creator always receives the remainder, so the three numbers add up exactly.
 */
export function calculateSplit(amountCents: number): EarningSplit {
  const grossCents = Math.max(0, Math.round(amountCents));
  const feeCents = Math.round((grossCents * PLATFORM_FEE_RATE) / 100);
  return {
    grossCents,
    feeCents,
    netCents: grossCents - feeCents,
    feePercent: PLATFORM_FEE_RATE,
  };
}

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
});

export function formatUsd(cents: number): string {
  return usd.format((cents ?? 0) / 100);
}

/**
 * Parse a user-entered USD price ("2.99", "$4", "0") into integer cents.
 * Returns null for invalid input outside the allowed paid range.
 */
export function dollarsToCents(input: string | number): number | null {
  const raw = typeof input === "number" ? String(input) : input.trim().replace(/^\$/, "");
  if (!/^\d+(\.\d{1,2})?$/.test(raw)) return null;
  const value = Number(raw);
  if (!Number.isFinite(value)) return null;
  const cents = Math.round(value * 100);
  if (cents < MIN_PRICE_CENTS || cents > MAX_PRICE_CENTS) return null;
  return cents;
}

export function centsToDollarInput(cents: number): string {
  return (cents / 100).toFixed(2);
}

export function isPaidPrice(cents: number): boolean {
  return cents > 0;
}

export function priceLabel(cents: number): string {
  return cents > 0 ? formatUsd(cents) : "Free";
}
