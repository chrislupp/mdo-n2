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

export interface N2TemplateInput {
  id: string;
  name: string;
  type: string;
  inputs?: string[];
  outputs?: string[];
}

export interface N2Input {
  disciplines: N2DisciplineInput[];
  connections?: N2ConnectionInput[];
  templates?: N2TemplateInput[];
  style?: Record<string, unknown>;
}

export interface N2DisciplineInput {
  id: string;
  name: string;
  type?: "explicit" | "implicit" | "solver" | "driver" | "datablock" | "group" | "partition";
  templateId?: string;
  collapsed?: boolean;
  classifier?: string;
  inputs?: string[];
  outputs?: string[];
  disciplines?: N2DisciplineInput[];
  solvers?: {
    nonlinear?: { name: string; options?: Record<string, unknown> };
    linear?: { name: string; options?: Record<string, unknown> };
  };
  aliases?: { from: string; to: string }[];
  connections?: N2ConnectionInput[];
}

export interface N2ConnectionInput {
  source: string;
  sink: string | string[];
}

const VALID_TYPES = new Set(["explicit", "implicit", "solver", "driver", "datablock", "group", "partition"]);
const IO_SUPPORTED_TYPES = new Set(["explicit", "implicit", "solver", "driver", "datablock"]);

export function validateInput(data: unknown): { valid: boolean; errors: string[] } {
  const errors: string[] = [];

  if (typeof data !== "object" || data === null || Array.isArray(data)) {
    return { valid: false, errors: ["Input must be a JSON object"] };
  }

  const obj = data as Record<string, unknown>;

  if (!Array.isArray(obj.disciplines)) {
    return { valid: false, errors: ["'disciplines' must be an array"] };
  }

  if (obj.disciplines.length === 0) {
    errors.push("'disciplines' array must not be empty");
  }

  // Validate templates (if present)
  const templateIds = new Set<string>();
  if (obj.templates !== undefined) {
    if (!Array.isArray(obj.templates)) {
      errors.push("'templates' must be an array");
    } else {
      (obj.templates as unknown[]).forEach((t, i) => {
        validateTemplate(t, `templates[${i}]`, errors, templateIds);
      });
    }
  }

  const ids = new Set<string>();

  function validateDiscipline(d: unknown, path: string): void {
    if (typeof d !== "object" || d === null || Array.isArray(d)) {
      errors.push(`${path}: must be an object`);
      return;
    }

    const disc = d as Record<string, unknown>;

    if (typeof disc.id !== "string" || disc.id === "") {
      errors.push(`${path}: 'id' must be a non-empty string`);
    } else {
      if (ids.has(disc.id)) {
        errors.push(`${path}: duplicate id '${disc.id}'`);
      }
      ids.add(disc.id);
    }

    if (typeof disc.name !== "string" || disc.name === "") {
      errors.push(`${path}: 'name' must be a non-empty string`);
    }

    const hasTemplateId = typeof disc.templateId === "string" && disc.templateId !== "";

    if (hasTemplateId) {
      // Validate templateId reference
      if (!templateIds.has(disc.templateId as string)) {
        errors.push(`${path}: templateId '${disc.templateId}' does not reference a defined template`);
      }
      // Type is optional when templateId is present
      if (disc.type !== undefined && (typeof disc.type !== "string" || !VALID_TYPES.has(disc.type))) {
        errors.push(`${path}: 'type' must be one of: ${[...VALID_TYPES].join(", ")}`);
      }
    } else {
      if (typeof disc.type !== "string" || !VALID_TYPES.has(disc.type)) {
        errors.push(`${path}: 'type' must be one of: ${[...VALID_TYPES].join(", ")}`);
      }
    }

    if (disc.collapsed !== undefined && typeof disc.collapsed !== "boolean") {
      errors.push(`${path}: 'collapsed' must be a boolean`);
    }

    if (disc.inputs !== undefined) {
      if (!Array.isArray(disc.inputs) || !disc.inputs.every((i: unknown) => typeof i === "string")) {
        errors.push(`${path}: 'inputs' must be an array of strings`);
      }
    }

    if (disc.outputs !== undefined) {
      if (!Array.isArray(disc.outputs) || !disc.outputs.every((o: unknown) => typeof o === "string")) {
        errors.push(`${path}: 'outputs' must be an array of strings`);
      }
    }

    if (disc.disciplines !== undefined) {
      if (!Array.isArray(disc.disciplines)) {
        errors.push(`${path}: 'disciplines' must be an array`);
      } else {
        disc.disciplines.forEach((child: unknown, i: number) => {
          validateDiscipline(child, `${path}.disciplines[${i}]`);
        });
      }
    }
  }

  (obj.disciplines as unknown[]).forEach((d, i) => {
    validateDiscipline(d, `disciplines[${i}]`);
  });

  if (obj.connections !== undefined) {
    if (!Array.isArray(obj.connections)) {
      errors.push("'connections' must be an array");
    } else {
      (obj.connections as unknown[]).forEach((c, i) => {
        validateConnection(c, `connections[${i}]`, errors);
      });
    }
  }

  return { valid: errors.length === 0, errors };
}

