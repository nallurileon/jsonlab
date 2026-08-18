import { describe, expect, it } from "vitest";
import { buildVisibleJsonLines, scanJsonStructures } from "./json-structure";

describe("scanJsonStructures", () => {
  it("pairs nested objects and arrays but ignores bracket text inside strings", () => {
    const source = '{\n  "text": "{ not [ structure ] }",\n  "items": [\n    {\n      "id": 1\n    }\n  ]\n}';
    const structures = scanJsonStructures(source);

    expect(structures.map(({ kind, startLine, endLine, size }) => ({ kind, startLine, endLine, size })))
      .toEqual([
        { kind: "object", startLine: 0, endLine: 7, size: 2 },
        { kind: "array", startLine: 2, endLine: 6, size: 1 },
        { kind: "object", startLine: 3, endLine: 5, size: 1 },
      ]);
  });

  it("marks only multi-line non-empty structures as foldable", () => {
    const source = '{\n  "emptyObject": {},\n  "emptyArray": [],\n  "value": {\n    "ok": true\n  }\n}';
    expect(scanJsonStructures(source).map((item) => item.foldable)).toEqual([
      true,
      false,
      false,
      true,
    ]);
  });
});

describe("buildVisibleJsonLines", () => {
  it("replaces a collapsed range with an object summary and closing suffix", () => {
    const source = '{\n  "item": {\n    "id": 1\n  },\n  "ok": true\n}';
    const structures = scanJsonStructures(source);
    const child = structures[1];
    const lines = buildVisibleJsonLines(source, structures, new Set([child.id]));

    expect(lines).toHaveLength(4);
    expect(lines[1].pieces.map((piece) => piece.text).join("")).toBe('  "item": Object{…},');
    expect(lines[1]).toMatchObject({ structureId: child.id, collapsed: true });
  });

  it("preserves a child collapsed ID while a parent controls its visibility", () => {
    const source = '{\n  "item": {\n    "values": [\n      1,\n      2\n    ]\n  }\n}';
    const structures = scanJsonStructures(source);
    const parent = structures[1];
    const child = structures[2];

    const parentHidden = buildVisibleJsonLines(source, structures, new Set([parent.id, child.id]));
    expect(parentHidden.some((line) => line.structureId === child.id)).toBe(false);

    const parentShown = buildVisibleJsonLines(source, structures, new Set([child.id]));
    expect(parentShown.some((line) => line.structureId === child.id && line.collapsed)).toBe(true);
  });
});
