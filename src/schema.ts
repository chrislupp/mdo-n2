export interface N2Input {
  disciplines: N2DisciplineInput[];
  connections?: N2ConnectionInput[];
  style?: Record<string, unknown>;
}

export interface N2DisciplineInput {
  id: string;
  name: string;
  type: "explicit" | "implicit" | "solver" | "driver" | "datablock" | "group" | "partition";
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

    if (typeof disc.type !== "string" || !VALID_TYPES.has(disc.type)) {
      errors.push(`${path}: 'type' must be one of: ${[...VALID_TYPES].join(", ")}`);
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
