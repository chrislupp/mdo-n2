import { describe, it, expect } from "vitest";
import { N2_DEFAULT_STYLE, resolveStyle } from "../src/style";

describe("N2_DEFAULT_STYLE", () => {
  it("has all top-level sections", () => {
    const keys = Object.keys(N2_DEFAULT_STYLE);
    expect(keys).toEqual(
      expect.arrayContaining([
        "elements",
        "fill",
        "text",
        "dimensions",
        "connection",
        "couplingPoint",
        "deleteButton",
      ]),
    );
  });

  it("has sensible font defaults", () => {
    expect(N2_DEFAULT_STYLE.text.fontSize).toBeGreaterThan(0);
    expect(N2_DEFAULT_STYLE.text.fontFamily).toBeTruthy();
  });

  it("has stroke colors for every element type", () => {
    for (const type of ["discipline", "group", "optimizer", "solver", "partition"] as const) {
      expect(N2_DEFAULT_STYLE.elements[type].strokeColor).toMatch(/^#/);
    }
  });
});

describe("resolveStyle", () => {
  it("returns a clone of defaults when called with no input", () => {
    const style = resolveStyle();
    expect(style).toEqual(N2_DEFAULT_STYLE);
    expect(style).not.toBe(N2_DEFAULT_STYLE);
  });

  it("returns a clone of defaults when called with empty object", () => {
    const style = resolveStyle({});
    expect(style).toEqual(N2_DEFAULT_STYLE);
  });

  it("overrides a single top-level property", () => {
    const style = resolveStyle({ text: { fontSize: 20 } });
    expect(style.text.fontSize).toBe(20);
    // other text props unchanged
    expect(style.text.fontFamily).toBe(N2_DEFAULT_STYLE.text.fontFamily);
  });

  it("overrides a deep nested property", () => {
    const style = resolveStyle({ elements: { optimizer: { strokeColor: "#FF0000" } } });
    expect(style.elements.optimizer.strokeColor).toBe("#FF0000");
    // other element types unchanged
    expect(style.elements.discipline.strokeColor).toBe(N2_DEFAULT_STYLE.elements.discipline.strokeColor);
  });

  it("applies multiple section overrides simultaneously", () => {
    const style = resolveStyle({
      text: { fontSize: 18 },
      connection: { lineWidth: 5 },
    });
    expect(style.text.fontSize).toBe(18);
    expect(style.connection.lineWidth).toBe(5);
    expect(style.dimensions).toEqual(N2_DEFAULT_STYLE.dimensions);
  });

  it("does not mutate the input object", () => {
    const input = { text: { fontSize: 22 } };
    const inputCopy = JSON.parse(JSON.stringify(input));
    resolveStyle(input);
    expect(input).toEqual(inputCopy);
  });

  it("does not mutate N2_DEFAULT_STYLE", () => {
    const before = JSON.parse(JSON.stringify(N2_DEFAULT_STYLE));
    resolveStyle({ text: { fontSize: 99 } });
    expect(N2_DEFAULT_STYLE).toEqual(before);
  });
});
