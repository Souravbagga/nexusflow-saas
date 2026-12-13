import { describe, expect, it } from "vitest";
import { isGuestOnlyPath, isProtectedPath, safeRedirectPath } from "./routes";

describe("safeRedirectPath", () => {
  it("keeps same-site paths, including query and hash", () => {
    expect(safeRedirectPath("/w/acme/projects")).toBe("/w/acme/projects");
    expect(safeRedirectPath("/w/acme?tab=open#top")).toBe("/w/acme?tab=open#top");
  });

  it("falls back when next is missing", () => {
    expect(safeRedirectPath(undefined)).toBe("/app");
    expect(safeRedirectPath(null)).toBe("/app");
    expect(safeRedirectPath("")).toBe("/app");
    expect(safeRedirectPath(null, "/reset-password")).toBe("/reset-password");
  });

  it.each([
    ["https://evil.example/steal"],
    ["//evil.example"],
    ["/\\evil.example"],
    ["\\\\evil.example"],
    ["javascript:alert(1)"],
    ["w/acme"],
    ["http://localhost:3000.evil.example/"],
  ])("rejects open-redirect attempt %s", (next) => {
    expect(safeRedirectPath(next)).toBe("/app");
  });

  it("accepts absolute URLs on this site, keeping only the path", () => {
    expect(safeRedirectPath("http://localhost:3000/reset-password")).toBe("/reset-password");
  });

  it("never sends a user back into an auth page", () => {
    expect(safeRedirectPath("/login")).toBe("/app");
    expect(safeRedirectPath("/signup?x=1")).toBe("/app");
    expect(safeRedirectPath("/auth/confirm?token_hash=x")).toBe("/app");
  });
});

describe("route groups", () => {
  it("protects app routes only", () => {
    expect(isProtectedPath("/app")).toBe(true);
    expect(isProtectedPath("/w/acme")).toBe(true);
    expect(isProtectedPath("/w")).toBe(true);
    expect(isProtectedPath("/onboarding")).toBe(true);
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/login")).toBe(false);
    // Prefix match is per segment: /web is not /w.
    expect(isProtectedPath("/web")).toBe(false);
    expect(isProtectedPath("/application")).toBe(false);
  });

  it("marks login and signup as guest-only", () => {
    expect(isGuestOnlyPath("/login")).toBe(true);
    expect(isGuestOnlyPath("/signup")).toBe(true);
    expect(isGuestOnlyPath("/forgot-password")).toBe(false);
    expect(isGuestOnlyPath("/reset-password")).toBe(false);
  });
});
