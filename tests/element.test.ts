import { describe, it, expect, beforeEach } from "vitest";
import { Connection, ConnectionValidator, N2Element } from "../src/element";
import { N2_DEFAULT_STYLE } from "../src/style";
import { createSvgSelection, makeElement } from "./setup";

// ---------------------------------------------------------------------------
// Connection
// ---------------------------------------------------------------------------
describe("Connection", () => {
  it("stores all constructor fields", () => {
    const c = new Connection("src", "tgt", "out", "in");
    expect(c.sourceElementId).toBe("src");
    expect(c.targetElementId).toBe("tgt");
    expect(c.outputName).toBe("out");
    expect(c.inputName).toBe("in");
  });

  it("exposes legacy id1/id2 getters", () => {
    const c = new Connection("src", "tgt", "out", "in");
    expect(c.id1).toBe("src");
    expect(c.id2).toBe("tgt");
  });
});

// ---------------------------------------------------------------------------
// ConnectionValidator.validateConnection
// ---------------------------------------------------------------------------
describe("ConnectionValidator.validateConnection", () => {
  let src: N2Element;
  let tgt: N2Element;

  beforeEach(() => {
    src = makeElement("Src", "src", "discipline", { outputs: ["x"] });
    tgt = makeElement("Tgt", "tgt", "discipline", { inputs: ["x"] });
  });

  it("returns valid for a correct connection", () => {
    expect(ConnectionValidator.validateConnection(src, tgt, "x", "x")).toEqual({ valid: true });
  });

  it("rejects when source lacks the output", () => {
    const result = ConnectionValidator.validateConnection(src, tgt, "missing", "x");
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Output");
  });

  it("rejects when target lacks the input", () => {
    const result = ConnectionValidator.validateConnection(src, tgt, "x", "missing");
    expect(result.valid).toBe(false);
    expect(result.error).toContain("Input");
  });

  it("rejects duplicate connections", () => {
    src.addConnection("tgt", "x", "x");
    const result = ConnectionValidator.validateConnection(src, tgt, "x", "x");
    expect(result.valid).toBe(false);
    expect(result.error).toContain("already exists");
  });

  it("rejects self-connections", () => {
    src.addInput("x");
    const result = ConnectionValidator.validateConnection(src, src, "x", "x");
    expect(result.valid).toBe(false);
    expect(result.error).toContain("itself");
  });
});

// ---------------------------------------------------------------------------
// ConnectionValidator.validateElementInputsOutputs
// ---------------------------------------------------------------------------
describe("ConnectionValidator.validateElementInputsOutputs", () => {
  it("returns valid for a well-formed element", () => {
    const el = makeElement("E", "e", "discipline", { inputs: ["a"], outputs: ["b"] });
    const result = ConnectionValidator.validateElementInputsOutputs(el);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("detects duplicate inputs", () => {
    const el = new N2Element("E", "e", "discipline");
    el.inputs.push("a", "a"); // bypass addInput guard
    const result = ConnectionValidator.validateElementInputsOutputs(el);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => /duplicate.*input/i.test(e))).toBe(true);
  });

  it("detects duplicate outputs", () => {
    const el = new N2Element("E", "e", "discipline");
    el.outputs.push("b", "b");
    const result = ConnectionValidator.validateElementInputsOutputs(el);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => /duplicate.*output/i.test(e))).toBe(true);
  });

  it("detects empty/whitespace input names", () => {
    const el = new N2Element("E", "e", "discipline");
    el.inputs.push("  ");
    const result = ConnectionValidator.validateElementInputsOutputs(el);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => /input.*empty/i.test(e))).toBe(true);
  });

  it("accumulates multiple errors", () => {
    const el = new N2Element("E", "e", "discipline");
    el.inputs.push("a", "a", " ");
    el.outputs.push("b", "b");
    const result = ConnectionValidator.validateElementInputsOutputs(el);
    expect(result.errors.length).toBeGreaterThanOrEqual(3);
  });
});

// ---------------------------------------------------------------------------
// N2Element – constructor
// ---------------------------------------------------------------------------
describe("N2Element constructor", () => {
  it("assigns name, id, and type", () => {
    const el = new N2Element("Foo", "foo", "discipline");
    expect(el.name).toBe("Foo");
    expect(el.id).toBe("foo");
    expect(el.type).toBe("discipline");
  });

  it("initializes empty arrays", () => {
    const el = new N2Element("F", "f", "discipline");
    expect(el.inputs).toEqual([]);
    expect(el.outputs).toEqual([]);
    expect(el.children).toEqual([]);
    expect(el.conn).toEqual([]);
  });

  it("calculates width from text length, clamped to min/max", () => {
    const short = new N2Element("Hi", "a", "discipline");
    expect(short.width).toBeGreaterThanOrEqual(N2_DEFAULT_STYLE.dimensions.minWidth);

    const long = new N2Element("A".repeat(200), "b", "discipline");
    expect(long.width).toBeLessThanOrEqual(N2_DEFAULT_STYLE.dimensions.maxWidth);
  });

  it("sets height = fontSize + paddingVertical", () => {
    const el = new N2Element("X", "x", "discipline");
    expect(el.height).toBe(N2_DEFAULT_STYLE.text.fontSize + N2_DEFAULT_STYLE.dimensions.paddingVertical);
  });

  it("sets radius = cornerRadius", () => {
    const el = new N2Element("X", "x", "discipline");
    expect(el.radius).toBe(N2_DEFAULT_STYLE.dimensions.cornerRadius);
  });
});

