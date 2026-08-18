import { describe, expect, it } from "vitest";
import { escapeJson, formatJson, minifyJson, unescapeJson } from "./json-tools";

describe("JSON tools", () => {
  it("formats nested JSON with two spaces", () => {
    expect(formatJson('{"name":"JSONLab","items":[1,null]}')).toMatchObject({
      ok: true,
      value: '{\n  "name": "JSONLab",\n  "items": [\n    1,\n    null\n  ]\n}',
    });
  });

  it("minifies valid unicode JSON", () => {
    expect(minifyJson('{ "message": "你好" }')).toMatchObject({
      ok: true,
      value: '{"message":"你好"}',
    });
  });

  it("reports line and column for malformed JSON", () => {
    const result = formatJson('{\n  "a": 1,\n}');
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.line).toBe(3);
      expect(result.error.column).toBeGreaterThan(0);
    }
  });

  it("escapes quotes, slashes, tabs, newlines, and controls", () => {
    expect(escapeJson('a"b\\c\t\n\u0001')).toMatchObject({
      ok: true,
      value: 'a\\"b\\\\c\\t\\n\\u0001',
    });
  });

  it("unescapes quoted and unquoted JSON string content", () => {
    expect(unescapeJson('"line\\n中文"')).toMatchObject({ ok: true, value: "line\n中文" });
    expect(unescapeJson("line\\n中文")).toMatchObject({ ok: true, value: "line\n中文" });
  });

  it("rejects invalid escape sequences without inventing output", () => {
    expect(unescapeJson("bad\\x")).toMatchObject({ ok: false });
  });
});
