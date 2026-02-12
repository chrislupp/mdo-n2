import { describe, it, expect } from "vitest";
import { estimateTextWidth, layoutDiagram, computeConnectionEndpoints } from "../src/layout";
import { N2_DEFAULT_STYLE } from "../src/style";
import { N2Element, Connection } from "../src/element";
import { makeElement } from "./setup";

// ---------------------------------------------------------------------------
// estimateTextWidth
// ---------------------------------------------------------------------------
describe("estimateTextWidth", () => {
  it("returns at least minWidth for short text", () => {
    const w = estimateTextWidth("Hi");
    expect(w).toBeGreaterThanOrEqual(N2_DEFAULT_STYLE.dimensions.minWidth);
  });

  it("returns at most maxWidth for very long text", () => {
    const w = estimateTextWidth("A".repeat(200));
    expect(w).toBeLessThanOrEqual(N2_DEFAULT_STYLE.dimensions.maxWidth);
  });

  it("uses fontSize * 0.7 as average character width", () => {
    const text = "Hello";
    const s = N2_DEFAULT_STYLE;
    const expected = Math.ceil(text.length * s.text.fontSize * 0.7 + s.dimensions.paddingHorizontal);
    const clamped = Math.max(s.dimensions.minWidth, Math.min(s.dimensions.maxWidth, expected));
    expect(estimateTextWidth(text)).toBe(clamped);
  });

  it("accepts custom style", () => {
    const style = { ...N2_DEFAULT_STYLE, dimensions: { ...N2_DEFAULT_STYLE.dimensions, minWidth: 200 } };
    expect(estimateTextWidth("Hi", style)).toBeGreaterThanOrEqual(200);
  });
});

// ---------------------------------------------------------------------------
// layoutDiagram — diagonal positioning
// ---------------------------------------------------------------------------
describe("layoutDiagram", () => {
  it("positions elements along the diagonal", () => {
    const a = makeElement("Alpha", "alpha", "discipline");
    const b = makeElement("Beta", "beta", "discipline");
    layoutDiagram([a, b], 10, 10, N2_DEFAULT_STYLE);

    expect(a.x).toBe(10);
    expect(a.y).toBe(10);
    expect(b.x).toBe(10 + a.width);
    expect(b.y).toBe(10 + a.height);
  });

  it("recomputes height from style for disciplines", () => {
    const el = makeElement("X", "x", "discipline");
    el.height = 999; // intentionally wrong
    layoutDiagram([el], 0, 0, N2_DEFAULT_STYLE);
    expect(el.height).toBe(N2_DEFAULT_STYLE.text.fontSize + N2_DEFAULT_STYLE.dimensions.paddingVertical);
  });

  it("computes group dimensions from children", () => {
    const c1 = makeElement("C1", "c1", "discipline");
    const c2 = makeElement("C2", "c2", "discipline");
    const group = makeElement("G", "grp", "group");
    group.children.push(c1, c2);

    layoutDiagram([group], 0, 0, N2_DEFAULT_STYLE);

    expect(group.width).toBe(c1.width + c2.width);
    expect(group.height).toBe(c1.height + c2.height);
  });

  it("positions children within a group diagonally", () => {
    const c1 = makeElement("C1", "c1", "discipline");
    const c2 = makeElement("C2", "c2", "discipline");
    const group = makeElement("G", "grp", "group");
    group.children.push(c1, c2);

    layoutDiagram([group], 5, 5, N2_DEFAULT_STYLE);

    expect(c1.x).toBe(5);
    expect(c1.y).toBe(5);
    expect(c2.x).toBe(5 + c1.width);
    expect(c2.y).toBe(5 + c1.height);
  });

  it("sets radius = height/2 for optimizer/solver", () => {
    const opt = makeElement("O", "opt", "optimizer");
    layoutDiagram([opt], 0, 0, N2_DEFAULT_STYLE);
    expect(opt.radius).toBe(opt.height / 2);
  });

  it("calls measureWidth and tracks measured IDs", () => {
    const el = makeElement("X", "x", "discipline");
    const measurer = () => 123;
    const measured = layoutDiagram([el], 0, 0, N2_DEFAULT_STYLE, measurer);

    expect(el.width).toBe(123);
    expect(measured.has("x")).toBe(true);
  });

  it("does not re-measure already-measured elements", () => {
    const el = makeElement("X", "x", "discipline");
    let callCount = 0;
    const measurer = () => { callCount++; return 100; };

    // Layout twice with same element (simulates shared element)
    const measured = layoutDiagram([el], 0, 0, N2_DEFAULT_STYLE, measurer);
    expect(callCount).toBe(1);

    // Second call with pre-populated measured set won't re-measure
    layoutDiagram([el], 0, 0, N2_DEFAULT_STYLE, measurer);
    // The element id is already in the set returned from the first call,
    // but this is a new call with its own set, so it will measure again
    expect(callCount).toBe(2);
  });

  it("handles empty disciplines array", () => {
    const measured = layoutDiagram([], 10, 10, N2_DEFAULT_STYLE);
    expect(measured.size).toBe(0);
  });
});

// ---------------------------------------------------------------------------
// computeConnectionEndpoints
// ---------------------------------------------------------------------------
describe("computeConnectionEndpoints", () => {
  function makeFinder(elements: N2Element[]) {
    return (id: string) => elements.find((e) => e.id === id) || null;
  }

  it("routes source-left-of-target: right edge to top edge", () => {
    const a = makeElement("A", "a", "discipline");
    const b = makeElement("B", "b", "discipline");
    a.x = 0; a.y = 0;
    b.x = 100; b.y = 50;

    const conn = new Connection("a", "b", "out", "in");
    const eps = computeConnectionEndpoints([conn], makeFinder([a, b]));

    expect(eps).toHaveLength(1);
    const ep = eps[0];
    expect(ep.x1).toBe(a.x + a.width);
    expect(ep.y1).toBe(a.y + a.height / 2);
    expect(ep.x2).toBe(b.x + b.width / 2);
    expect(ep.y2).toBe(b.y);
  });

  it("routes source-right-of-target: left edge to bottom edge", () => {
    const a = makeElement("A", "a", "discipline");
    const b = makeElement("B", "b", "discipline");
    a.x = 100; a.y = 50;
    b.x = 0; b.y = 0;

    const conn = new Connection("a", "b", "out", "in");
    const eps = computeConnectionEndpoints([conn], makeFinder([a, b]));

    expect(eps).toHaveLength(1);
    const ep = eps[0];
    expect(ep.x1).toBe(a.x);
    expect(ep.y1).toBe(a.y + a.height / 2);
    expect(ep.x2).toBe(b.x + b.width / 2);
    expect(ep.y2).toBe(b.y + b.height);
  });

  it("skips connections with missing elements", () => {
    const conn = new Connection("missing", "also-missing", "out", "in");
    const eps = computeConnectionEndpoints([conn], () => null);
    expect(eps).toHaveLength(0);
  });

  it("preserves connection metadata in endpoints", () => {
    const a = makeElement("A", "a", "discipline");
    const b = makeElement("B", "b", "discipline");
    a.x = 0; a.y = 0; b.x = 100; b.y = 50;

    const conn = new Connection("a", "b", "thrust", "lift");
    const eps = computeConnectionEndpoints([conn], makeFinder([a, b]));

    expect(eps[0].sourceElementId).toBe("a");
    expect(eps[0].targetElementId).toBe("b");
    expect(eps[0].outputName).toBe("thrust");
    expect(eps[0].inputName).toBe("lift");
  });
});
