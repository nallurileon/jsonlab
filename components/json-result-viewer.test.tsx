import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { JsonResultViewer } from "./json-result-viewer";

const value = '{\n  "user": {\n    "roles": [\n      "admin",\n      "editor"\n    ]\n  },\n  "text": "{ ordinary }"\n}';

describe("JsonResultViewer", () => {
  it("highlights both brackets and every visible line in the selected range", async () => {
    const user = userEvent.setup();
    render(<JsonResultViewer value={value} label="输出结果" />);

    await user.click(screen.getByRole("button", { name: "选择第 2 行对象开始括号" }));
    expect(screen.getByRole("button", { name: "选择第 2 行对象开始括号" }))
      .toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: "选择第 7 行对象结束括号" }))
      .toHaveAttribute("aria-pressed", "true");

    for (const line of [2, 3, 4, 5, 6, 7]) {
      expect(screen.getByTestId(`json-line-${line}`)).toHaveAttribute(
        "data-highlighted",
        "true",
      );
    }
    expect(screen.getByTestId("json-line-8")).toHaveAttribute("data-highlighted", "false");
  });

  it("folds one structure and restores it independently", async () => {
    const user = userEvent.setup();
    render(<JsonResultViewer value={value} label="输出结果" />);

    await user.click(screen.getByRole("button", { name: "折叠第 3 行数组" }));
    expect(screen.queryByText('"admin"', { exact: false })).not.toBeInTheDocument();
    expect(screen.getByText("Array").parentElement).toHaveTextContent("Array[2]");
    expect(screen.getByRole("button", { name: "展开第 3 行数组" }))
      .toHaveAttribute("aria-expanded", "false");

    await user.click(screen.getByRole("button", { name: "展开第 3 行数组" }));
    expect(screen.getByText('"admin"', { exact: false })).toBeVisible();
  });

  it("does not create buttons for brackets inside strings or empty structures", () => {
    render(<JsonResultViewer value={'{\n  "text": "{[]}",\n  "empty": {}\n}'} label="输出结果" />);
    expect(screen.getAllByRole("button", { name: /选择第/ })).toHaveLength(4);
    expect(screen.queryByRole("button", { name: /折叠第 3 行对象/ })).not.toBeInTheDocument();
  });

  it("clears selection and folds when value changes", async () => {
    const user = userEvent.setup();
    const view = render(<JsonResultViewer value={value} label="输出结果" />);
    await user.click(screen.getByRole("button", { name: "选择第 2 行对象开始括号" }));
    await user.click(screen.getByRole("button", { name: "折叠第 3 行数组" }));

    view.rerender(<JsonResultViewer value={'{\n  "next": true\n}'} label="输出结果" />);
    expect(screen.getByRole("button", { name: "选择第 1 行对象开始括号" }))
      .toHaveAttribute("aria-pressed", "false");
    expect(screen.getByTestId("json-line-2")).toHaveTextContent('"next": true');
  });

  it("shows source line numbers and preserves them when folded", async () => {
    const user = userEvent.setup();
    render(<JsonResultViewer value={value} label="输出结果" />);

    expect(screen.getByTestId("json-line-3")).toHaveTextContent(/^3/);
    await user.click(screen.getByRole("button", { name: "折叠第 3 行数组" }));
    expect(screen.getByTestId("json-line-3")).toHaveTextContent(/^3/);
    expect(screen.getByTestId("json-line-7")).toHaveTextContent(/^7/);
    expect(screen.queryByTestId("json-line-4")).not.toBeInTheDocument();
  });
});
