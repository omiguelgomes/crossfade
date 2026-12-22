import { NextRequest } from "next/server";
import { afterEach, beforeEach, expect, it, vi } from "vitest";

const PHOTO = "https://img.test/drake.jpg";
const request = new NextRequest("http://localhost/api/artist-image?id=drake&name=Drake");

let redis: () => Promise<Response>;
let deezer: () => Promise<Response>;

async function lookup() {
  vi.resetModules();
  const { GET } = await import("@/app/api/artist-image/route");
  return (await GET(request)).json();
}

beforeEach(() => {
  vi.stubEnv("KV_REST_API_URL", "http://redis.test");
  vi.stubEnv("KV_REST_API_TOKEN", "token");
  redis = async () => Response.json([{ result: null }]);
  deezer = async () => Response.json({ data: [{ picture_big: PHOTO }] });
  vi.stubGlobal("fetch", (url: string) => (url.startsWith("http://redis.test") ? redis() : deezer()));
});

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

it("uses the cached photo without calling Deezer", async () => {
  redis = async () => Response.json([{ result: "https://img.test/cached.jpg" }]);
  deezer = async () => Promise.reject(new Error("should not be called"));
  expect(await lookup()).toEqual({ url: "https://img.test/cached.jpg" });
});

it("still finds a photo when Redis is down", async () => {
  redis = async () => Promise.reject(new Error("redis down"));
  expect(await lookup()).toEqual({ url: PHOTO });
});

it("returns no photo when Deezer is down", async () => {
  deezer = async () => Promise.reject(new Error("deezer down"));
  expect(await lookup()).toEqual({ url: null });
});
