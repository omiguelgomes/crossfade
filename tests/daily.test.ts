import { describe, expect, it } from "vitest";
import {
  decodeChallenge,
  encodeChallenge,
  getPuzzle,
  msUntilTomorrow,
  puzzleNumber,
} from "@/lib/daily";
import { distance, hintStep } from "@/lib/graph";

const DAYS = Array.from({ length: 1000 }, (_, i) => i + 1);

describe("daily puzzle", () => {
  it("is 3 to 4 songs long, with par equal to the shortest path", () => {
    for (const day of DAYS) {
      const { start, end, par } = getPuzzle(day);
      expect(par).toBeGreaterThanOrEqual(3);
      expect(par).toBeLessThanOrEqual(4);
      expect(distance(start, end)).toBe(par);
    }
  });

  it("is the same for everyone on a given day", () => {
    expect(getPuzzle(500)).toEqual(getPuzzle(500));
    expect(getPuzzle(500)).not.toEqual(getPuzzle(501));
  });

  it("can be solved in par by following the hints", () => {
    for (const day of DAYS.slice(0, 100)) {
      const { start, end, par } = getPuzzle(day);
      let at = start;
      for (let i = 0; i < par; i++) at = hintStep(at, end)!.to;
      expect(at).toBe(end);
    }
  });
});

describe("puzzle numbering", () => {
  it("starts at 1 and rolls over at local midnight", () => {
    expect(puzzleNumber(new Date(2025, 0, 1, 0, 0))).toBe(1);
    expect(puzzleNumber(new Date(2025, 0, 1, 23, 59))).toBe(1);
    expect(puzzleNumber(new Date(2025, 0, 2, 0, 0))).toBe(2);
  });

  it("counts down to the next local midnight", () => {
    expect(msUntilTomorrow(new Date(2025, 5, 10, 23, 59, 0))).toBe(60_000);
  });
});

describe("custom challenges", () => {
  it("survive a round trip through the URL", () => {
    const puzzle = decodeChallenge(encodeChallenge("drake", "daft-punk"));
    expect(puzzle).toEqual({
      start: "drake",
      end: "daft-punk",
      par: distance("drake", "daft-punk"),
    });
  });

  it("reject links that are not playable", () => {
    expect(decodeChallenge("")).toBeNull();
    expect(decodeChallenge("?a=drake")).toBeNull();
    expect(decodeChallenge("?a=drake&b=drake")).toBeNull();
    expect(decodeChallenge("?a=drake&b=nobody")).toBeNull();
  });
});
