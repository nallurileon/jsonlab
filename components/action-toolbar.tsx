import {
  Clipboard,
  Download,
  Eraser,
  FileCode2,
  Minimize2,
  Play,
} from "lucide-react";
import type { SqlDialect } from "../lib/sql-tools";
import type { ToolId } from "../lib/tool-config";

type ActionToolbarProps = {
  tool: ToolId;
  dialect: SqlDialect;
  hasOutput: boolean;
  onRun: () => void;
  onMinify: () => void;
  onExample: () => void;
  onClear: () => void;
  onCopy: () => void;
  onDownload: () => void;
  onDialectChange: (dialect: SqlDialect) => void;
};

export function ActionToolbar({
  tool,
  dialect,
  hasOutput,
  onRun,
  onMinify,
  onExample,
  onClear,
  onCopy,
  onDownload,
  onDialectChange,
}: ActionToolbarProps) {
  const runLabel = tool === "sql-format" ? "格式化 SQL" : tool === "json-escape"
    ? "转义"
    : tool === "json-unescape"
      ? "去除转义"
      : "格式化";

  return (
    <div className="toolbar" aria-label="操作栏">
      <div className="toolbar-primary">
        <button className="button button-primary" type="button" onClick={onRun}>
          <Play aria-hidden="true" size={12} fill="currentColor" />
          {runLabel}
        </button>
        {tool === "json-format" ? (
          <button className="button" type="button" onClick={onMinify}>
            <Minimize2 aria-hidden="true" size={12} />
            压缩
          </button>
        ) : null}
        {tool === "sql-format" ? (
          <div className="dialect-switch" aria-label="SQL 方言">
            {(["mysql", "clickhouse"] as const).map((item) => (
              <button
                type="button"
                key={item}
                aria-pressed={dialect === item}
                onClick={() => onDialectChange(item)}
              >
                {item === "mysql" ? "MySQL" : "ClickHouse"}
              </button>
            ))}
          </div>
        ) : null}
      </div>

      <div className="toolbar-secondary">
        <button className="button" type="button" onClick={onExample}>
          <FileCode2 aria-hidden="true" size={12} />
          示例
        </button>
        <button className="button" type="button" onClick={onClear}>
          <Eraser aria-hidden="true" size={12} />
          清空
        </button>
        <button className="button" type="button" onClick={onCopy} disabled={!hasOutput}>
          <Clipboard aria-hidden="true" size={12} />
          复制结果
        </button>
        <button className="button" type="button" onClick={onDownload} disabled={!hasOutput}>
          <Download aria-hidden="true" size={12} />
          下载
        </button>
      </div>
    </div>
  );
}
