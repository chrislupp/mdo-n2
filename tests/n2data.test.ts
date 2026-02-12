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

  it("draws coupling circles", () => {
    const svg = createSvgSelection();
    const data = makeN2Data();
    data.createDiagram(0, 0, svg);
    const couplingCircles = svg.select("#coupling").selectAll("circle");
    expect(couplingCircles.size()).toBeGreaterThan(0);
  });
});

// ---------------------------------------------------------------------------
// findElementAt
// ---------------------------------------------------------------------------
describe("N2Data.findElementAt", () => {
  it("returns element when point is inside its bounds", () => {
    const svg = createSvgSelection();
    const data = makeN2Data();
    data.createDiagram(0, 0, svg);
    const alpha = data.disciplines[0];
    const result = data.findElementAt(alpha.x + 1, alpha.y + 1);
    expect(result).toBe(alpha);
  });

  it("returns null when point is outside all elements", () => {
    const svg = createSvgSelection();
    const data = makeN2Data();
    data.createDiagram(0, 0, svg);
    const result = data.findElementAt(-100, -100);
    expect(result).toBeNull();
  });

  it("returns deepest child when point overlaps parent and child", () => {
    const data = new N2Data();
    const parent = makeElement("P", "parent", "group");
    const child = makeElement("C", "child", "discipline");
    parent.children.push(child);
    data.disciplines.push(parent);

    const svg = createSvgSelection();
    data.createDiagram(0, 0, svg);

    // child should be at the same origin as parent since it's the first child
    const result = data.findElementAt(child.x + 1, child.y + 1);
    expect(result).toBe(child);
  });

  it("works after createDiagram has positioned elements", () => {
    const svg = createSvgSelection();
    const data = makeN2Data();
    data.createDiagram(50, 50, svg);
    const beta = data.disciplines[1];
    const result = data.findElementAt(beta.x + 1, beta.y + 1);
    expect(result).toBe(beta);
  });
});

// ---------------------------------------------------------------------------
// redraw
// ---------------------------------------------------------------------------
describe("N2Data.redraw", () => {
  it("clears previous SVG content and re-renders", () => {
    const svg = createSvgSelection();
    const data = makeN2Data();
    data.createDiagram(0, 0, svg);

    // Should have content
    expect(svg.selectAll("g").size()).toBeGreaterThan(0);

    data.redraw(svg);

    // Should still have content after redraw
    expect(svg.selectAll("g").size()).toBeGreaterThan(0);
    expect(svg.select("#connections").empty()).toBe(false);
    expect(svg.select("#coupling").empty()).toBe(false);
  });

  it("reflects data model changes after redraw", () => {
    const svg = createSvgSelection();
    const data = makeN2Data();
    data.createDiagram(0, 0, svg);

    const polylinesBefore = svg.select("#connections").selectAll("polyline").size();

    // Add a new element and connection
    const gamma = makeElement("Gamma", "gamma", "discipline", {
      inputs: ["y"],
    });
    data.disciplines[0].addOutput("y");
    data.disciplines[0].addConnection("gamma", "y", "y");
    data.disciplines.push(gamma);

    data.redraw(svg);

    const polylinesAfter = svg.select("#connections").selectAll("polyline").size();
    expect(polylinesAfter).toBeGreaterThan(polylinesBefore);
  });
});
