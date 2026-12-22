import { NextResponse } from "next/server";
import { redis, redisEnabled } from "@/lib/redis";

// Upstash archives free databases that go unused, which would take the
// leaderboard down after a quiet spell. A Vercel schedule calls this daily (see
// vercel.json) so the store always has recent activity.

export const dynamic = "force-dynamic";

export async function GET() {
  if (!redisEnabled) return NextResponse.json({ ok: false, enabled: false });
  try {
    await redis([["SET", "cf:keepalive", Date.now()]]);
    return NextResponse.json({ ok: true });
  } catch {
    // A 5xx makes a failed run visible instead of silently passing.
    return NextResponse.json({ ok: false }, { status: 502 });
  }
}
