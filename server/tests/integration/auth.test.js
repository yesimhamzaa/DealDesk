// INTEGRATION tests: real Express app + real (in-memory) MongoDB.
const { startDb, stopDb, clearDb, registerUser, auth, app, request } = require("./helpers");

beforeAll(startDb);
afterAll(stopDb);
afterEach(clearDb);

describe("Auth API", () => {
  test("register returns a token and hides the password", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Sara", email: "sara@x.com", password: "secret123", agency: "Prime Estates" });

    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.password).toBeUndefined();
  });

  test("first user of an agency is the manager, the next is an agent", async () => {
    const first = await registerUser("Sara", "sara@x.com");
    const second = await registerUser("Omar", "omar@x.com");
    expect(first.user.role).toBe("manager");
    expect(second.user.role).toBe("agent");
  });

  test("register rejects a duplicate email", async () => {
    await registerUser("Sara", "sara@x.com");
    const res = await request(app)
      .post("/api/auth/register")
      .send({ name: "Other", email: "sara@x.com", password: "secret123", agency: "Other Agency" });
    expect(res.status).toBe(409);
  });

  test("login works with the right password and fails with a wrong one", async () => {
    await registerUser("Sara", "sara@x.com");
    const good = await request(app).post("/api/auth/login").send({ email: "sara@x.com", password: "secret123" });
    expect(good.status).toBe(200);
    const bad = await request(app).post("/api/auth/login").send({ email: "sara@x.com", password: "nope" });
    expect(bad.status).toBe(401);
  });

  test("protected route needs a token", async () => {
    expect((await request(app).get("/api/properties")).status).toBe(401);
  });

  test("only a manager can list the team", async () => {
    const manager = await registerUser("Sara", "sara@x.com");
    const agent = await registerUser("Omar", "omar@x.com");
    expect((await request(app).get("/api/auth/team").set(auth(agent))).status).toBe(403);
    const ok = await request(app).get("/api/auth/team").set(auth(manager));
    expect(ok.body).toHaveLength(2);
  });

  describe("password reset", () => {
    // The server prints the reset link instead of emailing it, so the test reads it from the log.
    async function requestLink(email) {
      const log = jest.spyOn(console, "log").mockImplementation(() => {});
      const res = await request(app).post("/api/auth/forgot-password").send({ email });
      const line = log.mock.calls.map((c) => c[0]).find((t) => String(t).includes("/reset-password/"));
      log.mockRestore();
      return { res, token: line && line.split("/reset-password/")[1] };
    }

    test("gives the same answer for a known and an unknown email", async () => {
      await registerUser("Sara", "sara@x.com");
      const known = await requestLink("sara@x.com");
      const unknown = await requestLink("nobody@x.com");
      expect(known.res.status).toBe(200);
      expect(unknown.res.body).toEqual(known.res.body);
      expect(unknown.token).toBeUndefined(); // no link is created for an unknown email
    });

    test("a valid link sets a new password; the old one stops working", async () => {
      await registerUser("Sara", "sara@x.com");
      const { token } = await requestLink("sara@x.com");

      const reset = await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "newpass99" });
      expect(reset.status).toBe(200);

      const oldLogin = await request(app).post("/api/auth/login").send({ email: "sara@x.com", password: "secret123" });
      const newLogin = await request(app).post("/api/auth/login").send({ email: "sara@x.com", password: "newpass99" });
      expect(oldLogin.status).toBe(401);
      expect(newLogin.status).toBe(200);
    });

    test("a link works only once, and a made-up token is rejected", async () => {
      await registerUser("Sara", "sara@x.com");
      const { token } = await requestLink("sara@x.com");
      await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "newpass99" });

      const again = await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "another99" });
      const fake = await request(app).post("/api/auth/reset-password/not-a-real-token").send({ password: "newpass99" });
      expect(again.status).toBe(400);
      expect(fake.status).toBe(400);
    });

    test("a too-short new password is rejected", async () => {
      await registerUser("Sara", "sara@x.com");
      const { token } = await requestLink("sara@x.com");
      const res = await request(app).post(`/api/auth/reset-password/${token}`).send({ password: "123" });
      expect(res.status).toBe(400);
    });
  });
});
