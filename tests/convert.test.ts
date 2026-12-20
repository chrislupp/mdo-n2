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
import { convert } from "../src/convert";
import type { N2Input } from "../src/schema";

describe("convert", () => {
  it("builds flat elements", () => {
    const input: N2Input = {
      disciplines: [
        { id: "a", name: "A", type: "explicit", inputs: ["x"], outputs: ["y"] },
        { id: "b", name: "B", type: "explicit", inputs: ["y"], outputs: ["z"] },
      ],
    };

    const { data, warnings } = convert(input);
    expect(data.disciplines).toHaveLength(2);
    expect(data.disciplines[0].name).toBe("A");
    expect(data.disciplines[0].inputs).toEqual(["x"]);
    expect(data.disciplines[0].outputs).toEqual(["y"]);
    expect(warnings).toHaveLength(0);
  });

  it("builds nested elements with children", () => {
    const input: N2Input = {
      disciplines: [
        {
          id: "group",
          name: "Group",
          type: "group",
          disciplines: [
            { id: "child1", name: "Child 1", type: "explicit" },
            { id: "child2", name: "Child 2", type: "explicit" },
          ],
        },
      ],
    };

    const { data } = convert(input);
    expect(data.disciplines).toHaveLength(1);
    expect(data.disciplines[0].children).toHaveLength(2);
    expect(data.disciplines[0].children[0].name).toBe("Child 1");
  });

  it("injects nonlinear solver at start of children", () => {
    const input: N2Input = {
      disciplines: [
        {
          id: "part",
          name: "Partition",
          type: "partition",
          disciplines: [
            { id: "d1", name: "D1", type: "explicit" },
          ],
          solvers: {
            nonlinear: { name: "NonlinearBlockGS" },
          },
        },
      ],
    };

    const { data } = convert(input);
    const partition = data.disciplines[0];
    expect(partition.children).toHaveLength(2);
    expect(partition.children[0].name).toBe("NonlinearBlockGS");
    expect(partition.children[0].type).toBe("solver");
    expect(partition.children[1].name).toBe("D1");
  });

  it("injects both solvers in correct order", () => {
    const input: N2Input = {
      disciplines: [
        {
          id: "part",
          name: "Partition",
          type: "partition",
          disciplines: [
            { id: "d1", name: "D1", type: "explicit" },
          ],
          solvers: {
            nonlinear: { name: "NL Solver" },
            linear: { name: "L Solver" },
          },
        },
      ],
    };

    const { data } = convert(input);
    const partition = data.disciplines[0];
    expect(partition.children).toHaveLength(3);
    expect(partition.children[0].name).toBe("NL Solver");
    expect(partition.children[1].name).toBe("L Solver");
    expect(partition.children[2].name).toBe("D1");
  });

  it("resolves connections between elements", () => {
    const input: N2Input = {
      disciplines: [
        { id: "a", name: "A", type: "explicit", outputs: ["x"] },
        { id: "b", name: "B", type: "explicit", inputs: ["x"] },
      ],
      connections: [
        { source: "a.x", sink: "b.x" },
      ],
    };

    const { data, warnings } = convert(input);
    expect(warnings).toHaveLength(0);
    expect(data.disciplines[0].conn).toHaveLength(1);
    expect(data.disciplines[0].conn[0].targetElementId).toBe("b");
    expect(data.disciplines[0].conn[0].outputName).toBe("x");
    expect(data.disciplines[0].conn[0].inputName).toBe("x");
  });

  it("passes style through to N2Data", () => {
    const input: N2Input = {
      disciplines: [
        { id: "a", name: "A", type: "explicit" },
      ],
      style: { text: { fontSize: 16 } },
    };

    const { data } = convert(input);
    expect(data.style).toEqual({ text: { fontSize: 16 } });
  });
});
