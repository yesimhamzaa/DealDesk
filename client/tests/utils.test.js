import { describe, test, expect } from "vitest";
import { formatPrice, toLocalInput, toForm } from "../src/utils.js";

describe("utils", () => {
  test("formatPrice adds thousands separators", () => {
    expect(formatPrice(1200000)).toMatch(/^1.200.000$/);
  });

  test("toLocalInput gives the datetime-local format in local time", () => {
    const saved = new Date(2026, 11, 1, 10, 30).toISOString(); // 1 Dec 2026, 10:30 local
    expect(toLocalInput(saved)).toBe("2026-12-01T10:30");
  });

  test("toForm keeps only the form's keys and fills gaps with defaults", () => {
    const empty = { title: "", bedrooms: 0 };
    const saved = { _id: "1", title: "House", agency: "x" }; // no bedrooms saved
    expect(toForm(saved, empty)).toEqual({ title: "House", bedrooms: 0 });
  });
});
