import { describe, expect, it } from "vitest";
import { calculateSplit, centsToDollarInput, dollarsToCents, formatUsd, priceLabel } from "@/lib/pricing";

describe("calculateSplit", () => {
  it("takes a 12% fee rounded to the nearest cent and gives the rest to the creator", () => {
    expect(calculateSplit(299)).toEqual({ grossCents: 299, feeCents: 36, netCents: 263, feePercent: 12 });
    expect(calculateSplit(349)).toEqual({ grossCents: 349, feeCents: 42, netCents: 307, feePercent: 12 });
    expect(calculateSplit(199)).toEqual({ grossCents: 199, feeCents: 24, netCents: 175, feePercent: 12 });
    expect(calculateSplit(99)).toEqual({ grossCents: 99, feeCents: 12, netCents: 87, feePercent: 12 });
    expect(calculateSplit(1000)).toEqual({ grossCents: 1000, feeCents: 120, netCents: 880, feePercent: 12 });
  });

  it("always adds up exactly", () => {
    for (let cents = 1; cents <= 20000; cents += 37) {
      const split = calculateSplit(cents);
      expect(split.feeCents + split.netCents).toBe(cents);
      expect(split.feeCents).toBe(Math.round(cents * 0.12));
    }
  });

  it("never returns negative numbers", () => {
    expect(calculateSplit(-500)).toEqual({ grossCents: 0, feeCents: 0, netCents: 0, feePercent: 12 });
  });
});

describe("money formatting and parsing", () => {
  it("formats USD from cents", () => {
    expect(formatUsd(299)).toBe("$2.99");
    expect(formatUsd(0)).toBe("$0.00");
    expect(formatUsd(123456)).toBe("$1,234.56");
  });

  it("parses valid dollar inputs into cents", () => {
    expect(dollarsToCents("2.99")).toBe(299);
    expect(dollarsToCents("$4")).toBe(400);
    expect(dollarsToCents(" 2.5 ")).toBe(250);
    expect(dollarsToCents("0.99")).toBe(99);
    expect(dollarsToCents("99.99")).toBe(9999);
    expect(dollarsToCents(3.49)).toBe(349);
  });

  it("rejects free, out-of-range and malformed paid prices", () => {
    expect(dollarsToCents("0")).toBeNull();
    expect(dollarsToCents("0.50")).toBeNull();
    expect(dollarsToCents("100")).toBeNull();
    expect(dollarsToCents("4.999")).toBeNull();
    expect(dollarsToCents("abc")).toBeNull();
    expect(dollarsToCents("-3")).toBeNull();
    expect(dollarsToCents("")).toBeNull();
  });

  it("builds labels and dollar inputs", () => {
    expect(priceLabel(0)).toBe("Free");
    expect(priceLabel(299)).toBe("$2.99");
    expect(centsToDollarInput(299)).toBe("2.99");
    expect(centsToDollarInput(400)).toBe("4.00");
  });
});
