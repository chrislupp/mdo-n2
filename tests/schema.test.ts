import { describe, it, expect } from "vitest";
import { validateInput } from "../src/schema";

describe("validateInput", () => {
  it("rejects non-object input", () => {
    expect(validateInput("hello").valid).toBe(false);
    expect(validateInput(null).valid).toBe(false);
    expect(validateInput([]).valid).toBe(false);
  });

  it("rejects missing disciplines", () => {
    const result = validateInput({});
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("disciplines");
  });

  it("rejects empty disciplines array", () => {
    const result = validateInput({ disciplines: [] });
    expect(result.valid).toBe(false);
  });

  it("validates a minimal valid input", () => {
    const result = validateInput({
      disciplines: [
        { id: "a", name: "A", type: "discipline" },
      ],
    });
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("rejects invalid type", () => {
    const result = validateInput({
      disciplines: [
        { id: "a", name: "A", type: "invalid" },
      ],
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("type");
  });

  it("rejects duplicate ids", () => {
    const result = validateInput({
      disciplines: [
        { id: "a", name: "A", type: "discipline" },
        { id: "a", name: "B", type: "discipline" },
      ],
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("duplicate");
  });

  it("validates nested disciplines", () => {
    const result = validateInput({
      disciplines: [
        {
          id: "group",
          name: "Group",
          type: "group",
          disciplines: [
            { id: "child", name: "Child", type: "discipline" },
          ],
        },
      ],
    });
    expect(result.valid).toBe(true);
  });

  it("rejects duplicate ids in nested disciplines", () => {
    const result = validateInput({
      disciplines: [
        {
          id: "group",
          name: "Group",
          type: "group",
          disciplines: [
            { id: "group", name: "Oops", type: "discipline" },
          ],
        },
      ],
    });
    expect(result.valid).toBe(false);
    expect(result.errors[0]).toContain("duplicate");
  });

  it("validates connections", () => {
    const result = validateInput({
      disciplines: [
        { id: "a", name: "A", type: "discipline" },
      ],
      connections: [
        { source: "a.x", sink: "b.y" },
        { source: "a.x", sink: ["b.y", "c.z"] },
      ],
    });
    expect(result.valid).toBe(true);
  });

  it("rejects invalid connection format", () => {
    const result = validateInput({
      disciplines: [
        { id: "a", name: "A", type: "discipline" },
      ],
      connections: [
        { source: "", sink: "b.y" },
      ],
    });
    expect(result.valid).toBe(false);
  });

  it("rejects empty sink array", () => {
    const result = validateInput({
      disciplines: [
        { id: "a", name: "A", type: "discipline" },
      ],
      connections: [
        { source: "a.x", sink: [] },
      ],
    });
    expect(result.valid).toBe(false);
  });
});
