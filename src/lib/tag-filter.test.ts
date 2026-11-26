import { describe, expect, it } from "vitest";
import { matchesTagFilter, parseTagParam, tagQuery, toggleTag } from "./tag-filter";

const A = "11111111-1111-1111-1111-111111111111";
const B = "22222222-2222-2222-2222-222222222222";

describe("tag filter", () => {
  it("parses ids from the URL, dropping junk and duplicates", () => {
    expect(parseTagParam([A, "nope", A, B])).toEqual([A, B]);
    expect(parseTagParam(A)).toEqual([A]);
    expect(parseTagParam(undefined)).toEqual([]);
  });
  it("round-trips through the query string and toggles", () => {
    expect(tagQuery([])).toBe("");
    expect(tagQuery([A, B])).toBe(`?tag=${A}&tag=${B}`);
    expect(toggleTag([A], B)).toEqual([A, B]);
    expect(toggleTag([A, B], A)).toEqual([B]);
  });
  it("matches any within a kind and all across kinds", () => {
    const has = new Set([A]);
    expect(matchesTagFilter(has, { setup: [], mistake: [] })).toBe(true);
    expect(matchesTagFilter(has, { setup: [A, B], mistake: [] })).toBe(true);
    expect(matchesTagFilter(has, { setup: [B], mistake: [] })).toBe(false);
    expect(matchesTagFilter(has, { setup: [A], mistake: [B] })).toBe(false);
    expect(matchesTagFilter(new Set([A, B]), { setup: [A], mistake: [B] })).toBe(true);
  });
});
