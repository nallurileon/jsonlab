"use client";

import { Fragment, useEffect, useMemo, useState, type MouseEvent } from "react";
import {
  buildVisibleJsonLines,
  scanJsonStructures,
  type JsonPiece,
  type JsonStructure,
} from "../lib/json-structure";

type JsonResultViewerProps = {
  value: string;
  label: string;
};

const kindLabel = (structure: JsonStructure) =>
  structure.kind === "object" ? "对象" : "数组";

const jsonTokenPattern =
  /"(?:\\.|[^"\\])*"|-?\d+(?:\.\d+)?(?:[eE][+-]?\d+)?|\b(?:true|false|null)\b|[,:]/g;

function renderJsonText(text: string, keyPrefix: string) {
  const tokens = [];
  let cursor = 0;

  for (const match of text.matchAll(jsonTokenPattern)) {
    const offset = match.index ?? 0;
    if (offset > cursor) tokens.push(text.slice(cursor, offset));

    const token = match[0];
    let className = "json-token-punctuation";
    if (token.startsWith('"')) {
      className = /^\s*:/.test(text.slice(offset + token.length))
        ? "json-token-key"
        : "json-token-string";
    } else if (token === "true" || token === "false") {
      className = "json-token-boolean";
    } else if (token === "null") {
      className = "json-token-null";
    } else if (/^-?\d/.test(token)) {
      className = "json-token-number";
    }

    tokens.push(
      <span className={className} key={`${keyPrefix}-${offset}`}>
        {token}
      </span>,
    );
    cursor = offset + token.length;
  }

  if (cursor < text.length) tokens.push(text.slice(cursor));
  return tokens;
}

export function JsonResultViewer({ value, label }: JsonResultViewerProps) {
  const structures = useMemo(() => scanJsonStructures(value), [value]);
  const structureById = useMemo(
    () => new Map(structures.map((structure) => [structure.id, structure])),
    [structures],
  );
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [collapsedIds, setCollapsedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    setSelectedId(null);
    setCollapsedIds(new Set());
  }, [value]);

  const lines = useMemo(
    () => buildVisibleJsonLines(value, structures, collapsedIds),
    [value, structures, collapsedIds],
  );
  const selected = selectedId ? structureById.get(selectedId) : undefined;

  if (structures.length === 0) {
    const fallbackLines = value.split("\n");
    return (
      <section className="editor-pane json-result-pane" aria-label={`${label}编辑区`}>
        <div className="editor-heading">
          <span>{label}</span>
          <span>{value ? value.split("\n").length : 0} 行</span>
        </div>
        <div className="json-result-viewer" aria-label={label} role="region">
          <div className="json-code-lines">
            {fallbackLines.map((line, index) => (
              <div className="json-code-line" key={index}>
                <span className="json-line-number" aria-hidden="true">{index + 1}</span>
                <code>{renderJsonText(line, `fallback-${index}`)}</code>
              </div>
            ))}
          </div>
        </div>
      </section>
    );
  }

  const toggleFold = (structure: JsonStructure) => {
    setCollapsedIds((current) => {
      const next = new Set(current);
      if (next.has(structure.id)) next.delete(structure.id);
      else next.add(structure.id);
      return next;
    });
    setSelectedId(structure.id);
  };

  const clearFromBlank = (event: MouseEvent<HTMLDivElement>) => {
    if (!(event.target as HTMLElement).closest("button")) setSelectedId(null);
  };

  const renderPiece = (piece: JsonPiece, pieceIndex: number) => {
    if (piece.type === "text") {
      return (
        <Fragment key={`text-${pieceIndex}`}>
          {renderJsonText(piece.text, `text-${pieceIndex}`)}
        </Fragment>
      );
    }

    const structure = structureById.get(piece.structureId);
    if (!structure) return <span key={`piece-${pieceIndex}`}>{piece.text}</span>;

    if (piece.type === "summary") {
      return (
        <span className="json-collapsed-summary" key={`summary-${structure.id}`}>
          <button
            className="json-fold-button json-fold-button-collapsed"
            type="button"
            aria-label={`展开第 ${structure.startLine + 1} 行${kindLabel(structure)}`}
            aria-expanded="false"
            onClick={() => toggleFold(structure)}
          >
            <span aria-hidden="true">+</span>
          </button>
          <span className="json-summary-kind">
            {structure.kind === "array" ? "Array" : "Object"}
          </span>
          {structure.kind === "array" ? (
            <span>
              [<strong>{structure.size}</strong>]
            </span>
          ) : (
            <span>{"{…}"}</span>
          )}
        </span>
      );
    }

    const line = piece.side === "open" ? structure.startLine + 1 : structure.endLine + 1;
    const side = piece.side === "open" ? "开始" : "结束";

    return (
      <Fragment key={`${piece.structureId}-${piece.side}`}>
        {piece.side === "open" && structure.foldable ? (
          <button
            className="json-fold-button json-fold-button-expanded"
            type="button"
            aria-label={`折叠第 ${structure.startLine + 1} 行${kindLabel(structure)}`}
            aria-expanded="true"
            onClick={() => toggleFold(structure)}
          >
            <span aria-hidden="true">−</span>
          </button>
        ) : null}
        <button
          className="json-bracket"
          data-selected={selectedId === structure.id}
          type="button"
          aria-label={`选择第 ${line} 行${kindLabel(structure)}${side}括号`}
          aria-pressed={selectedId === structure.id}
          onClick={() => setSelectedId(structure.id)}
        >
          {piece.text}
        </button>
      </Fragment>
    );
  };

  return (
    <section className="editor-pane json-result-pane" aria-label={`${label}编辑区`}>
      <div className="editor-heading">
        <span>{label}</span>
        <span>{value.split("\n").length} 行</span>
      </div>
      <div
        className="json-result-viewer"
        aria-label={label}
        role="region"
        onClick={clearFromBlank}
      >
        <div className="json-code-lines">
          {lines.map((line) => {
            const isHighlighted = selected
              ? line.lineNumber - 1 >= selected.startLine &&
                line.lineNumber - 1 <= selected.endLine
              : false;

            return (
              <div
                className="json-code-line"
                data-highlighted={isHighlighted}
                data-testid={`json-line-${line.lineNumber}`}
                key={line.key}
              >
                <span className="json-line-number" aria-hidden="true">
                  {line.lineNumber}
                </span>
                <code>{line.pieces.map(renderPiece)}</code>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
