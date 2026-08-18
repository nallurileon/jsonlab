import { fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Page from "../app/page";

describe("JSONLab workbench", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("starts empty without example or download actions", () => {
    render(<Page />);
    expect(screen.getByLabelText("输入内容")).toHaveValue("");
    expect(screen.queryByRole("button", { name: "示例" })).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "下载" })).not.toBeInTheDocument();

    const primaryActions = screen.getByRole("button", { name: "清空" }).parentElement;
    expect(primaryActions).toHaveClass("toolbar-primary");
    expect(screen.getByRole("button", { name: "复制结果" }).parentElement)
      .toBe(primaryActions);
    expect(screen.getByTestId("input-line-numbers")).toHaveTextContent("1");
    expect(screen.getByTestId("output-line-numbers")).toHaveTextContent("1");
  });

  it("formats JSON and reports success", async () => {
    const user = userEvent.setup();
    render(<Page />);
    fireEvent.change(screen.getByLabelText("输入内容"), { target: { value: '{"a":1}' } });
    await user.click(screen.getByRole("button", { name: "格式化" }));
    expect(screen.getByLabelText("输出结果")).toHaveTextContent('"a": 1');
    expect(screen.getByRole("status")).toHaveTextContent("JSON 语法有效");
  });

  it("switches to ClickHouse without persisting content", async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.click(screen.getByRole("tab", { name: "SQL 格式化" }));
    await user.click(screen.getByRole("button", { name: "ClickHouse" }));
    expect(screen.getByRole("button", { name: "ClickHouse" })).toHaveAttribute(
      "aria-pressed",
      "true",
    );
    expect(window.localStorage.length).toBe(0);
  });

  it("runs the current action with the keyboard shortcut", async () => {
    render(<Page />);
    const input = screen.getByLabelText("输入内容");
    fireEvent.change(input, { target: { value: '{"ok":true}' } });
    fireEvent.keyDown(input, { key: "Enter", ctrlKey: true });
    expect(screen.getByLabelText("输出结果")).toHaveTextContent('"ok": true');
  });

  it("copies the generated output", async () => {
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      configurable: true,
      value: { writeText },
    });
    render(<Page />);
    fireEvent.change(screen.getByLabelText("输入内容"), {
      target: { value: '{"user":{"id":1}}' },
    });
    await user.click(screen.getByRole("button", { name: "格式化" }));
    await user.click(screen.getByRole("button", { name: "折叠第 2 行对象" }));
    await user.click(screen.getByRole("button", { name: "复制结果" }));
    expect(writeText).toHaveBeenCalledWith('{\n  "user": {\n    "id": 1\n  }\n}');
    expect(writeText.mock.calls[0][0]).not.toContain("…");
  });

  it("exposes the workbench and labelled editing regions", () => {
    render(<Page />);
    expect(screen.getByRole("region", { name: "JSONLab 工作台" })).toBeVisible();
    expect(screen.getByRole("tablist", { name: "工具选择" })).toBeVisible();
    expect(screen.getByLabelText("输入内容")).toBeVisible();
    expect(screen.getByLabelText("输出结果")).toHaveAttribute("readonly");
  });

  it("shows a structured viewer only for pretty JSON output", async () => {
    const user = userEvent.setup();
    render(<Page />);
    fireEvent.change(screen.getByLabelText("输入内容"), {
      target: { value: '{"user":{"roles":["admin"]}}' },
    });
    await user.click(screen.getByRole("button", { name: "格式化" }));
    expect(screen.getByLabelText("输出结果")).toHaveTextContent('"roles"');
    expect(screen.getByRole("button", { name: "折叠第 2 行对象" })).toBeVisible();

    await user.click(screen.getByRole("button", { name: "压缩" }));
    expect(screen.getByLabelText("输出结果")).toHaveValue('{"user":{"roles":["admin"]}}');
  });

  it("keeps SQL output in the ordinary read-only editor", async () => {
    const user = userEvent.setup();
    render(<Page />);
    await user.click(screen.getByRole("tab", { name: "SQL 格式化" }));
    await user.click(screen.getByRole("button", { name: "格式化 SQL" }));
    expect(screen.getByLabelText("输出结果")).toHaveAttribute("readonly");
  });

  it("resizes the input and output panes with the keyboard", () => {
    render(<Page />);
    const separator = screen.getByRole("separator", {
      name: "调整输入输出区域宽度",
    });

    expect(separator).toHaveAttribute("aria-valuenow", "50");
    fireEvent.keyDown(separator, { key: "ArrowRight" });
    expect(separator).toHaveAttribute("aria-valuenow", "52");
    fireEvent.keyDown(separator, { key: "Home" });
    expect(separator).toHaveAttribute("aria-valuenow", "20");
  });
});
