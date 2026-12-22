import { getPuzzle, mulberry32, puzzleDayStart } from "./daily";
import { computeScore } from "./score";

// Seed data for the daily leaderboard. These are not real players: the names
// are invented and the runs are generated, so that a new player has a board to
// climb instead of an empty one. Real scores are stored in Redis and ranked
// together with these; seed scores are never written to the store.

export interface SeedScore {
  name: string;
  hops: number;
  hints: number;
  score: number;
  ts: number;
}

const NAMES = [
  "junebug", "miko", "vinylhead", "tamsin", "nox", "bside", "rafa_k", "lowtide",
  "ollie", "kesh", "marzipan", "dubplate", "ines", "hollowaay", "teo", "sundial",
  "pip", "wavvy", "lena.r", "offbeat", "caju", "moth", "zuri", "encore",
  "bram", "static", "noor", "looper", "fig", "jules", "tangerine", "kiko",
];

const HOUR_MS = 3_600_000;

// Weighted towards the first options, which are the most common results.
const EXTRA_SONGS = [0, 0, 0, 1, 1, 2];
const HINTS = [0, 0, 1, 1, 2, 3];

// The same day always gives the same runs, and each one only shows up once its
// time has passed, so the board fills gradually.
export function seedScores(number: number, now: number): SeedScore[] {
  const rand = mulberry32(number * 40503 + 7);
  const pick = <T>(options: T[]) => options[Math.floor(rand() * options.length)];
  const { par } = getPuzzle(number);
  const opens = puzzleDayStart(number) - 10 * HOUR_MS;

  const names = [...NAMES];
  const count = 8 + Math.floor(rand() * 7);
  return Array.from({ length: count }, () => {
    const [name] = names.splice(Math.floor(rand() * names.length), 1);
    const hops = par + pick(EXTRA_SONGS);
    const hints = pick(HINTS);
    const ts = Math.floor(opens + rand() ** 1.5 * 30 * HOUR_MS);
    return { name, hops, hints, score: computeScore(hops, hints, par), ts };
  }).filter((run) => run.ts <= now);
}
