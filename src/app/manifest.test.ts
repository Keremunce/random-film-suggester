import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import manifest from "./manifest";

const publicDir = path.resolve(import.meta.dirname, "../../public");

/** Reads width/height from a PNG's IHDR chunk. */
const pngSize = (file: string) => {
  const buf = readFileSync(file);
  expect(buf.subarray(1, 4).toString()).toBe("PNG");
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
};

describe("web app manifest", () => {
  const m = manifest();

  it("describes an installable standalone app", () => {
    expect(m).toMatchObject({
      name: "Media Tracker",
      start_url: "/",
      scope: "/",
      display: "standalone",
      theme_color: "#0d0c0b",
      background_color: "#0d0c0b",
    });
  });

  it("ships 192 and 512 icons for both 'any' and 'maskable'", () => {
    const icons = m.icons ?? [];
    for (const purpose of ["any", "maskable"]) {
      const sizes = icons.filter((i) => i.purpose === purpose).map((i) => i.sizes);
      expect(sizes).toEqual(expect.arrayContaining(["192x192", "512x512"]));
    }
  });

  it("points at icon files that exist with the declared pixel size", () => {
    for (const icon of m.icons ?? []) {
      const [w, h] = (icon.sizes ?? "").split("x").map(Number);
      expect(pngSize(path.join(publicDir, icon.src))).toEqual({ width: w, height: h });
    }
  });

  it("has a 180px Apple touch icon", () => {
    expect(pngSize(path.join(publicDir, "favicon/apple-touch-icon.png"))).toEqual({ width: 180, height: 180 });
  });
});
