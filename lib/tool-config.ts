import type { SqlDialect } from "./sql-tools";

export type ToolId =
  | "json-format"
  | "json-escape"
  | "json-unescape"
  | "sql-format";

export type ToolConfig = {
  label: string;
  title: string;
  description: string;
  placeholder: string;
  example: string;
};

export const MYSQL_EXAMPLE = `SELECT u.id, u.name, o.total
FROM users AS u
LEFT JOIN (
  SELECT user_id, SUM(amount) AS total
  FROM orders
  GROUP BY user_id
) AS o ON o.user_id = u.id
WHERE u.status = 'active'
ORDER BY o.total DESC;`;

export const CLICKHOUSE_EXAMPLE = `SELECT user_id, event_name, count() AS events
FROM analytics.events
ARRAY JOIN event_names AS event_name
PREWHERE event_date >= today() - 7
GROUP BY user_id, event_name
ORDER BY events DESC
SETTINGS max_threads = 4;`;

export const TOOL_CONFIG: Record<ToolId, ToolConfig> = {
  "json-format": {
    label: "JSON 格式化",
    title: "JSON 格式化与校验",
    description: "美化或压缩 JSON，并快速定位语法问题。",
    placeholder: "在这里粘贴 JSON…",
    example: `{"project":"JSONLab","private":true,"tools":["JSON","MySQL","ClickHouse"],"settings":{"indent":2,"unicode":"你好"}}`,
  },
  "json-escape": {
    label: "JSON 转义",
    title: "JSON 字符串转义",
    description: "将普通文本转换为可放入 JSON 字符串中的内容。",
    placeholder: "在这里粘贴需要转义的文本…",
    example: `他说："JSONLab 很好用。"\n路径：C:\\data\\events.json`,
  },
  "json-unescape": {
    label: "去除转义",
    title: "还原 JSON 转义",
    description: "支持带或不带最外层双引号的 JSON 字符串。",
    placeholder: "在这里粘贴带转义的字符串…",
    example: `"他说：\\"你好，JSONLab！\\"\\n下一行内容"`,
  },
  "sql-format": {
    label: "SQL 格式化",
    title: "SQL 格式化",
    description: "支持 MySQL 与 ClickHouse 方言的缩进和关键字整理。",
    placeholder: "在这里粘贴 SQL…",
    example: MYSQL_EXAMPLE,
  },
};

export function sqlExample(dialect: SqlDialect): string {
  return dialect === "mysql" ? MYSQL_EXAMPLE : CLICKHOUSE_EXAMPLE;
}

export function downloadName(tool: ToolId, dialect: SqlDialect): string {
  if (tool === "sql-format") return `jsonlab-${dialect}.sql`;
  if (tool === "json-format") return "jsonlab-result.json";
  return "jsonlab-result.txt";
}
