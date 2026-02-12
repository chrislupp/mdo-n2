import * as d3 from "d3";
import { N2Data, N2Element } from "../src/index";

/** Create a d3 selection wrapping a fresh detached `<svg>` element. */
export function createSvgSelection() {
  return d3.create("svg");
}

/** Shorthand for creating an N2Element with optional inputs/outputs. */
export function makeElement(
  name: string,
  id: string,
  type = "discipline",
  opts?: { inputs?: string[]; outputs?: string[] },
): N2Element {
  const el = new N2Element(name, id, type);
  for (const i of opts?.inputs ?? []) el.addInput(i);
  for (const o of opts?.outputs ?? []) el.addOutput(o);
  return el;
}

/** Build a minimal N2Data with two connected disciplines. */
export function makeN2Data() {
  const data = new N2Data();

  const a = makeElement("Alpha", "alpha", "discipline", {
    outputs: ["x"],
  });
  const b = makeElement("Beta", "beta", "discipline", {
    inputs: ["x"],
  });
  a.addConnection("beta", "x", "x");

  data.disciplines.push(a, b);
  return data;
}
