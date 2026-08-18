import { format } from "sql-formatter";
import type { TransformResult } from "./json-tools";

export type SqlDialect = "mysql" | "clickhouse";

export function formatSql(input: string, dialect: SqlDialect): TransformResult {
  if (!input.trim()) {
    return { ok: false, error: { message: "请先输入 SQL 内容" } };
  }

  try {
    const value = format(input, {
      language: dialect,
      tabWidth: 2,
      keywordCase: "upper",
      linesBetweenQueries: 2,
    });
    return {
      ok: true,
      value,
      meta: {
        bytes: new TextEncoder().encode(value).length,
        lines: value.split("\n").length,
      },
    };
  } catch (error) {
    const label = dialect === "mysql" ? "MySQL" : "ClickHouse";
    const detail = error instanceof Error ? error.message : "无法解析 SQL";
    return { ok: false, error: { message: `${label} 格式化失败：${detail}` } };
  }
}
