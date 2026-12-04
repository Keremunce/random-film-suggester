import { describe, expect, it } from "vitest";
import { parentFor } from "./parentFor";

describe("parentFor", () => {
  it("gives nested pages a Back destination", () => {
    expect(parentFor("/detail/movie/27205")).toBe("/");
    expect(parentFor("/movies/top-rated")).toBe("/");
    expect(parentFor("/suggestme")).toBe("/list");
  });

  it("leaves top-level tabs without Back", () => {
    for (const path of ["/", "/explore", "/list", "/settings"]) expect(parentFor(path)).toBeNull();
  });
});
