import { describe, it, expect } from "vitest";
import { parseCsv, decodeUtf8, readCsv } from "@/lib/csv/parse";
import { validateFile, DATA_LIMITS } from "@/lib/csv/limits";
describe("strict CSV ingestion", () => {
  it("preserves strings, spaces, leading zeros, quoted commas and newlines", () => {
    const t = parseCsv(
      'code,note\r\n001,"a,b"\r\n002,"line1\nline2"\r\n003,  text  \r\n',
    );
    expect(t.rows).toEqual([
      ["001", "a,b"],
      ["002", "line1\nline2"],
      ["003", "  text  "],
    ]);
    expect(t.skippedBlankRecords).toBe(0);
  });
  it("accepts UTF-8 BOM", () =>
    expect(
      parseCsv(decodeUtf8(new TextEncoder().encode("\uFEFFx,y\n1,2").buffer)).headers,
    ).toEqual(["x", "y"]));
  it("distinguishes blank records, quoted empties, and delimiter-only records", () => {
    const t = parseCsv('x,y\n\n,\n" ",""\n\n');
    expect(t.rows).toEqual([
      ["", ""],
      [" ", ""],
    ]);
    expect(t.skippedBlankRecords).toBe(2);
  });
  it.each(["", "   \n", "a,b\n"])("rejects empty/header-only input %j", (s) =>
    expect(() => parseCsv(s)).toThrow(),
  );
  it.each(['x,y\n1,"broken', 'x,y\n1,"closed"junk'])(
    "rejects malformed quoting %j",
    (s) => expect(() => parseCsv(s)).toThrow("Malformed"),
  );
  it.each(["x,y\n1", "x,y\n1,2,3"])("rejects inconsistent record width %j", (s) =>
    expect(() => parseCsv(s)).toThrow("fields"),
  );
  it.each(["x,\n1,2", "x,X\n1,2", " x ,X\n1,2"])(
    "rejects blank/ambiguous headers %j",
    (s) => expect(() => parseCsv(s)).toThrow(),
  );
  it("preserves unusual safe header keys", () =>
    expect(parseCsv("__proto__,constructor,toString\na,b,c").headers).toEqual([
      "__proto__",
      "constructor",
      "toString",
    ]));
  it("accepts a single column", () => expect(parseCsv("x\n1\n2").rows).toHaveLength(2));
  it("rejects likely semicolon/tab headers", () => {
    expect(() => parseCsv("x;y\n1;2")).toThrow("comma-separated");
    expect(() => parseCsv("x\ty\n1\t2")).toThrow("comma-separated");
  });
  it("rejects NUL and invalid UTF-8", () => {
    expect(() => parseCsv("x\na\0b")).toThrow("NUL");
    expect(() => decodeUtf8(new Uint8Array([0xc3, 0x28]).buffer)).toThrow("UTF-8");
  });
  it("validates names, empty files, and the exact byte boundary", () => {
    expect(() => validateFile({ name: "x.xlsx", size: 10 })).toThrow(".csv");
    expect(() => validateFile({ name: "x.csv", size: 0 })).toThrow("empty");
    expect(() => validateFile({ name: "x.CSV", size: DATA_LIMITS.bytes })).not.toThrow();
    expect(() => validateFile({ name: "x.csv", size: DATA_LIMITS.bytes + 1 })).toThrow(
      "5 MiB",
    );
  });
  it("rejects text over the byte limit before parsing", () =>
    expect(() => parseCsv("x\n" + "a".repeat(DATA_LIMITS.bytes))).toThrow("5 MiB"));
  it("accepts and rejects header/cell boundaries", () => {
    expect(parseCsv("h".repeat(256) + "\n" + "v".repeat(10000)).rows).toHaveLength(1);
    expect(() => parseCsv("h".repeat(257) + "\nx")).toThrow("256");
    expect(() => parseCsv("x\n" + "v".repeat(10001))).toThrow("10,000");
  });
  it("accepts 100 columns and rejects 101", () => {
    const make = (n: number) =>
      Array.from({ length: n }, (_, i) => "c" + i).join(",") +
      "\n" +
      Array(n).fill("1").join(",");
    expect(parseCsv(make(100)).headers).toHaveLength(100);
    expect(() => parseCsv(make(101))).toThrow("100 columns");
  });
  it("accepts 20000 rows and aborts at 20001", () => {
    const text = "x\n" + "1\n".repeat(20000);
    expect(parseCsv(text).rows).toHaveLength(20000);
    expect(() => parseCsv(text + "2\n")).toThrow("20,000");
  });
  it("reads actual File bytes without changing source", async () => {
    const f = new File(["x\n001"], "test.csv", { type: "application/octet-stream" });
    expect((await readCsv(f, () => {})).rows).toEqual([["001"]]);
    expect(await f.text()).toBe("x\n001");
  });
});
