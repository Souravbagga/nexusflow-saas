import { describe, expect, it } from "vitest";
import { initials } from "./initials";

describe("initials", () => {
  it.each([
    ["Ada Lovelace", "AL"],
    ["ada", "A"],
    ["Jean-Luc Picard", "JP"],
    ["  grace   brewster  hopper ", "GH"],
    ["ada.lovelace@example.com", "A"],
    ["Ünal Çelik", "ÜÇ"],
    ["!!!", "?"],
  ])("%s → %s", (input, expected) => {
    expect(initials(input)).toBe(expected);
  });
});
