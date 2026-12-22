import { describe, expect, it } from "vitest";
import {
  ARTISTS,
  COMPONENTS,
  areConnected,
  distance,
  hintStep,
  movesFrom,
  shortestPath,
  songBetween,
  toId,
} from "@/lib/graph";
import { EDGES } from "@/lib/graph-data";

describe("graph data", () => {
  it("forms a single connected web, so any pair can be a challenge", () => {
    expect(COMPONENTS).toHaveLength(1);
  });

  it("never links an artist to themselves or leaves a field blank", () => {
    for (const [a, b, song] of EDGES) {
      expect(toId(a)).not.toBe(toId(b));
      expect(song.trim()).not.toBe("");
    }
  });

  it("gives every artist name its own id", () => {
    const names = new Set(EDGES.flatMap(([a, b]) => [a, b]));
    expect(ARTISTS).toHaveLength(names.size);
  });
});

describe("toId", () => {
  it("strips accents and punctuation", () => {
    expect(toId("Beyoncé")).toBe("beyonce");
    expect(toId("Jay-Z")).toBe("jay-z");
    expect(toId("  A$AP Rocky ")).toBe("a-ap-rocky");
  });
});

describe("paths", () => {
  it("links collaborators in both directions with the same song", () => {
    expect(songBetween("drake", "rihanna")).toBe("Work");
    expect(songBetween("rihanna", "drake")).toBe("Work");
  });

  it("only steps between artists who share a song", () => {
    const start = ARTISTS[0].id;
    for (const { id } of ARTISTS) {
      const path = shortestPath(start, id)!;
      expect(path[0]).toBe(start);
      expect(path.at(-1)).toBe(id);
      for (let i = 1; i < path.length; i++) {
        expect(areConnected(path[i - 1], path[i])).toBe(true);
      }
    }
  });

  it("handles the same artist and unknown artists", () => {
    expect(shortestPath("drake", "drake")).toEqual(["drake"]);
    expect(shortestPath("drake", "nobody")).toBeNull();
    expect(distance("drake", "nobody")).toBe(Infinity);
    expect(movesFrom("nobody")).toEqual([]);
  });

  it("has no hint once you are at the target", () => {
    expect(hintStep("drake", "drake")).toBeNull();
  });
});
