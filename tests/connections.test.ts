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

import { describe, it, expect } from "vitest";
import { N2Element } from "../src/element";
import { parseDottedPath, resolveConnections } from "../src/connections";

describe("parseDottedPath", () => {
  it("parses a simple 2-segment path", () => {
    expect(parseDottedPath("element.variable")).toEqual({
      elementId: "element",
      variableName: "variable",
    });
  });

  it("parses a 3-segment path (group.element.variable)", () => {
    expect(parseDottedPath("group.element.variable")).toEqual({
      elementId: "element",
      variableName: "variable",
    });
  });

  it("parses a deeply nested path", () => {
    expect(parseDottedPath("a.b.c.d")).toEqual({
      elementId: "c",
      variableName: "d",
    });
  });

  it("throws for single segment", () => {
    expect(() => parseDottedPath("solo")).toThrow("at least 2 segments");
  });
});

describe("resolveConnections", () => {
  it("wires a simple connection", () => {
    const src = new N2Element("Source", "src", "explicit");
    src.addOutput("x");
    const tgt = new N2Element("Target", "tgt", "explicit");
    tgt.addInput("x");

    const index = new Map([
      ["src", src],
      ["tgt", tgt],
    ]);

    const warnings = resolveConnections(
      [{ source: "src.x", sink: "tgt.x" }],
      index
    );

    expect(warnings).toHaveLength(0);
    expect(src.conn).toHaveLength(1);
    expect(src.conn[0].targetElementId).toBe("tgt");
  });

  it("wires multiple sinks", () => {
    const src = new N2Element("Source", "src", "explicit");
    src.addOutput("x");
    const tgt1 = new N2Element("T1", "t1", "explicit");
    tgt1.addInput("x");
    const tgt2 = new N2Element("T2", "t2", "explicit");
    tgt2.addInput("x");

    const index = new Map([
      ["src", src],
      ["t1", tgt1],
      ["t2", tgt2],
    ]);

    const warnings = resolveConnections(
      [{ source: "src.x", sink: ["t1.x", "t2.x"] }],
      index
    );

    expect(warnings).toHaveLength(0);
    expect(src.conn).toHaveLength(2);
  });

  it("auto-adds missing outputs with warning", () => {
    const src = new N2Element("Source", "src", "explicit");
    const tgt = new N2Element("Target", "tgt", "explicit");
    tgt.addInput("y");

    const index = new Map([
      ["src", src],
      ["tgt", tgt],
    ]);

    const warnings = resolveConnections(
      [{ source: "src.y", sink: "tgt.y" }],
      index
    );

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("Auto-added output");
    expect(src.outputs).toContain("y");
  });

  it("auto-adds missing inputs with warning", () => {
    const src = new N2Element("Source", "src", "explicit");
    src.addOutput("z");
    const tgt = new N2Element("Target", "tgt", "explicit");

    const index = new Map([
      ["src", src],
      ["tgt", tgt],
    ]);

    const warnings = resolveConnections(
      [{ source: "src.z", sink: "tgt.z" }],
      index
    );

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("Auto-added input");
    expect(tgt.inputs).toContain("z");
  });

  it("warns about missing source element", () => {
    const index = new Map<string, N2Element>();
    const warnings = resolveConnections(
      [{ source: "missing.x", sink: "also_missing.x" }],
      index
    );

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("Source element 'missing' not found");
  });

  it("warns about missing target element", () => {
    const src = new N2Element("Source", "src", "explicit");
    src.addOutput("x");

    const index = new Map([["src", src]]);
    const warnings = resolveConnections(
      [{ source: "src.x", sink: "missing.x" }],
      index
    );

    expect(warnings).toHaveLength(1);
    expect(warnings[0]).toContain("Target element 'missing' not found");
  });
});
