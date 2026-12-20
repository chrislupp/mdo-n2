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
import {
  N2Data,
  N2Element,
  Connection,
  N2_DEFAULT_STYLE,
  layoutDiagram,
  estimateTextWidth,
  buildVisibilityMap,
  remapConnections,
  remapProcessSteps,
  isCollapsedContainer,
  validateInput,
  convert,
  exportSVG,
} from "../src/index";
import { createSvgSelection, makeElement } from "./setup";

/** Group with two connected children plus an outside discipline. */
function makeGroupedData(collapsed: boolean) {
  const data = new N2Data();

  const group = makeElement("Aero Group", "grp", "group");
  group.collapsed = collapsed;

  const a = makeElement("Alpha", "alpha", "explicit", { inputs: ["z"], outputs: ["x"] });
  const b = makeElement("Beta", "beta", "explicit", { inputs: ["x"], outputs: ["y"] });
  a.addConnection("beta", "x", "x"); // internal to the group
  group.children.push(a, b);

  const c = makeElement("Gamma", "gamma", "explicit", { inputs: ["y"], outputs: ["z"] });
  b.addConnection("gamma", "y", "y"); // crosses the boundary outward
  c.addConnection("alpha", "z", "z"); // crosses the boundary inward

  data.disciplines.push(group, c);
  return { data, group, a, b, c };
}

describe("isCollapsedContainer", () => {
  it("is true only for collapsed groups/partitions", () => {
    const g = makeElement("G", "g", "group");
    expect(isCollapsedContainer(g)).toBe(false);
    g.collapsed = true;
    expect(isCollapsedContainer(g)).toBe(true);

    const p = makeElement("P", "p", "partition");
    p.collapsed = true;
    expect(isCollapsedContainer(p)).toBe(true);

    const e = makeElement("E", "e", "explicit");
    e.collapsed = true;
    expect(isCollapsedContainer(e)).toBe(false);
  });
});

describe("layout with collapsed containers", () => {
  it("sizes a collapsed group like a leaf from its name", () => {
    const { data, group } = makeGroupedData(true);
    layoutDiagram(data.disciplines, 0, 0, N2_DEFAULT_STYLE);

    const s = N2_DEFAULT_STYLE;
    expect(group.height).toBe(s.text.fontSize + s.dimensions.paddingVertical);
    expect(group.width).toBe(estimateTextWidth(group.name, s));
  });

  it("shifts following siblings up to the collapsed cell edge", () => {
    const { data, group, c } = makeGroupedData(true);
    layoutDiagram(data.disciplines, 0, 0, N2_DEFAULT_STYLE);

    expect(c.x).toBe(group.width);
    expect(c.y).toBe(group.height);
  });

  it("resets a stale children-sum width when collapsing after an expanded layout", () => {
    const { data, group } = makeGroupedData(false);
    layoutDiagram(data.disciplines, 0, 0, N2_DEFAULT_STYLE);
    const expandedWidth = group.width;

    group.collapsed = true;
    layoutDiagram(data.disciplines, 0, 0, N2_DEFAULT_STYLE);

    expect(group.width).toBeLessThan(expandedWidth);
    expect(group.width).toBe(estimateTextWidth(group.name, N2_DEFAULT_STYLE));
  });

  it("gives an empty collapsed group the minimum leaf size", () => {
    const g = makeElement("G", "g", "group");
    g.collapsed = true;
    layoutDiagram([g], 0, 0, N2_DEFAULT_STYLE);
    expect(g.width).toBeGreaterThanOrEqual(N2_DEFAULT_STYLE.dimensions.minWidth);
    expect(g.height).toBe(N2_DEFAULT_STYLE.text.fontSize + N2_DEFAULT_STYLE.dimensions.paddingVertical);
  });
});

describe("buildVisibilityMap", () => {
  it("maps visible elements to themselves", () => {
    const { data } = makeGroupedData(false);
    const vis = buildVisibilityMap(data.disciplines);
    expect(vis.get("grp")).toBe("grp");
    expect(vis.get("alpha")).toBe("alpha");
    expect(vis.get("gamma")).toBe("gamma");
  });

  it("maps hidden descendants to the collapsed ancestor", () => {
    const { data } = makeGroupedData(true);
    const vis = buildVisibilityMap(data.disciplines);
    expect(vis.get("grp")).toBe("grp");
    expect(vis.get("alpha")).toBe("grp");
    expect(vis.get("beta")).toBe("grp");
    expect(vis.get("gamma")).toBe("gamma");
  });

  it("outer collapsed group wins over a nested collapsed group", () => {
    const outer = makeElement("Outer", "outer", "group");
    outer.collapsed = true;
    const inner = makeElement("Inner", "inner", "group");
    inner.collapsed = true;
    const leaf = makeElement("Leaf", "leaf");
    inner.children.push(leaf);
    outer.children.push(inner);

    const vis = buildVisibilityMap([outer]);
    expect(vis.get("outer")).toBe("outer");
    expect(vis.get("inner")).toBe("outer");
    expect(vis.get("leaf")).toBe("outer");
  });
});

