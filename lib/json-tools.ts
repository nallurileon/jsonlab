export type ResultMeta = { bytes: number; lines: number };
export type ToolError = { message: string; line?: number; column?: number };
export type TransformResult =
  | { ok: true; value: string; meta: ResultMeta }
  | { ok: false; error: ToolError };

const meta = (value: string): ResultMeta => ({
  bytes: new TextEncoder().encode(value).length,
  lines: value === "" ? 0 : value.split("\n").length,
});

const locate = (input: string, error: unknown): ToolError => {
  const message = error instanceof Error ? error.message : "JSON 内容无效";
  const match = message.match(/position\s+(\d+)/i);
  const offset = Math.min(Number(match?.[1] ?? input.length), input.length);
  const before = input.slice(0, offset).split("\n");
  return {
    message,
    line: before.length,
    column: (before.at(-1)?.length ?? 0) + 1,
  };
};

const parseAndRender = (input: string, indent?: number): TransformResult => {
  if (!input.trim()) {
    return { ok: false, error: { message: "请先输入 JSON 内容" } };
  }

  try {
    const value = JSON.stringify(JSON.parse(input), null, indent);
    return { ok: true, value, meta: meta(value) };
  } catch (error) {
    return { ok: false, error: locate(input, error) };
  }
};

export const formatJson = (input: string) => parseAndRender(input, 2);
export const minifyJson = (input: string) => parseAndRender(input);

export const escapeJson = (input: string): TransformResult => {
  if (!input) {
    return { ok: false, error: { message: "请先输入需要转义的文本" } };
  }
  const value = JSON.stringify(input).slice(1, -1);
  return { ok: true, value, meta: meta(value) };
};

export const unescapeJson = (input: string): TransformResult => {
  if (!input) {
    return { ok: false, error: { message: "请先输入需要还原的文本" } };
  }

  try {
    const trimmed = input.trim();
    const value = JSON.parse(
      trimmed.startsWith('"') && trimmed.endsWith('"') ? trimmed : `"${input}"`,
    );
    if (typeof value !== "string") {
      throw new Error("输入必须是 JSON 字符串内容");
    }
    return { ok: true, value, meta: meta(value) };
  } catch (error) {
    return { ok: false, error: locate(input, error) };
  }
};
