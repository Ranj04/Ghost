import { describe, expect, it } from "vitest";

import { safeNextPath } from "@/lib/safeNextPath";

describe("safeNextPath", () => {
  it.each(["/history", "/results?x=1"])("allows same-origin path %s", (path) => {
    expect(safeNextPath(path)).toBe(path);
  });

  it.each([
    undefined,
    "",
    "//evil.com",
    "/\\evil.com",
    "/\\/evil.com",
    "https://evil.com",
    "\\evil.com",
  ])("falls back for unsafe path %s", (path) => {
    expect(safeNextPath(path)).toBe("/capture");
  });

  it("keeps an encoded backslash as a same-origin path", () => {
    const path = safeNextPath("/%5Cevil.com");

    expect(path).toBe("/%5Cevil.com");
    expect(new URL(path, "http://localhost").origin).toBe("http://localhost");
  });
});
