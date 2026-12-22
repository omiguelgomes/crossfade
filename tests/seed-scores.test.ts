import { expect, it } from "vitest";
import { getPuzzle, puzzleDayStart } from "@/lib/daily";
import { computeScore } from "@/lib/score";
import { seedScores } from "@/lib/seed-scores";

const DAYS = Array.from({ length: 200 }, (_, i) => i + 700);
const endOf = (day: number) => puzzleDayStart(day + 1);

it("only generates runs the game would accept", () => {
  for (const day of DAYS) {
    const { par } = getPuzzle(day);
    for (const run of seedScores(day, endOf(day))) {
      expect(run.hops).toBeGreaterThanOrEqual(par);
      expect(run.score).toBe(computeScore(run.hops, run.hints, par));
      expect(run.name.length).toBeLessThanOrEqual(20);
    }
  }
});

it("shows 8 to 14 different names by the end of the day", () => {
  for (const day of DAYS) {
    const names = seedScores(day, endOf(day)).map((run) => run.name);
    expect(names.length).toBeGreaterThanOrEqual(8);
    expect(names.length).toBeLessThanOrEqual(14);
    expect(new Set(names).size).toBe(names.length);
  }
});

it("never shows a run from the future, and keeps earlier runs unchanged", () => {
  const noon = puzzleDayStart(721) + 12 * 3_600_000;
  const atNoon = seedScores(721, noon);
  expect(atNoon.every((run) => run.ts <= noon)).toBe(true);
  expect(seedScores(721, endOf(721))).toEqual(expect.arrayContaining(atNoon));
  expect(seedScores(760, noon)).toEqual([]);
});

it("leaves the top of the board within reach", () => {
  const perfect = DAYS.map(
    (day) => seedScores(day, endOf(day)).filter((run) => run.score === 100).length,
  );
  expect(perfect.reduce((a, b) => a + b, 0) / DAYS.length).toBeLessThan(3);
});
