import { Braces, CodeXml, TextQuote, UnfoldHorizontal } from "lucide-react";
import { TOOL_CONFIG, type ToolId } from "../lib/tool-config";

type ToolNavigationProps = {
  active: ToolId;
  onChange: (tool: ToolId) => void;
};

const tools: Array<{ id: ToolId; icon: typeof Braces }> = [
  { id: "json-format", icon: Braces },
  { id: "json-escape", icon: TextQuote },
  { id: "json-unescape", icon: UnfoldHorizontal },
  { id: "sql-format", icon: CodeXml },
];

export function ToolNavigation({ active, onChange }: ToolNavigationProps) {
  return (
    <div className="tool-tabs" role="tablist" aria-label="工具选择">
      {tools.map(({ id, icon: Icon }) => (
        <button
          className="tool-tab"
          data-active={active === id}
          key={id}
          type="button"
          role="tab"
          aria-selected={active === id}
          onClick={() => onChange(id)}
        >
          <Icon aria-hidden="true" size={13} strokeWidth={2} />
          {TOOL_CONFIG[id].label}
        </button>
      ))}
    </div>
  );
}
