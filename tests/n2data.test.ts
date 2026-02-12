import { describe, it, expect } from "vitest";
import { N2Data } from "../src/n2data";
import { N2_DEFAULT_STYLE } from "../src/style";
import { createSvgSelection, makeElement, makeN2Data } from "./setup";

// ---------------------------------------------------------------------------
// getResolvedStyle
// ---------------------------------------------------------------------------
describe("N2Data.getResolvedStyle", () => {
  it("returns default style when no overrides", () => {
    const data = new N2Data();
    expect(data.getResolvedStyle()).toEqual(N2_DEFAULT_STYLE);
  });

  it("applies style overrides", () => {
    const data = new N2Data();
    data.style = { text: { fontSize: 20 } };
    expect(data.getResolvedStyle().text.fontSize).toBe(20);
  });
});

// ---------------------------------------------------------------------------
// findElement
// ---------------------------------------------------------------------------
describe("N2Data.findElement", () => {
  it("finds a top-level element", () => {
    const data = makeN2Data();
    expect(data.findElement("alpha")).toBe(data.disciplines[0]);
  });

  it("finds a nested element", () => {
    const data = new N2Data();
    const parent = makeElement("P", "parent", "group");
    const child = makeElement("C", "child", "discipline");
    parent.children.push(child);
    data.disciplines.push(parent);
    expect(data.findElement("child")).toBe(child);
  });

  it("finds a deeply nested element", () => {
    const data = new N2Data();
    const root = makeElement("R", "root", "group");
    const mid = makeElement("M", "mid", "group");
    const leaf = makeElement("L", "leaf", "discipline");
    mid.children.push(leaf);
    root.children.push(mid);
    data.disciplines.push(root);
    expect(data.findElement("leaf")).toBe(leaf);
  });

  it("returns null for missing id", () => {
    const data = makeN2Data();
    expect(data.findElement("nope")).toBeNull();
  });

  it("returns null when disciplines is empty", () => {
    const data = new N2Data();
    expect(data.findElement("any")).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// createDiagram – DOM tests
// ---------------------------------------------------------------------------
describe("N2Data.createDiagram", () => {
  it("creates #connections and #coupling groups", () => {
    const svg = createSvgSelection();
    const data = makeN2Data();
    data.createDiagram(0, 0, svg);
    expect(svg.select("#connections").empty()).toBe(false);
    expect(svg.select("#coupling").empty()).toBe(false);
  });

  it("positions elements diagonally", () => {
    const svg = createSvgSelection();
    const data = makeN2Data();
    data.createDiagram(10, 10, svg);
    const [a, b] = data.disciplines;
    expect(a.x).toBe(10);
    expect(a.y).toBe(10);
    expect(b.x).toBe(10 + a.width);
    expect(b.y).toBe(10 + a.height);
  });

  it("draws polylines for connections", () => {
    const svg = createSvgSelection();
    const data = makeN2Data();
    data.createDiagram(0, 0, svg);
    const polylines = svg.selectAll("polyline");
    expect(polylines.size()).toBeGreaterThan(0);
  });

  it("draws coupling circles in view mode", () => {
    const svg = createSvgSelection();
    const data = makeN2Data();
    data.isEditMode = false;
    data.createDiagram(0, 0, svg);
    const couplingCircles = svg.select("#coupling").selectAll("circle");
    expect(couplingCircles.size()).toBeGreaterThan(0);
  });

  it("draws delete buttons in edit mode", () => {
    const svg = createSvgSelection();
    const data = makeN2Data();
    data.isEditMode = true;
    data.createDiagram(0, 0, svg);
    const deleteButtons = svg.selectAll(".connection-delete-button");
    expect(deleteButtons.size()).toBeGreaterThan(0);
  });
});
