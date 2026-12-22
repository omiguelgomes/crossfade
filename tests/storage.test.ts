import { beforeEach, expect, it, vi } from "vitest";
import { getStats, recordDaily } from "@/lib/storage";

beforeEach(() => {
  const store = new Map<string, string>();
  vi.stubGlobal("window", {
    localStorage: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => store.set(key, value),
    },
  });
});

it("extends the streak on consecutive days", () => {
  recordDaily(10, true, 3, 3);
  const stats = recordDaily(11, true, 4, 3);
  expect(stats).toMatchObject({ played: 2, won: 2, currentStreak: 2, maxStreak: 2 });
  expect(stats.overPar).toEqual([1, 1, 0, 0]);
});

it("restarts the streak after a missed day but keeps the best one", () => {
  recordDaily(10, true, 3, 3);
  recordDaily(11, true, 3, 3);
  expect(recordDaily(13, true, 3, 3)).toMatchObject({ currentStreak: 1, maxStreak: 2 });
});

it("ends the streak when you give up", () => {
  recordDaily(10, true, 3, 3);
  expect(recordDaily(11, false, 0, 3)).toMatchObject({ played: 2, won: 1, currentStreak: 0 });
});

it("groups anything three or more over par together", () => {
  expect(recordDaily(10, true, 12, 3).overPar).toEqual([0, 0, 0, 1]);
});

it("does not leak one player's stats into the empty defaults", () => {
  recordDaily(10, true, 3, 3);
  window.localStorage.setItem("crossfade:stats:v1", "not json");
  expect(getStats()).toMatchObject({ played: 0, won: 0, overPar: [0, 0, 0, 0] });
});
