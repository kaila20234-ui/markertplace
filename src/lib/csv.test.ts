import { describe, it, expect } from "vitest";
import { parseCsv } from "./csv";

describe("parseCsv", () => {
  it("parses simple comma-separated rows into objects keyed by header", () => {
    const result = parseCsv("title,price\nShoes,5000\nBag,12000");
    expect(result).toEqual([
      { title: "Shoes", price: "5000" },
      { title: "Bag", price: "12000" }
    ]);
  });

  it("handles quoted fields containing commas", () => {
    const result = parseCsv('title,description\n"Nice, comfy sofa","A sofa, very comfy"');
    expect(result).toEqual([{ title: "Nice, comfy sofa", description: "A sofa, very comfy" }]);
  });

  it("handles escaped double quotes inside quoted fields", () => {
    const result = parseCsv('title\n"6\'\' ""Premium"" Speaker"');
    expect(result[0].title).toBe('6\'\' "Premium" Speaker');
  });

  it("trims whitespace around unquoted values", () => {
    const result = parseCsv("title, price \n Shoes , 5000 ");
    expect(result).toEqual([{ title: "Shoes", price: "5000" }]);
  });

  it("returns an empty array for empty input", () => {
    expect(parseCsv("")).toEqual([]);
  });

  it("handles CRLF line endings", () => {
    const result = parseCsv("title,price\r\nShoes,5000\r\n");
    expect(result).toEqual([{ title: "Shoes", price: "5000" }]);
  });
});
