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

import { JSDOM } from "jsdom";

// Set up a minimal DOM before importing d3/the library
const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>");
globalThis.document = dom.window.document as any;
globalThis.XMLSerializer = dom.window.XMLSerializer as any;

import { N2Data, N2Element, exportSVG } from "../src/index";
import { writeFileSync } from "fs";

// Recreate the pyXDSM kitchen_sink example
// Source: https://github.com/mdolab/pyXDSM/blob/main/examples/kitchen_sink.py
const data = new N2Data();
data.style = { text: { fontFamily: "Arial" } };

// Systems (pyXDSM types mapped to mdo-n2 types)
const opt = new N2Element("Optimizer", "opt", "driver");          // OPT
const doe = new N2Element("DOE", "doe", "driver");                // DOE
const mda = new N2Element("Newton", "mda", "solver");             // SOLVER
const d1 = new N2Element("D1", "d1", "explicit");                 // FUNC
const d2 = new N2Element("D2", "d2", "implicit");                 // IFUNC
const d3 = new N2Element("D3", "d3", "implicit");                 // IFUNC
const subopt = new N2Element("SubOpt", "subopt", "driver");       // SUBOPT
const g1 = new N2Element("G1", "g1", "explicit");                 // GROUP
const g2 = new N2Element("G2", "g2", "implicit");                 // IGROUP
const mm = new N2Element("MM", "mm", "explicit");                 // METAMODEL
const F = new N2Element("F", "F", "explicit");                    // FUNC
const H = new N2Element("H", "H", "explicit");                    // FUNC

// Inputs/outputs for disciplines (driver/solver ports auto-populated)
d1.addInput("x,z,y2"); d1.addOutput("R(y1)");
d2.addInput("z,y1"); d2.addOutput("R(y2)");
d3.addInput("z,y1"); d3.addOutput("y3");
g1.addInput("y3"); g1.addInput("z2");
g2.addInput("z"); g2.addInput("z2");
mm.addInput("z2"); mm.addOutput("f");
F.addInput("x,z"); F.addInput("y1,y2"); F.addInput("f"); F.addOutput("f");
H.addInput("y1,y2"); H.addOutput("h");

// Connections — one per pyXDSM x.connect() unique (source, target) pair
// x.connect("opt", "D1", ["x", "z", "y_2"])
opt.addConnection("d1", "x,z,y2", "x,z,y2");
// x.connect("opt", "D2", ["z", "y_1"])
opt.addConnection("d2", "z,y1", "z,y1");
// x.connect("opt", "D3", "z, y_1")
opt.addConnection("d3", "z,y1", "z,y1");
// x.connect("opt", "subopt", "z, y_1")
opt.addConnection("subopt", "z,y1", "z,y1");
// x.connect("opt", "G2", "z")
opt.addConnection("g2", "z", "z");
// x.connect("opt", "F", "x, z") + x.connect("opt", "F", "y_1, y_2")
opt.addConnection("F", "x,z", "x,z");
opt.addConnection("F", "y1,y2", "y1,y2");
// x.connect("opt", "H", "y_1, y_2")
opt.addConnection("H", "y1,y2", "y1,y2");

// x.connect("D3", "G1", "y_3")
d3.addConnection("g1", "y3", "y3");

// x.connect("subopt", "G1", "z_2")
subopt.addConnection("g1", "z2", "z2");
// x.connect("subopt", "G2", "z_2")
subopt.addConnection("g2", "z2", "z2");
// x.connect("subopt", "MM", "z_2")
subopt.addConnection("mm", "z2", "z2");
// x.connect("subopt", "F", "f")
subopt.addConnection("F", "f", "f");

// x.connect("MM", "subopt", "f")
mm.addConnection("subopt", "f", "f");

// x.connect("D1", "opt", r"\mathcal{R}(y_1)")
d1.addConnection("opt", "R(y1)", "R(y1)");
// x.connect("D2", "opt", r"\mathcal{R}(y_2)")
d2.addConnection("opt", "R(y2)", "R(y2)");
// x.connect("F", "opt", "f")
F.addConnection("opt", "f", "f");
// x.connect("H", "opt", "h")
H.addConnection("opt", "h", "h");

data.disciplines.push(opt, doe, mda, d1, d2, d3, subopt, g1, g2, mm, F, H);

// x.add_process(["opt", "DOE", "MDA", "D1", "D2", "subopt", ...], arrow=True)
// Note: D3 is NOT in the process chain (matches pyXDSM exactly)
data.addProcess([
    "opt", "doe", "mda", "d1", "d2", "subopt", "g1", "g2", "mm", "F", "H", "opt",
]);

// External inputs/outputs (x.add_input, x.add_output) are not yet supported

// Export to SVG
const svg = exportSVG(data, { padding: 60, background: "#ffffff" });

const outPath = new URL("kitchen-sink.svg", import.meta.url).pathname;
writeFileSync(outPath, svg);
console.log(`Wrote ${outPath}`);
