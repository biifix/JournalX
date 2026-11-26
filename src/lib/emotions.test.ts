import { describe, expect, it } from "vitest";
import { cleanEmotions } from "./emotions";

describe("cleanEmotions", () => {
  it("drops unknown values and duplicates, in list order", () => {
    expect(cleanEmotions(["fomo", "calm", "fomo", "nonsense", 5])).toEqual(["calm", "fomo"]);
    expect(cleanEmotions([])).toEqual([]);
  });
});
