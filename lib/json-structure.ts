export type JsonStructure = {
  id: string;
  kind: "object" | "array";
  openOffset: number;
  closeOffset: number;
  startLine: number;
  endLine: number;
  foldable: boolean;
  size: number;
};

export type JsonPiece =
  | { type: "text"; text: string }
  | { type: "summary"; text: string; structureId: string }
  | {
      type: "bracket";
      text: string;
      structureId: string;
      side: "open" | "close";
    };

export type VisibleJsonLine = {
  key: string;
  lineNumber: number;
  pieces: JsonPiece[];
  structureId?: string;
  collapsed: boolean;
};

type OpenStructure = Omit<
  JsonStructure,
  "closeOffset" | "endLine" | "foldable" | "size"
>;

function getStructureSize(
  source: string,
  openOffset: number,
  closeOffset: number,
  kind: JsonStructure["kind"],
): number {
  try {
    const parsed = JSON.parse(source.slice(openOffset, closeOffset + 1));
    return kind === "array" ? parsed.length : Object.keys(parsed).length;
  } catch {
    return 0;
  }
}

export function scanJsonStructures(source: string): JsonStructure[] {
  const stack: OpenStructure[] = [];
  const found: JsonStructure[] = [];
  let line = 0;
  let inString = false;
  let escaped = false;

  for (let offset = 0; offset < source.length; offset += 1) {
    const char = source[offset];

    if (inString) {
      if (escaped) escaped = false;
      else if (char === "\\") escaped = true;
      else if (char === '"') inString = false;
      if (char === "\n") line += 1;
      continue;
    }

    if (char === '"') {
      inString = true;
    } else if (char === "{" || char === "[") {
      stack.push({
        id: `json-structure-${offset}`,
        kind: char === "{" ? "object" : "array",
        openOffset: offset,
        startLine: line,
      });
    } else if (char === "}" || char === "]") {
      const open = stack.pop();
      const expectedKind = char === "}" ? "object" : "array";
      if (!open || open.kind !== expectedKind) return [];
      found.push({
        ...open,
        closeOffset: offset,
        endLine: line,
        foldable: open.startLine < line,
        size: getStructureSize(source, open.openOffset, offset, open.kind),
      });
    }

    if (char === "\n") line += 1;
  }

  if (stack.length > 0 || inString) return [];
  return found.sort((left, right) => left.openOffset - right.openOffset);
}

type LineRange = { start: number; end: number };
type BracketReference = {
  structureId: string;
  side: "open" | "close";
};

function getLineRanges(source: string): LineRange[] {
  const ranges: LineRange[] = [];
  let start = 0;
  for (const line of source.split("\n")) {
    ranges.push({ start, end: start + line.length });
    start += line.length + 1;
  }
  return ranges;
}

function makeBracketMap(structures: JsonStructure[]): Map<number, BracketReference> {
  const brackets = new Map<number, BracketReference>();
  for (const structure of structures) {
    brackets.set(structure.openOffset, { structureId: structure.id, side: "open" });
    brackets.set(structure.closeOffset, { structureId: structure.id, side: "close" });
  }
  return brackets;
}

function renderPieces(
  source: string,
  start: number,
  end: number,
  brackets: Map<number, BracketReference>,
): JsonPiece[] {
  const pieces: JsonPiece[] = [];
  let textStart = start;

  for (let offset = start; offset < end; offset += 1) {
    const bracket = brackets.get(offset);
    if (!bracket) continue;
    if (offset > textStart) {
      pieces.push({ type: "text", text: source.slice(textStart, offset) });
    }
    pieces.push({
      type: "bracket",
      text: source[offset],
      structureId: bracket.structureId,
      side: bracket.side,
    });
    textStart = offset + 1;
  }

  if (textStart < end) {
    pieces.push({ type: "text", text: source.slice(textStart, end) });
  }
  return pieces;
}

function hasCollapsedAncestor(
  structure: JsonStructure,
  collapsed: JsonStructure[],
): boolean {
  return collapsed.some(
    (candidate) =>
      candidate.id !== structure.id &&
      candidate.openOffset < structure.openOffset &&
      candidate.closeOffset > structure.closeOffset,
  );
}

export function buildVisibleJsonLines(
  source: string,
  structures: JsonStructure[],
  collapsedIds: ReadonlySet<string>,
): VisibleJsonLine[] {
  const ranges = getLineRanges(source);
  const brackets = makeBracketMap(structures);
  const collapsed = structures.filter(
    (structure) => structure.foldable && collapsedIds.has(structure.id),
  );
  const visibleCollapsed = collapsed.filter(
    (structure) => !hasCollapsedAncestor(structure, collapsed),
  );
  const collapsedByStartLine = new Map(
    visibleCollapsed.map((structure) => [structure.startLine, structure]),
  );
  const lines: VisibleJsonLine[] = [];

  for (let lineIndex = 0; lineIndex < ranges.length;) {
    const collapsedStructure = collapsedByStartLine.get(lineIndex);
    if (collapsedStructure) {
      const startRange = ranges[collapsedStructure.startLine];
      const endRange = ranges[collapsedStructure.endLine];
      lines.push({
        key: `collapsed-${collapsedStructure.id}`,
        lineNumber: collapsedStructure.startLine + 1,
        structureId: collapsedStructure.id,
        collapsed: true,
        pieces: [
          ...renderPieces(
            source,
            startRange.start,
            collapsedStructure.openOffset,
            brackets,
          ),
          {
            type: "summary",
            text:
              collapsedStructure.kind === "array"
                ? `Array[${collapsedStructure.size}]`
                : "Object{…}",
            structureId: collapsedStructure.id,
          },
          ...renderPieces(
            source,
            collapsedStructure.closeOffset + 1,
            endRange.end,
            brackets,
          ),
        ],
      });
      lineIndex = collapsedStructure.endLine + 1;
      continue;
    }

    const range = ranges[lineIndex];
    lines.push({
      key: `line-${lineIndex}`,
      lineNumber: lineIndex + 1,
      pieces: renderPieces(source, range.start, range.end, brackets),
      collapsed: false,
    });
    lineIndex += 1;
  }

  return lines;
}