// ---------------------------------------------------------------------------
// N2Element – IO management
// ---------------------------------------------------------------------------
describe("N2Element IO management", () => {
  let el: N2Element;

  beforeEach(() => {
    el = new N2Element("E", "e", "discipline");
  });

  it("addInput adds unique trimmed names", () => {
    expect(el.addInput("  alpha  ")).toBe(true);
    expect(el.inputs).toContain("alpha");
  });

  it("addInput rejects duplicates", () => {
    el.addInput("a");
    expect(el.addInput("a")).toBe(false);
  });

  it("addInput rejects empty strings", () => {
    expect(el.addInput("")).toBe(false);
    expect(el.addInput("  ")).toBe(false);
  });

  it("addOutput adds unique trimmed names", () => {
    expect(el.addOutput(" beta ")).toBe(true);
    expect(el.outputs).toContain("beta");
  });

  it("addOutput rejects duplicates", () => {
    el.addOutput("b");
    expect(el.addOutput("b")).toBe(false);
  });

  it("removeInput removes and cascade-deletes connections", () => {
    el.addInput("x");
    el.conn.push(new Connection("other", "e", "out", "x"));
    expect(el.removeInput("x")).toBe(true);
    expect(el.inputs).not.toContain("x");
    expect(el.conn).toHaveLength(0);
  });

  it("removeOutput removes and cascade-deletes connections", () => {
    el.addOutput("y");
    el.conn.push(new Connection("e", "other", "y", "in"));
    expect(el.removeOutput("y")).toBe(true);
    expect(el.outputs).not.toContain("y");
    expect(el.conn).toHaveLength(0);
  });

  it("addConnection adds new and prevents duplicates", () => {
    expect(el.addConnection("tgt", "out", "in")).toBe(true);
    expect(el.addConnection("tgt", "out", "in")).toBe(false);
    expect(el.conn).toHaveLength(1);
  });

  it("removeConnection removes matching and returns false if not found", () => {
    el.addConnection("tgt", "out", "in");
    expect(el.removeConnection("tgt", "out", "in")).toBe(true);
    expect(el.removeConnection("tgt", "out", "in")).toBe(false);
  });

  it("add_connection (legacy) uses placeholder port names", () => {
    el.add_connection("a", "b");
    expect(el.conn).toHaveLength(1);
    expect(el.conn[0].outputName).toBe("output");
    expect(el.conn[0].inputName).toBe("input");
  });
});

// ---------------------------------------------------------------------------
// N2Element.draw – DOM tests
// ---------------------------------------------------------------------------
describe("N2Element.draw", () => {
  it("appends <g> with <rect> and <text> for disciplines", () => {
    const svg = createSvgSelection();
    const el = makeElement("Disc", "disc", "discipline");
    el.draw(svg);

    const g = svg.select("g.element-group");
    expect(g.empty()).toBe(false);
    expect(g.select("rect").empty()).toBe(false);
    expect(g.select("text").text()).toBe("Disc");
  });

  it("stroke color varies by type", () => {
    for (const type of ["discipline", "optimizer", "solver", "partition"] as const) {
      const svg = createSvgSelection();
      const el = makeElement("T", `t-${type}`, type);
      // partition/group need children to have non-zero dimensions
      if (type === "partition") {
        el.children.push(makeElement("C", `c-${type}`, "discipline"));
      }
      el.draw(svg);
      const stroke = svg.select("rect").style("stroke");
      expect(stroke).toBe(N2_DEFAULT_STYLE.elements[type].strokeColor);
    }
  });

  it("fill color varies by mode", () => {
    // light mode (default)
    const svgLight = createSvgSelection();
    const light = makeElement("L", "l", "discipline");
    light.draw(svgLight);
    expect(svgLight.select("rect").style("fill")).toBe(N2_DEFAULT_STYLE.fill.lightMode);

    // dark mode
    const svgDark = createSvgSelection();
    const dark = makeElement("D", "d", "discipline");
    dark.isDarkMode = true;
    dark.draw(svgDark);
    expect(svgDark.select("rect").style("fill")).toBe(N2_DEFAULT_STYLE.fill.darkMode);

    // export mode
    const svgExport = createSvgSelection();
    const exp = makeElement("E", "e", "discipline");
    exp.isExportMode = true;
    exp.draw(svgExport);
    expect(svgExport.select("rect").style("fill")).toBe(N2_DEFAULT_STYLE.fill.exportMode);
  });

  it("partition gets dash pattern", () => {
    const svg = createSvgSelection();
    const el = makeElement("P", "p", "partition");
    el.children.push(makeElement("C", "c", "discipline"));
    el.draw(svg);
    expect(svg.select("rect").style("stroke-dasharray")).toBe(N2_DEFAULT_STYLE.dimensions.partitionDashPattern);
  });

  it("group/partition: no text, dimensions from children", () => {
    const svg = createSvgSelection();
    const child = makeElement("C", "c", "discipline");
    const group = makeElement("G", "grp", "group");
    group.children.push(child);
    group.draw(svg);
    expect(svg.select("text").empty()).toBe(true);
    expect(group.width).toBe(child.width);
    expect(group.height).toBe(child.height);
  });

  it("optimizer/solver: radius = height/2", () => {
    const svg = createSvgSelection();
    const opt = makeElement("O", "opt", "optimizer");
    opt.draw(svg);
    expect(opt.radius).toBe(opt.height / 2);
  });

  it("nothing rendered when width or height is 0", () => {
    const svg = createSvgSelection();
    const el = makeElement("Z", "z", "group");
    // group with no children → width=0, height=0
    el.draw(svg);
    expect(svg.select("g.element-group").empty()).toBe(true);
  });
});