describe("remapConnections", () => {
  it("passes untouched connections through unchanged", () => {
    const { data, b } = makeGroupedData(false);
    const vis = buildVisibilityMap(data.disciplines);
    const conns = [b.conn[0]];
    const out = remapConnections(conns, vis);
    expect(out).toHaveLength(1);
    expect(out[0]).toBe(conns[0]);
  });

  it("drops connections fully inside a collapsed group and reroutes boundary crossings", () => {
    const { data, a, b, c } = makeGroupedData(true);
    const vis = buildVisibilityMap(data.disciplines);
    const out = remapConnections([...a.conn, ...b.conn, ...c.conn], vis);

    // internal alpha→beta dropped; beta→gamma becomes grp→gamma; gamma→alpha becomes gamma→grp
    expect(out).toHaveLength(2);
    expect(out.map((cn) => `${cn.sourceElementId}->${cn.targetElementId}`).sort()).toEqual([
      "gamma->grp",
      "grp->gamma",
    ]);
  });

  it("deduplicates rerouted connections per visible pair", () => {
    const { data, b, c } = makeGroupedData(true);
    b.addConnection("gamma", "y2", "y2");
    const vis = buildVisibilityMap(data.disciplines);
    const out = remapConnections([...b.conn, ...c.conn], vis);
    expect(out.filter((cn) => cn.sourceElementId === "grp")).toHaveLength(1);
  });
});

describe("remapProcessSteps", () => {
  it("maps steps and collapses consecutive duplicates", () => {
    const { data } = makeGroupedData(true);
    const vis = buildVisibilityMap(data.disciplines);
    expect(remapProcessSteps(["alpha", "beta", "gamma", "alpha"], vis)).toEqual([
      "grp",
      "gamma",
      "grp",
    ]);
  });

  it("passes unknown ids through", () => {
    expect(remapProcessSteps(["missing"], new Map())).toEqual(["missing"]);
  });
});

describe("createDiagram with collapsed group", () => {
  it("does not render hidden children and reroutes connections to the group cell", () => {
    const { data } = makeGroupedData(true);
    const svg = createSvgSelection();
    data.createDiagram(0, 0, svg);

    expect(svg.select("rect#alpha").empty()).toBe(true);
    expect(svg.select("rect#beta").empty()).toBe(true);
    expect(svg.select("rect#grp").empty()).toBe(false);

    // internal alpha→beta gone; grp↔gamma remain
    expect(svg.select("#connections").selectAll("polyline").size()).toBe(2);
  });

  it("renders everything when expanded", () => {
    const { data } = makeGroupedData(false);
    const svg = createSvgSelection();
    data.createDiagram(0, 0, svg);

    expect(svg.select("rect#alpha").empty()).toBe(false);
    expect(svg.select("#connections").selectAll("polyline").size()).toBe(3);
  });

  it("renders a label on the collapsed cell", () => {
    const { data } = makeGroupedData(true);
    const svg = createSvgSelection();
    data.createDiagram(0, 0, svg);

    const texts: string[] = [];
    svg.selectAll("text.element-text").each(function () {
      texts.push((this as SVGTextElement).textContent ?? "");
    });
    expect(texts).toContain("Aero Group");
  });

  it("keeps the dashed stroke on a collapsed partition", () => {
    const data = new N2Data();
    const p = makeElement("Part", "part", "partition");
    p.collapsed = true;
    p.children.push(makeElement("Alpha", "alpha"));
    data.disciplines.push(p);

    const svg = createSvgSelection();
    data.createDiagram(0, 0, svg);
    expect(svg.select("rect#part").style("stroke-dasharray")).not.toBe("");
  });

  it("remaps process steps through collapsed groups", () => {
    const { data } = makeGroupedData(true);
    data.addProcess(["alpha", "beta", "gamma"]);
    const svg = createSvgSelection();
    data.createDiagram(0, 0, svg);

    // remapped to [grp, gamma] → a single segment path renders
    expect(svg.select("#processes").selectAll("path.process-line, polyline, path").size()).toBeGreaterThan(0);
  });
});

describe("findElementAt with collapsed group", () => {
  it("returns the group, never a hidden child", () => {
    const { data, group } = makeGroupedData(true);
    const svg = createSvgSelection();
    data.createDiagram(0, 0, svg);

    const hit = data.findElementAt(group.x + 1, group.y + 1);
    expect(hit?.id).toBe("grp");
  });
});

describe("schema/convert round-trip", () => {
  it("validates and converts the collapsed flag", () => {
    const input = {
      disciplines: [
        {
          id: "grp",
          name: "G",
          type: "group" as const,
          collapsed: true,
          disciplines: [{ id: "a", name: "A", type: "explicit" as const }],
        },
      ],
    };
    expect(validateInput(input).valid).toBe(true);

    const { data } = convert(input);
    expect(data.disciplines[0].collapsed).toBe(true);
  });

  it("rejects a non-boolean collapsed value", () => {
    const res = validateInput({
      disciplines: [{ id: "g", name: "G", type: "group", collapsed: "yes" }],
    });
    expect(res.valid).toBe(false);
    expect(res.errors.join(" ")).toContain("'collapsed' must be a boolean");
  });
});

describe("exportSVG with collapsed group", () => {
  it("bounds the canvas by visible elements only", () => {
    const { data } = makeGroupedData(false);
    const expanded = exportSVG(data);
    const expandedWidth = Number(/width="(\d+(?:\.\d+)?)"/.exec(expanded)?.[1]);

    data.disciplines[0].collapsed = true;
    const collapsed = exportSVG(data);
    const collapsedWidth = Number(/width="(\d+(?:\.\d+)?)"/.exec(collapsed)?.[1]);

    expect(collapsedWidth).toBeLessThan(expandedWidth);
  });
});
