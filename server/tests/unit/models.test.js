// UNIT tests: test one small piece in isolation (no database needed).
const User = require("../../src/models/User");
const Property = require("../../src/models/Property");
const Client = require("../../src/models/Client");
const pick = require("../../src/utils/pick");

const ID = "64b7f0f2a1b2c3d4e5f60718"; // any valid ObjectId

describe("User model validation", () => {
  const valid = { name: "Ali", email: "a@b.com", password: "secret1", agency: "Prime Estates" };

  test("rejects an invalid email", () => {
    const error = new User({ ...valid, email: "not-an-email" }).validateSync();
    expect(error.errors.email.message).toBe("Email is not valid");
  });

  test("rejects a short password", () => {
    expect(new User({ ...valid, password: "123" }).validateSync().errors.password).toBeDefined();
  });

  test("requires an agency and normalises it to lowercase", () => {
    expect(new User({ ...valid, agency: undefined }).validateSync().errors.agency).toBeDefined();
    expect(new User(valid).agency).toBe("prime estates");
  });

  test("defaults the role to agent", () => {
    expect(new User(valid).role).toBe("agent");
  });
});

describe("Property model", () => {
  const valid = { agency: "a", createdBy: ID, title: "3 bed house", purpose: "sale", type: "house", city: "Lahore", price: 5000000 };

  test("a new property is available by default", () => {
    expect(new Property(valid).status).toBe("available");
  });

  test("rejects a negative price and an unknown type", () => {
    const error = new Property({ ...valid, price: -1, type: "castle" }).validateSync();
    expect(error.errors.price).toBeDefined();
    expect(error.errors.type).toBeDefined();
  });
});

describe("Client model", () => {
  test("requires a phone number and defaults to status new", () => {
    const client = new Client({ agency: "a", createdBy: ID, name: "Bilal", purpose: "rent", type: "apartment", city: "Karachi" });
    expect(client.validateSync().errors.phone).toBeDefined();
    expect(client.status).toBe("new");
  });
});

describe("pick helper", () => {
  test("keeps only listed keys that were sent", () => {
    expect(pick({ a: 1, b: 2, c: 3 }, ["a", "c", "d"])).toEqual({ a: 1, c: 3 });
  });
});
