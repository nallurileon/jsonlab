import { describe, expect, it } from "vitest";
import { TOOL_CONFIG, downloadName } from "./tool-config";

describe("tool configuration", () => {
  it("defines all four tools with non-empty examples", () => {
    expect(Object.keys(TOOL_CONFIG)).toEqual([
      "json-format",
      "json-escape",
      "json-unescape",
      "sql-format",
    ]);
    Object.values(TOOL_CONFIG).forEach((tool) => {
      expect(tool.example.length).toBeGreaterThan(10);
    });
  });

  it("uses safe file extensions", () => {
    expect(downloadName("json-format", "mysql")).toBe("jsonlab-result.json");
    expect(downloadName("json-escape", "mysql")).toBe("jsonlab-result.txt");
    expect(downloadName("sql-format", "clickhouse")).toBe("jsonlab-clickhouse.sql");
  });
});
