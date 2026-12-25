import { describe, expect, it } from "vitest";
import { serializeJsonLd } from "./structured-data";

describe("serializeJsonLd", () => {
  it("escapes less-than characters that could terminate a script element", () => {
    expect(serializeJsonLd({ description: "</script><script>alert(1)</script>" })).toBe(
      "{\"description\":\"\\u003c/script>\\u003cscript>alert(1)\\u003c/script>\"}"
    );
  });
});
