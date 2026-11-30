import { describe, test, expect, vi, beforeEach } from "vitest";

// Fake browser storage and fetch so the api helper can run in Node.
const store = {};
globalThis.localStorage = {
  getItem: (k) => store[k] ?? null,
  setItem: (k, v) => (store[k] = v),
  removeItem: (k) => delete store[k],
};

import { list, create, update, login, forgotPassword, resetPassword } from "../src/api.js";

beforeEach(() => {
  delete store.token;
  globalThis.fetch = vi.fn();
});

describe("api helper", () => {
  test("sends the JWT in the Authorization header", async () => {
    store.token = "abc123";
    fetch.mockResolvedValue({ ok: true, json: async () => [] });

    await list("properties");

    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/properties");
    expect(options.headers.Authorization).toBe("Bearer abc123");
  });

  test("create sends a POST with the body as JSON", async () => {
    fetch.mockResolvedValue({ ok: true, json: async () => ({}) });

    await create("clients", { name: "Bilal" });

    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/clients");
    expect(options.method).toBe("POST");
    expect(JSON.parse(options.body)).toEqual({ name: "Bilal" });
  });

  test("update sends a PUT to the record's URL", async () => {
    fetch.mockResolvedValue({ ok: true, json: async () => ({}) });
    await update("viewings", "42", { status: "done" });
    const [url, options] = fetch.mock.calls[0];
    expect(url).toBe("/api/viewings/42");
    expect(options.method).toBe("PUT");
  });

  test("throws the server's error message when the response is not ok", async () => {
    fetch.mockResolvedValue({ ok: false, json: async () => ({ error: "Wrong email or password" }) });
    await expect(login({})).rejects.toThrow("Wrong email or password");
  });

  test("forgotPassword posts the email; resetPassword posts the new password to the token's URL", async () => {
    fetch.mockResolvedValue({ ok: true, json: async () => ({}) });

    await forgotPassword("sara@x.com");
    expect(fetch.mock.calls[0][0]).toBe("/api/auth/forgot-password");
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ email: "sara@x.com" });

    await resetPassword("abc123", "newpass99");
    expect(fetch.mock.calls[1][0]).toBe("/api/auth/reset-password/abc123");
    expect(JSON.parse(fetch.mock.calls[1][1].body)).toEqual({ password: "newpass99" });
  });
});
