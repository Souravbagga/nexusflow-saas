import { describe, expect, it } from "vitest";
import { loginSchema, resetPasswordSchema, signupSchema } from "./schemas";

const firstError = (result: { success: boolean; error?: { issues: { message: string }[] } }) =>
  result.error?.issues[0]?.message;

describe("signupSchema", () => {
  const valid = { fullName: "Ada Lovelace", email: "ada@example.com", password: "analytical1" };

  it("accepts valid input and trims text", () => {
    const result = signupSchema.parse({ ...valid, fullName: "  Ada Lovelace ", email: " ada@example.com " });
    expect(result.fullName).toBe("Ada Lovelace");
    expect(result.email).toBe("ada@example.com");
  });

  it.each([
    ["short", "Use at least 8 characters"],
    ["12345678", "Include at least one letter"],
    ["abcdefgh", "Include at least one number"],
    ["a1".repeat(37), "Use 72 characters or fewer"],
  ])("rejects weak password %s", (password, message) => {
    expect(firstError(signupSchema.safeParse({ ...valid, password }))).toBe(message);
  });

  it("rejects invalid emails", () => {
    expect(firstError(signupSchema.safeParse({ ...valid, email: "not-an-email" }))).toBe(
      "Enter a valid email address",
    );
    expect(firstError(signupSchema.safeParse({ ...valid, email: "" }))).toBe("Enter your email address");
  });
});

describe("loginSchema", () => {
  it("does not apply strength rules to existing passwords", () => {
    expect(loginSchema.safeParse({ email: "a@b.co", password: "x" }).success).toBe(true);
  });
});

describe("resetPasswordSchema", () => {
  it("requires matching passwords and reports it on the confirm field", () => {
    const result = resetPasswordSchema.safeParse({ password: "newpass12", confirmPassword: "newpass13" });
    expect(result.success).toBe(false);
    expect(result.error?.issues[0]).toMatchObject({
      path: ["confirmPassword"],
      message: "Passwords do not match",
    });
  });
});
