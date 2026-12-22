import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getPuzzle } from "@/lib/daily";

const DAY = 42;
const { par } = getPuzzle(DAY);
const run = { number: DAY, cid: "device-1", name: "Ana", hops: par, hints: 0 };

const redis = vi.fn();

// The route reads its credentials at import time, so load it fresh per test.
async function loadRoute() {
  vi.resetModules();
  return import("@/app/api/leaderboard/route");
}

function post(body: unknown) {
  return new NextRequest("http://localhost/api/leaderboard", {
    method: "POST",
    body: typeof body === "string" ? body : JSON.stringify(body),
  });
}

const get = () => new NextRequest(`http://localhost/api/leaderboard?n=${DAY}`);

function savedEntry() {
  const commands = JSON.parse(redis.mock.calls[0][1].body) as string[][];
  return JSON.parse(commands.find(([name]) => name === "HSET")![3]);
}

beforeEach(() => {
  vi.stubEnv("KV_REST_API_URL", "http://redis.test");
  vi.stubEnv("KV_REST_API_TOKEN", "token");
  redis.mockReset().mockImplementation(async () => Response.json([]));
  vi.stubGlobal("fetch", redis);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe("POST", () => {
  it("stores a valid run with a score worked out on the server", async () => {
    const { POST } = await loadRoute();
    const res = await POST(post({ ...run, hops: par + 1, hints: 1, score: 100 }));
    expect(await res.json()).toEqual({ ok: true });
    expect(savedEntry()).toMatchObject({ name: "Ana", score: 75 });
  });

  it("ignores a par sent by the client", async () => {
    const { POST } = await loadRoute();
    await POST(post({ ...run, hops: par + 5, par: par + 5 }));
    expect(savedEntry().score).toBe(50);
  });

  it.each([
    ["fewer songs than the shortest path", { ...run, hops: par - 1 }],
    ["a fractional song count", { ...run, hops: par + 0.5 }],
    ["negative hints", { ...run, hints: -1 }],
    ["a missing device id", { ...run, cid: "" }],
    ["an invalid puzzle number", { ...run, number: 0 }],
    ["malformed JSON", "{"],
  ])("rejects %s", async (_, body) => {
    const { POST } = await loadRoute();
    expect((await POST(post(body))).status).toBe(400);
    expect(redis).not.toHaveBeenCalled();
  });

  it("strips markup from names", async () => {
    const { POST } = await loadRoute();
    await POST(post({ ...run, name: "<b>Zé</b>" }));
    expect(savedEntry().name).toBe("bZéb");
  });
});

describe("GET", () => {
  it("sorts by score, then by who got there first", async () => {
    const entry = (name: string, score: number, ts: number) =>
      JSON.stringify({ name, hops: par, hints: 0, score, ts });
    redis.mockImplementation(async () =>
      Response.json([
        { result: ["a", "b", "c"] },
        { result: ["a", entry("Late", 100, 2), "b", entry("Early", 100, 1), "c", entry("Low", 60, 0)] },
      ]),
    );
    const { GET } = await loadRoute();
    const { entries } = await (await GET(get())).json();
    expect(entries.map((e: { name: string }) => e.name)).toEqual(["Early", "Late", "Low"]);
  });

  it("reports the board as off when Redis is not configured", async () => {
    vi.stubEnv("KV_REST_API_URL", "");
    vi.stubEnv("UPSTASH_REDIS_REST_URL", "");
    const { GET } = await loadRoute();
    expect(await (await GET(get())).json()).toEqual({ enabled: false, entries: [] });
    expect(redis).not.toHaveBeenCalled();
  });
});
