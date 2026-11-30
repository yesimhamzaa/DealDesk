// The match engine is a pure function, so we can test every rule directly.
const { isMatch } = require("../../src/utils/matching");

const property = { status: "available", purpose: "sale", type: "house", city: "Lahore", price: 8000000, bedrooms: 3 };
const client = { status: "active", purpose: "sale", type: "house", city: "lahore", budgetMin: 5000000, budgetMax: 9000000, minBedrooms: 3 };

describe("isMatch", () => {
  test("matches when every requirement is met (city compared ignoring case)", () => {
    expect(isMatch(property, client)).toBe(true);
  });

  test("does not match when the price is above the budget", () => {
    expect(isMatch({ ...property, price: 9500000 }, client)).toBe(false);
  });

  test("does not match when the price is below the minimum", () => {
    expect(isMatch({ ...property, price: 1000000 }, client)).toBe(false);
  });

  test("budgetMax of 0 means no upper limit", () => {
    expect(isMatch({ ...property, price: 99000000 }, { ...client, budgetMax: 0 })).toBe(true);
  });

  test("does not match when there are too few bedrooms", () => {
    expect(isMatch({ ...property, bedrooms: 2 }, client)).toBe(false);
  });

  test("does not match a different city, type or purpose", () => {
    expect(isMatch({ ...property, city: "Karachi" }, client)).toBe(false);
    expect(isMatch({ ...property, type: "plot" }, client)).toBe(false);
    expect(isMatch({ ...property, purpose: "rent" }, client)).toBe(false);
  });

  test("never matches a property that is not available or a closed client", () => {
    expect(isMatch({ ...property, status: "under_offer" }, client)).toBe(false);
    expect(isMatch(property, { ...client, status: "closed" })).toBe(false);
  });
});
