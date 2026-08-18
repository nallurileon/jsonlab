import type { KeyboardEventHandler } from "react";

type EditorPaneProps = {
  label: string;
  value: string;
  onChange?: (value: string) => void;
  onKeyDown?: KeyboardEventHandler<HTMLTextAreaElement>;
  readOnly?: boolean;
  placeholder?: string;
};

export function EditorPane({
  label,
  value,
  onChange,
  onKeyDown,
  readOnly = false,
  placeholder,
}: EditorPaneProps) {
  const lineCount = value ? value.split("\n").length : 0;

  return (
    <section className="editor-pane" aria-label={`${label}编辑区`}>
      <div className="editor-heading">
        <label htmlFor={readOnly ? "jsonlab-output" : "jsonlab-input"}>{label}</label>
        <span>{lineCount} 行</span>
      </div>
      <textarea
        id={readOnly ? "jsonlab-output" : "jsonlab-input"}
        aria-label={label}
        value={value}
        placeholder={placeholder}
        readOnly={readOnly}
        spellCheck={false}
        onKeyDown={onKeyDown}
        onChange={onChange ? (event) => onChange(event.target.value) : undefined}
      />
    </section>
  );
}
