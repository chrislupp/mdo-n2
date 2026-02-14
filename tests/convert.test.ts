import { describe, it, expect } from "vitest";
import { convert } from "../src/convert";
import type { N2Input } from "../src/schema";

describe("convert", () => {
  it("builds flat elements", () => {
    const input: N2Input = {
      disciplines: [
        { id: "a", name: "A", type: "discipline", inputs: ["x"], outputs: ["y"] },
        { id: "b", name: "B", type: "discipline", inputs: ["y"], outputs: ["z"] },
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
            { id: "child1", name: "Child 1", type: "discipline" },
            { id: "child2", name: "Child 2", type: "discipline" },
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
            { id: "d1", name: "D1", type: "discipline" },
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
            { id: "d1", name: "D1", type: "discipline" },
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
        { id: "a", name: "A", type: "discipline", outputs: ["x"] },
        { id: "b", name: "B", type: "discipline", inputs: ["x"] },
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
        { id: "a", name: "A", type: "discipline" },
      ],
      style: { text: { fontSize: 16 } },
    };

    const { data } = convert(input);
    expect(data.style).toEqual({ text: { fontSize: 16 } });
  });
});
