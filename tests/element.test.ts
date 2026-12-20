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

import { describe, it, expect, beforeEach } from "vitest";
import { Connection, ConnectionValidator, N2Element } from "../src/element";
import { N2_DEFAULT_STYLE } from "../src/style";
import { makeElement } from "./setup";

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
});

// ---------------------------------------------------------------------------
// ConnectionValidator.validateConnection
// ---------------------------------------------------------------------------
describe("ConnectionValidator.validateConnection", () => {
  let src: N2Element;
  let tgt: N2Element;

  beforeEach(() => {
    src = makeElement("Src", "src", "explicit", { outputs: ["x"] });
    tgt = makeElement("Tgt", "tgt", "explicit", { inputs: ["x"] });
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
    const el = makeElement("E", "e", "explicit", { inputs: ["a"], outputs: ["b"] });
    const result = ConnectionValidator.validateElementInputsOutputs(el);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it("detects duplicate inputs", () => {
    const el = new N2Element("E", "e", "explicit");
    el.inputs.push("a", "a"); // bypass addInput guard
    const result = ConnectionValidator.validateElementInputsOutputs(el);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => /duplicate.*input/i.test(e))).toBe(true);
  });

  it("detects duplicate outputs", () => {
    const el = new N2Element("E", "e", "explicit");
    el.outputs.push("b", "b");
    const result = ConnectionValidator.validateElementInputsOutputs(el);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => /duplicate.*output/i.test(e))).toBe(true);
  });

  it("detects empty/whitespace input names", () => {
    const el = new N2Element("E", "e", "explicit");
    el.inputs.push("  ");
    const result = ConnectionValidator.validateElementInputsOutputs(el);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => /input.*empty/i.test(e))).toBe(true);
  });

  it("accumulates multiple errors", () => {
    const el = new N2Element("E", "e", "explicit");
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
    const el = new N2Element("Foo", "foo", "explicit");
    expect(el.name).toBe("Foo");
    expect(el.id).toBe("foo");
    expect(el.type).toBe("explicit");
  });

  it("initializes empty arrays", () => {
    const el = new N2Element("F", "f", "explicit");
    expect(el.inputs).toEqual([]);
    expect(el.outputs).toEqual([]);
    expect(el.children).toEqual([]);
    expect(el.conn).toEqual([]);
  });

  it("calculates width from text length, clamped to min/max", () => {
    const short = new N2Element("Hi", "a", "explicit");
    expect(short.width).toBeGreaterThanOrEqual(N2_DEFAULT_STYLE.dimensions.minWidth);

    const long = new N2Element("A".repeat(200), "b", "explicit");
    expect(long.width).toBeLessThanOrEqual(N2_DEFAULT_STYLE.dimensions.maxWidth);
  });

  it("sets height = fontSize + paddingVertical", () => {
    const el = new N2Element("X", "x", "explicit");
    expect(el.height).toBe(N2_DEFAULT_STYLE.text.fontSize + N2_DEFAULT_STYLE.dimensions.paddingVertical);
  });

  it("sets radius = cornerRadius", () => {
    const el = new N2Element("X", "x", "explicit");
    expect(el.radius).toBe(N2_DEFAULT_STYLE.dimensions.cornerRadius);
  });
});

// ---------------------------------------------------------------------------
// N2Element – IO management
// ---------------------------------------------------------------------------
describe("N2Element IO management", () => {
  let el: N2Element;

  beforeEach(() => {
    el = new N2Element("E", "e", "explicit");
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
});
