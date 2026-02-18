import { describe, it, expect } from "vitest";
import { validateInput } from "../src/schema";
import { convert } from "../src/convert";
import type { N2Input } from "../src/schema";

describe("template validation", () => {
  it("accepts input with valid templates", () => {
    const result = validateInput({
      templates: [
        { id: "aero_solver", name: "Aero Solver", type: "solver", inputs: ["velocity"], outputs: ["drag"] },
      ],
      disciplines: [
        { id: "aero1", name: "Aero 1", templateId: "aero_solver" },
      ],
    });
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("rejects template with empty id", () => {
    const result = validateInput({
      templates: [{ id: "", name: "Aero", type: "solver" }],
      disciplines: [{ id: "a", name: "A", type: "explicit" }],
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("id");
  });

  it("rejects template with empty name", () => {
    const result = validateInput({
      templates: [{ id: "t1", name: "", type: "solver" }],
      disciplines: [{ id: "a", name: "A", type: "explicit" }],
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("name");
  });

  it("rejects template with invalid type", () => {
    const result = validateInput({
      templates: [{ id: "t1", name: "T", type: "group" }],
      disciplines: [{ id: "a", name: "A", type: "explicit" }],
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("type");
  });

  it("rejects template with partition type", () => {
    const result = validateInput({
      templates: [{ id: "t1", name: "T", type: "partition" }],
      disciplines: [{ id: "a", name: "A", type: "explicit" }],
    });
    expect(result.valid).toBe(false);
  });

  it("rejects duplicate template ids", () => {
    const result = validateInput({
      templates: [
        { id: "t1", name: "T1", type: "solver" },
        { id: "t1", name: "T2", type: "explicit" },
      ],
      disciplines: [{ id: "a", name: "A", type: "explicit" }],
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("duplicate template id");
  });

  it("rejects templateId that references undefined template", () => {
    const result = validateInput({
      templates: [{ id: "t1", name: "T", type: "solver" }],
      disciplines: [{ id: "a", name: "A", templateId: "nonexistent" }],
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("does not reference a defined template");
  });

  it("allows type to be omitted when templateId is present", () => {
    const result = validateInput({
      templates: [{ id: "t1", name: "T", type: "solver" }],
      disciplines: [{ id: "a", name: "A", templateId: "t1" }],
    });
    expect(result.valid).toBe(true);
  });

  it("requires type when no templateId is present", () => {
    const result = validateInput({
      disciplines: [{ id: "a", name: "A" }],
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("type");
  });

  it("accepts templates as non-array as error", () => {
    const result = validateInput({
      templates: "not-an-array",
      disciplines: [{ id: "a", name: "A", type: "explicit" }],
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("'templates' must be an array");
  });
});

describe("template conversion", () => {
  it("resolves templateId to type and inputs/outputs", () => {
    const input: N2Input = {
      templates: [
        { id: "aero_solver", name: "Aero Solver", type: "solver", inputs: ["velocity", "altitude"], outputs: ["drag", "lift"] },
      ],
      disciplines: [
        { id: "aero1", name: "Aero Instance 1", templateId: "aero_solver" },
      ],
    };

    const { data } = convert(input);
    const el = data.disciplines[0];
    expect(el.type).toBe("solver");
    expect(el.inputs).toEqual(["velocity", "altitude"]);
    expect(el.outputs).toEqual(["drag", "lift"]);
    expect(el.templateId).toBe("aero_solver");
  });

  it("stores templates on N2Data", () => {
    const input: N2Input = {
      templates: [
        { id: "t1", name: "Template 1", type: "explicit", inputs: ["x"], outputs: ["y"] },
      ],
      disciplines: [
        { id: "a", name: "A", templateId: "t1" },
      ],
    };

    const { data } = convert(input);
    expect(data.templates).toHaveLength(1);
    expect(data.templates[0].id).toBe("t1");
    expect(data.templates[0].name).toBe("Template 1");
    expect(data.templates[0].type).toBe("explicit");
    expect(data.templates[0].inputs).toEqual(["x"]);
    expect(data.templates[0].outputs).toEqual(["y"]);
  });

  it("supports multiple elements from the same template", () => {
    const input: N2Input = {
      templates: [
        { id: "t1", name: "Solver", type: "solver", inputs: ["a"], outputs: ["b"] },
      ],
      disciplines: [
        { id: "s1", name: "Solver 1", templateId: "t1" },
        { id: "s2", name: "Solver 2", templateId: "t1" },
      ],
    };

    const { data } = convert(input);
    expect(data.disciplines[0].type).toBe("solver");
    expect(data.disciplines[0].templateId).toBe("t1");
    expect(data.disciplines[1].type).toBe("solver");
    expect(data.disciplines[1].templateId).toBe("t1");
    expect(data.disciplines[0].inputs).toEqual(["a"]);
    expect(data.disciplines[1].inputs).toEqual(["a"]);
  });

  it("elements without templateId work as before", () => {
    const input: N2Input = {
      templates: [
        { id: "t1", name: "T", type: "solver" },
      ],
      disciplines: [
        { id: "a", name: "A", type: "explicit", inputs: ["x"], outputs: ["y"] },
      ],
    };

    const { data } = convert(input);
    expect(data.disciplines[0].type).toBe("explicit");
    expect(data.disciplines[0].templateId).toBeUndefined();
    expect(data.disciplines[0].inputs).toEqual(["x"]);
  });

  it("backward compatibility: JSON without templates works identically", () => {
    const input: N2Input = {
      disciplines: [
        { id: "a", name: "A", type: "explicit", inputs: ["x"], outputs: ["y"] },
        { id: "b", name: "B", type: "implicit" },
      ],
    };

    const { data, warnings } = convert(input);
    expect(data.disciplines).toHaveLength(2);
    expect(data.templates).toHaveLength(0);
    expect(data.disciplines[0].type).toBe("explicit");
    expect(data.disciplines[0].inputs).toEqual(["x"]);
    expect(warnings).toHaveLength(0);
  });

  it("template with no inputs/outputs produces element with empty arrays", () => {
    const input: N2Input = {
      templates: [
        { id: "t1", name: "Bare", type: "explicit" },
      ],
      disciplines: [
        { id: "a", name: "A", templateId: "t1" },
      ],
    };

    const { data } = convert(input);
    expect(data.disciplines[0].inputs).toEqual([]);
    expect(data.disciplines[0].outputs).toEqual([]);
    expect(data.disciplines[0].type).toBe("explicit");
  });
});
