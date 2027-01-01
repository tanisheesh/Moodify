type PathSegment = string | number;

export function isRecord(node: unknown): node is Record<string, unknown> {
  return typeof node === "object" && node !== null;
}

/** Reads a nested value from untrusted JSON without assuming its shape. */
export function readPath(node: unknown, ...path: PathSegment[]): unknown {
  let current = node;
  for (const segment of path) {
    if (!isRecord(current)) return undefined;
    current = current[segment];
  }
  return current;
}

/** Reads a non-empty string (numbers are converted) or returns undefined. */
export function readText(
  node: unknown,
  ...path: PathSegment[]
): string | undefined {
  const value = readPath(node, ...path);
  if (typeof value === "number") return String(value);
  return typeof value === "string" && value.length > 0 ? value : undefined;
}

export function readList(node: unknown, ...path: PathSegment[]): unknown[] {
  const value = readPath(node, ...path);
  return Array.isArray(value) ? value : [];
}

/** Visits every object depth-first. Return true to skip a node's children. */
export function walkJson(
  node: unknown,
  visit: (record: Record<string, unknown>) => boolean,
): void {
  if (!isRecord(node) || visit(node)) return;
  for (const child of Object.values(node)) {
    walkJson(child, visit);
  }
}
