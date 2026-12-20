/*
    mdo-n2: Augmented N2 diagrams for multidisciplinary design optimization

    Copyright 2022-2026 Christopher A. Lupp

    Licensed under the Apache License, Version 2.0 (the "License");
    you may not use this file except in compliance with the License.
    You may obtain a copy of the License at

        http://www.apache.org/licenses/LICENSE-2.0

    Unless required by applicable law or agreed to in writing, software
    distributed under the License is distributed on an "AS IS" BASIS,
    WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
    See the License for the specific language governing permissions and
    limitations under the License.

    Distribution A: This work has been cleared for public release, distribution
    unlimited, case number: AFRL-2026-2488.

    The views expressed are those of the authors and do not reflect the
    official guidance or position of the United States Government, the
    Department of Defense or of the United States Air Force.

    Statement from DoD: The Appearance of external hyperlinks does not
    constitute endorsement by the United States Department of Defense (DoD) of
    the linked websites, of the information, products, or services contained
    therein. The DoD does not exercise any editorial, security, or other
    control over the information you may find at these locations.
*/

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
