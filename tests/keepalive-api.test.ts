import { afterEach, beforeEach, expect, it, vi } from "vitest";
import vercel from "@/vercel.json";

const redis = vi.fn();

async function ping() {
  vi.resetModules();
  const { GET } = await import("@/app/api/keepalive/route");
  return GET();
}

beforeEach(() => {
  vi.stubEnv("KV_REST_API_URL", "http://redis.test");
  vi.stubEnv("KV_REST_API_TOKEN", "token");
  redis.mockReset().mockImplementation(async () => Response.json([{ result: "OK" }]));
  vi.stubGlobal("fetch", redis);
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("writes to Redis so the store counts as active", async () => {
  expect((await ping()).status).toBe(200);
  expect(JSON.parse(redis.mock.calls[0][1].body)[0].slice(0, 2)).toEqual(["SET", "cf:keepalive"]);
});

it("fails loudly when Redis is unreachable", async () => {
  redis.mockImplementation(async () => new Response("gone", { status: 404 }));
  expect((await ping()).status).toBe(502);
});

it("is scheduled in vercel.json", () => {
  const { path, requestMethod } = vercel.schedules["keep-redis-active"];
  expect({ path, requestMethod }).toEqual({ path: "/api/keepalive", requestMethod: "GET" });
});
