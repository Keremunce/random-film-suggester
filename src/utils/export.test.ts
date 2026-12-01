import { describe, expect, it } from "vitest";
import { buildCsv, buildJson, csvCell } from "./export";
import { makeItem } from "@/test/fixtures";

describe("csvCell", () => {
  it("quotes and escapes embedded quotes", () => {
    expect(csvCell('Say "hi"')).toBe('"Say ""hi"""');
  });

  it("renders null and undefined as empty cells", () => {
    expect(csvCell(null)).toBe('""');
    expect(csvCell(undefined)).toBe('""');
  });

  it.each(["=HYPERLINK(\"x\")", "+1", "-2+3", "@SUM(A1)", "\tcmd", "\rcmd"])(
    "neutralises formula-like value %j",
    (value) => {
      expect(csvCell(value).startsWith(`"'`)).toBe(true);
    },
  );

  it("leaves ordinary values alone", () => {
    expect(csvCell("Inception")).toBe('"Inception"');
    expect(csvCell(4)).toBe('"4"');
  });
});

describe("buildCsv", () => {
  const movie = makeItem({ title: "=cmd|' /C calc'!A0", rating: 5 });
  const series = makeItem({ type: "tv", title: "Dark" });

  it("writes a header and one row per item", () => {
    const lines = buildCsv([movie, series]).split("\n");
    expect(lines[0]).toBe("title,type,status,rating,releaseDate,addedAt,watchedAt");
    expect(lines).toHaveLength(3);
    expect(lines[1].startsWith(`"'=cmd`)).toBe(true);
  });

  it("filters by media type", () => {
    expect(buildCsv([movie, series], "series").split("\n")).toHaveLength(2);
    expect(buildCsv([movie, series], "movies")).not.toContain("Dark");
  });
});

describe("buildJson", () => {
  it("round-trips items as JSON", () => {
    const items = [makeItem(), makeItem({ type: "tv" })];
    expect(JSON.parse(buildJson(items))).toEqual(items);
    expect(JSON.parse(buildJson(items, "movies"))).toEqual([items[0]]);
  });
});
