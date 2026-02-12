import { describe, it, expect } from "vitest";
import { N2Data } from "../src/n2data";
import { N2_DEFAULT_STYLE, resolveStyle } from "../src/style";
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

  it("legacy fontFamily applies unless style.text.fontFamily set", () => {
    const data = new N2Data();
    data.fontFamily = "Courier";
    const resolved = data.getResolvedStyle();
    expect(resolved.text.fontFamily).toBe("Courier");

    // style.text.fontFamily takes precedence
    data.style = { text: { fontFamily: "Helvetica" } };
    expect(data.getResolvedStyle().text.fontFamily).toBe("Helvetica");
  });

  it("legacy errorColor applies unless style.deleteButton.color set", () => {
    const data = new N2Data();
    data.errorColor = "#00FF00";
    expect(data.getResolvedStyle().deleteButton.color).toBe("#00FF00");

    data.style = { deleteButton: { color: "#0000FF" } };
    expect(data.getResolvedStyle().deleteButton.color).toBe("#0000FF");
  });
});

// ---------------------------------------------------------------------------
// find_element
// ---------------------------------------------------------------------------
describe("N2Data.find_element", () => {
  it("finds a top-level element", () => {
    const data = makeN2Data();
    expect(data.find_element("alpha")).toBe(data.disciplines[0]);
  });

  it("finds a nested element", () => {
    const data = new N2Data();
    const parent = makeElement("P", "parent", "group");
    const child = makeElement("C", "child", "discipline");
    parent.children.push(child);
    data.disciplines.push(parent);
    expect(data.find_element("child")).toBe(child);
  });

  it("finds a deeply nested element", () => {
    const data = new N2Data();
    const root = makeElement("R", "root", "group");
    const mid = makeElement("M", "mid", "group");
    const leaf = makeElement("L", "leaf", "discipline");
    mid.children.push(leaf);
    root.children.push(mid);
    data.disciplines.push(root);
    expect(data.find_element("leaf")).toBe(leaf);
  });

  it("returns null for missing id", () => {
    const data = makeN2Data();
    expect(data.find_element("nope")).toBeNull();
  });

  it("returns null when disciplines is empty", () => {
    const data = new N2Data();
    expect(data.find_element("any")).toBeNull();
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

  it("propagates fontFamily, isDarkMode, isExportMode, resolvedStyle", () => {
    const svg = createSvgSelection();
    const data = makeN2Data();
    data.fontFamily = "Mono";
    data.isDarkMode = true;
    data.isExportMode = true;
    data.createDiagram(0, 0, svg);

    for (const el of data.disciplines) {
      expect(el.fontFamily).toBe("Mono");
      expect(el.isDarkMode).toBe(true);
      expect(el.isExportMode).toBe(true);
      expect(el.resolvedStyle).toBeDefined();
    }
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

// ---------------------------------------------------------------------------
// draw_connection
// ---------------------------------------------------------------------------
describe("N2Data.draw_connection", () => {
  it("draws polyline with 3 correct points", () => {
    const svg = createSvgSelection();
    svg.append("g").attr("id", "connections");
    svg.append("g").attr("id", "coupling");
    const data = new N2Data();
    data.draw_connection(10, 20, 30, 40, svg);
    const polyline = svg.select("polyline");
    expect(polyline.empty()).toBe(false);
    expect(polyline.attr("points")).toBe("10,20 30,20 30,40");
  });

  it("uses style-driven line color and width", () => {
    const svg = createSvgSelection();
    svg.append("g").attr("id", "connections");
    svg.append("g").attr("id", "coupling");
    const data = new N2Data();
    data.style = { connection: { lineColor: "#123456", lineWidth: 3 } };
    data.draw_connection(0, 0, 10, 10, svg, undefined, undefined, undefined, undefined, data.getResolvedStyle());
    const polyline = svg.select("polyline");
    expect(polyline.attr("stroke")).toBe("#123456");
    expect(polyline.attr("stroke-width")).toBe("3");
  });

  it("edit mode: delete button group with circle + path + data attributes", () => {
    const svg = createSvgSelection();
    svg.append("g").attr("id", "connections");
    svg.append("g").attr("id", "coupling");
    const data = new N2Data();
    data.isEditMode = true;
    data.draw_connection(10, 20, 30, 40, svg, "s1", "t1", "out1", "in1");

    const btn = svg.select(".connection-delete-button");
    expect(btn.empty()).toBe(false);
    expect(btn.attr("data-source")).toBe("s1");
    expect(btn.attr("data-target")).toBe("t1");
    expect(btn.attr("data-output")).toBe("out1");
    expect(btn.attr("data-input")).toBe("in1");
    expect(btn.select("circle").empty()).toBe(false);
    expect(btn.select("path").empty()).toBe(false);
  });

  it("delete button uses dark/light background", () => {
    const svg1 = createSvgSelection();
    svg1.append("g").attr("id", "connections");
    svg1.append("g").attr("id", "coupling");
    const d1 = new N2Data();
    d1.isEditMode = true;
    d1.isDarkMode = true;
    d1.draw_connection(0, 0, 10, 10, svg1);
    expect(svg1.select(".connection-delete-button circle").attr("fill")).toBe(
      N2_DEFAULT_STYLE.deleteButton.darkBackground,
    );

    const svg2 = createSvgSelection();
    svg2.append("g").attr("id", "connections");
    svg2.append("g").attr("id", "coupling");
    const d2 = new N2Data();
    d2.isEditMode = true;
    d2.isDarkMode = false;
    d2.draw_connection(0, 0, 10, 10, svg2);
    expect(svg2.select(".connection-delete-button circle").attr("fill")).toBe(
      N2_DEFAULT_STYLE.deleteButton.lightBackground,
    );
  });
});
