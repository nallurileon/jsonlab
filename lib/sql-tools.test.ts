import { describe, expect, it } from "vitest";
import { formatSql } from "./sql-tools";

describe("SQL tools", () => {
  it("formats MySQL joins and a subquery", () => {
    const result = formatSql(
      "select u.id,o.total from users u left join (select user_id,sum(amount) total from orders group by user_id) o on o.user_id=u.id;",
      "mysql",
    );
    expect(result.ok).toBe(true);
    if (result.ok) expect(result.value).toContain("LEFT JOIN");
  });

  it("formats ClickHouse ARRAY JOIN, PREWHERE, and SETTINGS", () => {
    const result = formatSql(
      "select user_id,event from events array join events.names as event prewhere event_date=today() settings max_threads=4;",
      "clickhouse",
    );
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toContain("ARRAY JOIN");
      expect(result.value).toContain("PREWHERE");
      expect(result.value).toContain("SETTINGS");
    }
  });

  it("returns an actionable error for invalid SQL", () => {
    const result = formatSql("SELECT ) FROM", "mysql");
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error.message).toContain("MySQL");
  });
});
