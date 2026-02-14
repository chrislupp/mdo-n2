import type { N2Element } from "./element";
import type { N2ConnectionInput } from "./schema";

export function parseDottedPath(path: string): { elementId: string; variableName: string } {
  const segments = path.split(".");
  if (segments.length < 2) {
    throw new Error(`Invalid dotted path '${path}': must have at least 2 segments (element.variable)`);
  }
  return {
    elementId: segments[segments.length - 2],
    variableName: segments[segments.length - 1],
  };
}

export function resolveConnections(
  connections: N2ConnectionInput[],
  elementIndex: Map<string, N2Element>
): string[] {
  const warnings: string[] = [];

  for (const conn of connections) {
    const source = parseDottedPath(conn.source);
    const sourceElement = elementIndex.get(source.elementId);
    if (!sourceElement) {
      warnings.push(`Source element '${source.elementId}' not found (from '${conn.source}')`);
      continue;
    }

    if (!sourceElement.outputs.includes(source.variableName)) {
      sourceElement.addOutput(source.variableName);
      warnings.push(`Auto-added output '${source.variableName}' to element '${source.elementId}'`);
    }

    const sinks = Array.isArray(conn.sink) ? conn.sink : [conn.sink];

    for (const sinkPath of sinks) {
      const sink = parseDottedPath(sinkPath);
      const targetElement = elementIndex.get(sink.elementId);
      if (!targetElement) {
        warnings.push(`Target element '${sink.elementId}' not found (from '${sinkPath}')`);
        continue;
      }

      if (!targetElement.inputs.includes(sink.variableName)) {
        targetElement.addInput(sink.variableName);
        warnings.push(`Auto-added input '${sink.variableName}' to element '${sink.elementId}'`);
      }

      sourceElement.addConnection(sink.elementId, source.variableName, sink.variableName);
    }
  }

  return warnings;
}
