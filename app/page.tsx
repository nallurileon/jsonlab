"use client";

import {
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from "react";
import { ActionToolbar } from "../components/action-toolbar";
import { EditorPane } from "../components/editor-pane";
import { JsonResultViewer } from "../components/json-result-viewer";
import { StatusBar, type StatusTone } from "../components/status-bar";
import { ToolNavigation } from "../components/tool-navigation";
import {
  escapeJson,
  formatJson,
  minifyJson,
  unescapeJson,
  type TransformResult,
} from "../lib/json-tools";
import { formatSql, type SqlDialect } from "../lib/sql-tools";
import {
  downloadName,
  sqlExample,
  TOOL_CONFIG,
  type ToolId,
} from "../lib/tool-config";

type Status = { tone: StatusTone; message: string };
type OutputPresentation = "plain" | "json-structure";

const resultStatus = (tool: ToolId, result: Extract<TransformResult, { ok: true }>): Status => {
  const valid = tool === "json-format" ? "JSON 语法有效" : "处理完成";
  return {
    tone: "success",
    message: `${valid} · ${result.meta.lines} 行 · ${result.meta.bytes} 字节`,
  };
};

export default function Page() {
  const [tool, setTool] = useState<ToolId>("json-format");
  const [dialect, setDialect] = useState<SqlDialect>("mysql");
  const [input, setInput] = useState(TOOL_CONFIG["json-format"].example);
  const [output, setOutput] = useState("");
  const [outputPresentation, setOutputPresentation] =
    useState<OutputPresentation>("plain");
  const [status, setStatus] = useState<Status>({ tone: "neutral", message: "等待处理" });
  const [splitPercent, setSplitPercent] = useState(50);
  const [isResizing, setIsResizing] = useState(false);
  const editorGridRef = useRef<HTMLDivElement>(null);

  const setClampedSplit = (next: number) => {
    setSplitPercent(Math.min(80, Math.max(20, next)));
  };

  const resizeFromPointer = (event: PointerEvent<HTMLDivElement>) => {
    if (!event.currentTarget.hasPointerCapture(event.pointerId)) return;
    const bounds = editorGridRef.current?.getBoundingClientRect();
    if (!bounds?.width) return;
    setClampedSplit(((event.clientX - bounds.left) / bounds.width) * 100);
  };

  const resizeFromKeyboard = (event: KeyboardEvent<HTMLDivElement>) => {
    if (event.key === "ArrowLeft") setClampedSplit(splitPercent - 2);
    else if (event.key === "ArrowRight") setClampedSplit(splitPercent + 2);
    else if (event.key === "Home") setClampedSplit(20);
    else if (event.key === "End") setClampedSplit(80);
    else return;
    event.preventDefault();
  };

  const applyResult = (
    result: TransformResult,
    presentation: OutputPresentation = "plain",
  ) => {
    if (result.ok) {
      setOutput(result.value);
      setOutputPresentation(presentation);
      setStatus(resultStatus(tool, result));
      return;
    }

    const location = result.error.line
      ? ` · 第 ${result.error.line} 行${result.error.column ? `，第 ${result.error.column} 列` : ""}`
      : "";
    setStatus({ tone: "error", message: `${result.error.message}${location}` });
  };

  const run = () => {
    if (tool === "json-format") applyResult(formatJson(input), "json-structure");
    if (tool === "json-escape") applyResult(escapeJson(input));
    if (tool === "json-unescape") applyResult(unescapeJson(input));
    if (tool === "sql-format") applyResult(formatSql(input, dialect));
  };

  const changeTool = (nextTool: ToolId) => {
    setTool(nextTool);
    setInput(nextTool === "sql-format" ? sqlExample(dialect) : TOOL_CONFIG[nextTool].example);
    setOutput("");
    setOutputPresentation("plain");
    setStatus({ tone: "neutral", message: "等待处理" });
  };

  const changeDialect = (nextDialect: SqlDialect) => {
    setDialect(nextDialect);
    setInput(sqlExample(nextDialect));
    setOutput("");
    setOutputPresentation("plain");
    setStatus({ tone: "neutral", message: `已切换到 ${nextDialect === "mysql" ? "MySQL" : "ClickHouse"}` });
  };

  const showExample = () => {
    setInput(tool === "sql-format" ? sqlExample(dialect) : TOOL_CONFIG[tool].example);
    setOutput("");
    setOutputPresentation("plain");
    setStatus({ tone: "neutral", message: "已载入示例" });
  };

  const clear = () => {
    setInput("");
    setOutput("");
    setOutputPresentation("plain");
    setStatus({ tone: "neutral", message: "已清空" });
  };

  const copy = async () => {
    if (!output) return;
    try {
      await navigator.clipboard.writeText(output);
      setStatus({ tone: "success", message: "结果已复制到剪贴板" });
    } catch {
      setStatus({ tone: "error", message: "复制失败，请检查浏览器剪贴板权限" });
    }
  };

  const download = () => {
    if (!output) return;
    const blob = new Blob([output], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = downloadName(tool, dialect);
    anchor.click();
    URL.revokeObjectURL(url);
    setStatus({ tone: "success", message: `已下载 ${anchor.download}` });
  };

  const keyboardRun = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((event.ctrlKey || event.metaKey) && event.key === "Enter") {
      event.preventDefault();
      run();
    }
  };

  const config = TOOL_CONFIG[tool];

  return (
    <main className="site-shell">
      <section className="workbench" id="workbench" aria-label="JSONLab 工作台">
        <ToolNavigation active={tool} onChange={changeTool} />
        <ActionToolbar
          tool={tool}
          dialect={dialect}
          hasOutput={Boolean(output)}
          onRun={run}
          onMinify={() => applyResult(minifyJson(input))}
          onExample={showExample}
          onClear={clear}
          onCopy={copy}
          onDownload={download}
          onDialectChange={changeDialect}
        />
        <div
          className="editor-grid"
          data-resizing={isResizing}
          ref={editorGridRef}
          style={{ "--input-pane-width": `${splitPercent}%` } as CSSProperties}
        >
          <EditorPane
            label="输入内容"
            value={input}
            placeholder={config.placeholder}
            onChange={setInput}
            onKeyDown={keyboardRun}
          />
          <div
            className="editor-resizer"
            role="separator"
            aria-label="调整输入输出区域宽度"
            aria-orientation="vertical"
            aria-valuemin={20}
            aria-valuemax={80}
            aria-valuenow={Math.round(splitPercent)}
            tabIndex={0}
            title="拖动调整输入输出区域宽度"
            onKeyDown={resizeFromKeyboard}
            onPointerDown={(event) => {
              event.preventDefault();
              event.currentTarget.setPointerCapture(event.pointerId);
              setIsResizing(true);
            }}
            onPointerMove={resizeFromPointer}
            onPointerUp={(event) => {
              if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                event.currentTarget.releasePointerCapture(event.pointerId);
              }
              setIsResizing(false);
            }}
            onPointerCancel={() => setIsResizing(false)}
          >
            <span aria-hidden="true" />
          </div>
          {tool === "json-format" && outputPresentation === "json-structure" && output ? (
            <JsonResultViewer value={output} label="输出结果" />
          ) : (
            <EditorPane
              label="输出结果"
              value={output}
              placeholder="处理结果会显示在这里…"
              readOnly
            />
          )}
        </div>
        <StatusBar tone={status.tone} message={status.message} />
      </section>
    </main>
  );
}
