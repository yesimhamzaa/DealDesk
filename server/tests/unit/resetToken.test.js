// UNIT tests for the password-reset token helper (no database needed).
const { createResetToken, hashToken } = require("../../src/utils/resetToken");

describe("reset token", () => {
  test("the stored hash is the hash of the emailed token, and is not the token itself", () => {
    const { token, hash } = createResetToken();
    expect(hash).toBe(hashToken(token));
    expect(hash).not.toBe(token);
    expect(hash).toHaveLength(64); // SHA-256 as hex
  });

  test("every token is different (unguessable)", () => {
    expect(createResetToken().token).not.toBe(createResetToken().token);
  });

  test("the link expires about 15 minutes from now", () => {
    const { expires } = createResetToken();
    const minutes = (expires - Date.now()) / 60000;
    expect(minutes).toBeGreaterThan(14);
    expect(minutes).toBeLessThanOrEqual(15);
  });
});
