import { describe, expect, it } from "vitest";
import { escapeHtml } from "./email";

describe("escapeHtml", () => {
  it("escapes HTML-significant characters in user-provided values", () => {
    expect(escapeHtml(`<script title="x">&'`)).toBe("&lt;script title=&quot;x&quot;&gt;&amp;&#39;");
  });
});
