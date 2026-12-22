import { expect, it } from "vitest";
import { computeScore } from "@/lib/score";

it("scores a flawless run at 100", () => {
  expect(computeScore(3, 0, 3)).toBe(100);
});

it("charges 10 per extra song and 15 per hint", () => {
  expect(computeScore(4, 0, 3)).toBe(90);
  expect(computeScore(3, 1, 3)).toBe(85);
  expect(computeScore(5, 2, 3)).toBe(50);
});

it("never leaves the 0 to 100 range", () => {
  expect(computeScore(1, 0, 3)).toBe(100);
  expect(computeScore(50, 10, 3)).toBe(0);
});
