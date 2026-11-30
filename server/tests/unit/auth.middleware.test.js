const jwt = require("jsonwebtoken");
const { protect, restrictTo } = require("../../src/middleware/auth");

process.env.JWT_SECRET = "test-secret";

// A fake response object that records what the middleware does.
function fakeRes() {
  const res = {};
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
}

describe("protect middleware", () => {
  test("returns 401 when there is no token", async () => {
    const res = fakeRes();
    const next = jest.fn();
    await protect({ headers: {} }, res, next);
    expect(res.status).toHaveBeenCalledWith(401);
    expect(next).not.toHaveBeenCalled();
  });

  test("returns 401 for a token signed with the wrong secret", async () => {
    const res = fakeRes();
    const bad = jwt.sign({ id: "123" }, "wrong-secret");
    await protect({ headers: { authorization: `Bearer ${bad}` } }, res, jest.fn());
    expect(res.status).toHaveBeenCalledWith(401);
  });
});

describe("restrictTo middleware", () => {
  test("lets an allowed role through", () => {
    const next = jest.fn();
    restrictTo("manager")({ user: { role: "manager" } }, fakeRes(), next);
    expect(next).toHaveBeenCalled();
  });

  test("blocks a different role with 403", () => {
    const res = fakeRes();
    const next = jest.fn();
    restrictTo("manager")({ user: { role: "agent" } }, res, next);
    expect(res.status).toHaveBeenCalledWith(403);
    expect(next).not.toHaveBeenCalled();
  });
});
