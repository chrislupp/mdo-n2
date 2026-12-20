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
  type = "explicit",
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

  const a = makeElement("Alpha", "alpha", "explicit", {
    outputs: ["x"],
  });
  const b = makeElement("Beta", "beta", "explicit", {
    inputs: ["x"],
  });
  a.addConnection("beta", "x", "x");

  data.disciplines.push(a, b);
  return data;
}