function validateTemplate(t: unknown, path: string, errors: string[], templateIds: Set<string>): void {
  if (typeof t !== "object" || t === null || Array.isArray(t)) {
    errors.push(`${path}: must be an object`);
    return;
  }

  const tmpl = t as Record<string, unknown>;

  if (typeof tmpl.id !== "string" || tmpl.id === "") {
    errors.push(`${path}: 'id' must be a non-empty string`);
  } else {
    if (templateIds.has(tmpl.id)) {
      errors.push(`${path}: duplicate template id '${tmpl.id}'`);
    }
    templateIds.add(tmpl.id);
  }

  if (typeof tmpl.name !== "string" || tmpl.name === "") {
    errors.push(`${path}: 'name' must be a non-empty string`);
  }

  if (typeof tmpl.type !== "string" || !IO_SUPPORTED_TYPES.has(tmpl.type)) {
    errors.push(`${path}: 'type' must be one of: ${[...IO_SUPPORTED_TYPES].join(", ")}`);
  }

  if (tmpl.inputs !== undefined) {
    if (!Array.isArray(tmpl.inputs) || !tmpl.inputs.every((i: unknown) => typeof i === "string")) {
      errors.push(`${path}: 'inputs' must be an array of strings`);
    }
  }

  if (tmpl.outputs !== undefined) {
    if (!Array.isArray(tmpl.outputs) || !tmpl.outputs.every((o: unknown) => typeof o === "string")) {
      errors.push(`${path}: 'outputs' must be an array of strings`);
    }
  }
}

function validateConnection(c: unknown, path: string, errors: string[]): void {
  if (typeof c !== "object" || c === null || Array.isArray(c)) {
    errors.push(`${path}: must be an object`);
    return;
  }

  const conn = c as Record<string, unknown>;

  if (typeof conn.source !== "string" || conn.source === "") {
    errors.push(`${path}: 'source' must be a non-empty string`);
  }

  if (conn.sink === undefined) {
    errors.push(`${path}: 'sink' is required`);
  } else if (typeof conn.sink === "string") {
    if (conn.sink === "") {
      errors.push(`${path}: 'sink' must be a non-empty string`);
    }
  } else if (Array.isArray(conn.sink)) {
    if (conn.sink.length === 0) {
      errors.push(`${path}: 'sink' array must not be empty`);
    }
    conn.sink.forEach((s: unknown, j: number) => {
      if (typeof s !== "string" || s === "") {
        errors.push(`${path}.sink[${j}]: must be a non-empty string`);
      }
    });
  } else {
    errors.push(`${path}: 'sink' must be a string or array of strings`);
  }
}
