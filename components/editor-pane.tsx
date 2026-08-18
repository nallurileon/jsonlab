import { useState, type KeyboardEventHandler } from "react";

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
  const [scrollTop, setScrollTop] = useState(0);
  const visibleLineCount = Math.max(1, lineCount);

  return (
    <section className="editor-pane" aria-label={`${label}编辑区`}>
      <div className="editor-heading">
        <label htmlFor={readOnly ? "jsonlab-output" : "jsonlab-input"}>{label}</label>
        <span>{lineCount} 行</span>
      </div>
      <div className="editor-content" data-readonly={readOnly}>
        <div
          className="editor-line-numbers"
          data-testid={readOnly ? "output-line-numbers" : "input-line-numbers"}
          aria-hidden="true"
        >
          <div style={{ transform: `translateY(-${scrollTop}px)` }}>
            {Array.from({ length: visibleLineCount }, (_, index) => (
              <div className="editor-line-number" key={index + 1}>{index + 1}</div>
            ))}
          </div>
        </div>
        <textarea
          id={readOnly ? "jsonlab-output" : "jsonlab-input"}
          aria-label={label}
          value={value}
          placeholder={placeholder}
          readOnly={readOnly}
          spellCheck={false}
          onKeyDown={onKeyDown}
          onScroll={(event) => setScrollTop(event.currentTarget.scrollTop)}
          onChange={onChange ? (event) => onChange(event.target.value) : undefined}
        />
      </div>
    </section>
  );
}
