import { afterEach, describe, expect, it, vi } from "vitest";
import { dateInputToIso, formatAmount, formatDate, formatFileSize, formatMoney, isoToDateInput, safeRedirect, tomorrowDateInput } from "./format";

describe("TECH-05 Display formats", () => {
  afterEach(() => {
    vi.useRealTimers();
  });

  it("Given an amount, When formatting it, Then thousands are separated in French", () => {
    const amount = 30000;

    const text = formatAmount(amount);

    expect(text.replace(/\s/g, " ")).toBe("30 000 XOF");
  });

  it("Given a budget range, When formatting it, Then both bounds are shown", () => {
    const money = { currency: "XOF", min: 30000, max: 60000 };

    const text = formatMoney(money);

    expect(text.replace(/\s/g, " ")).toBe("30 000 – 60 000 XOF");
  });

  it("Given a fixed budget, When formatting it, Then a single amount is shown", () => {
    const money = { currency: "EUR", min: 500, max: 500 };

    const text = formatMoney(money);

    expect(text).toBe("500 EUR");
  });

  it("Given no budget, When formatting it, Then a dash is shown", () => {
    const money = null;

    const text = formatMoney(money);

    expect(text).toBe("—");
  });

  it("Given a calendar day, When formatting it, Then the French long date is shown", () => {
    const day = "2026-12-05";

    const text = formatDate(day);

    expect(text).toBe("5 décembre 2026");
  });

  it("Given an unreadable date, When formatting it, Then it is shown as received", () => {
    const value = "bientôt";

    const text = formatDate(value);

    expect(text).toBe("bientôt");
  });

  it("Given no date, When formatting it, Then a dash is shown", () => {
    const value = undefined;

    const text = formatDate(value);

    expect(text).toBe("—");
  });

  it("Given a day picked in a date input, When converting it, Then the end of that local day is sent", () => {
    const day = "2026-12-05";

    const iso = dateInputToIso(day);

    expect(isoToDateInput(iso)).toBe(day);
  });

  it("Given an unreadable ISO date, When filling a date input, Then the input stays empty", () => {
    const iso = "pas une date";

    const day = isoToDateInput(iso);

    expect(day).toBe("");
  });

  it("Given no ISO date, When filling a date input, Then the input stays empty", () => {
    const iso = undefined;

    const day = isoToDateInput(iso);

    expect(day).toBe("");
  });

  it("Given today, When asking for tomorrow, Then the next local day is returned", () => {
    vi.useFakeTimers({ now: new Date(2026, 11, 31, 12) });

    const day = tomorrowDateInput();

    expect(day).toBe("2027-01-01");
  });

  it("Given file sizes, When formatting them, Then bytes, kilobytes and megabytes are used", () => {
    const sizes = [512, 2048, 31457280, 1572864];

    const texts = sizes.map(formatFileSize);

    expect(texts).toEqual(["512 o", "2 Ko", "30 Mo", "1,5 Mo"]);
  });

  it("Given an internal path, When choosing the redirect, Then it is kept", () => {
    const target = "/dashboard/offers";

    const result = safeRedirect(target, "/");

    expect(result).toBe(target);
  });

  it("Given an external address, When choosing the redirect, Then the fallback is used", () => {
    const targets = ["//pirate.example", "https://pirate.example", "/\\pirate.example", undefined];

    const results = targets.map((target) => safeRedirect(target, "/"));

    expect(results).toEqual(["/", "/", "/", "/"]);
  });
});
