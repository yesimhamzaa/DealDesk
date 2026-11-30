// Tests the shared CRUD logic with a FAKE model, so no database is needed.
const makeCrud = require("../../src/utils/crudFactory");

// Fake response: records the status code and JSON that the handler sends.
function fakeRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

// Fake Mongoose model that remembers how it was called.
function fakeModel(existingDoc) {
  const query = (result) => Object.assign(Promise.resolve(result), { sort: () => query(result) });
  return {
    find: jest.fn((filter) => query([filter])),                // returns the filter so we can inspect it
    findOne: jest.fn(() => query(existingDoc)),
    create: jest.fn(async (data) => data),
  };
}

const manager = { _id: "m1", role: "manager", agency: "prime" };
const agentA = { _id: "a1", role: "agent", agency: "prime" };
const agentB = { _id: "b1", role: "agent", agency: "prime" };
const options = { name: "thing", fields: ["title"], filters: ["city"] };

describe("list", () => {
  test("always filters by the user's agency and only allowed query filters", async () => {
    const Model = fakeModel(null);
    const res = fakeRes();
    await makeCrud(Model, options).list({ user: agentA, query: { city: "Lahore", hack: "x" } }, res, jest.fn());
    expect(res.json).toHaveBeenCalledWith([{ agency: "prime", city: "Lahore" }]);
  });
});

describe("create", () => {
  test("ignores unknown fields and sets agency and createdBy from the logged-in user", async () => {
    const Model = fakeModel(null);
    const res = fakeRes();
    await makeCrud(Model, options).create({ user: agentA, body: { title: "T", agency: "evil", role: "manager" } }, res, jest.fn());
    expect(Model.create).toHaveBeenCalledWith({ title: "T", agency: "prime", createdBy: "a1" });
    expect(res.status).toHaveBeenCalledWith(201);
  });

  test("stops with 400 when beforeSave reports a problem", async () => {
    const Model = fakeModel(null);
    const res = fakeRes();
    const crud = makeCrud(Model, { ...options, beforeSave: async () => "Bad link" });
    await crud.create({ user: agentA, body: { title: "T" } }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(400);
    expect(Model.create).not.toHaveBeenCalled();
  });
});

describe("update and remove permissions", () => {
  const makeDoc = () => ({ createdBy: "a1", save: jest.fn(), deleteOne: jest.fn() });

  test("404 when the record is not in the user's agency", async () => {
    const res = fakeRes();
    await makeCrud(fakeModel(null), options).update({ user: agentA, params: { id: "1" }, body: {} }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(404);
  });

  test("the creator may update their own record", async () => {
    const doc = makeDoc();
    const res = fakeRes();
    await makeCrud(fakeModel(doc), options).update({ user: agentA, params: { id: "1" }, body: { title: "New" } }, res, jest.fn());
    expect(doc.title).toBe("New");
    expect(doc.save).toHaveBeenCalled();
  });

  test("another agent gets 403 and nothing is saved", async () => {
    const doc = makeDoc();
    const res = fakeRes();
    await makeCrud(fakeModel(doc), options).remove({ user: agentB, params: { id: "1" } }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(403);
    expect(doc.deleteOne).not.toHaveBeenCalled();
  });

  test("the manager may delete any record in the agency", async () => {
    const doc = makeDoc();
    const res = fakeRes();
    await makeCrud(fakeModel(doc), options).remove({ user: manager, params: { id: "1" } }, res, jest.fn());
    expect(doc.deleteOne).toHaveBeenCalled();
  });
});
