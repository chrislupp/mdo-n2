import { JSDOM } from "jsdom";

// Set up a minimal DOM before importing d3/the library
const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>");
globalThis.document = dom.window.document as any;
globalThis.XMLSerializer = dom.window.XMLSerializer as any;

import { N2Data, N2Element, exportSVG } from "../src/index";
import { writeFileSync } from "fs";

// Recreate the pyXDSM kitchen_sink example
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
const f = new N2Element("F", "f", "explicit");                    // FUNC
const h = new N2Element("H", "h", "explicit");                    // FUNC

// Inputs/outputs for non-driver/solver elements
d1.addInput("x"); d1.addInput("z"); d1.addInput("y2");
d1.addOutput("y1"); d1.addOutput("r_y1");

d2.addInput("z"); d2.addInput("y1");
d2.addOutput("y2"); d2.addOutput("r_y2");

d3.addInput("z"); d3.addInput("y1");
d3.addOutput("y3");

g1.addInput("y3"); g1.addInput("z2");
g1.addOutput("g1_out");

g2.addInput("z2"); g2.addInput("z");
g2.addOutput("g2_out");

mm.addInput("z2");
mm.addOutput("mm_f");

f.addInput("x"); f.addInput("z"); f.addInput("y1"); f.addInput("y2");
f.addOutput("f");

h.addInput("y1"); h.addInput("y2");
h.addOutput("h");

// Connections from optimizer
opt.addConnection("d1", "x", "x");
opt.addConnection("d1", "z", "z");
opt.addConnection("d2", "z", "z");
opt.addConnection("d3", "z", "z");
opt.addConnection("subopt", "z", "z");
opt.addConnection("g2", "z", "z");
opt.addConnection("f", "x", "x");
opt.addConnection("f", "z", "z");

// Connections between disciplines
d1.addConnection("d2", "y1", "y1");
d2.addConnection("d1", "y2", "y2");
d1.addConnection("f", "y1", "y1");
d2.addConnection("f", "y2", "y2");
d1.addConnection("h", "y1", "y1");
d2.addConnection("h", "y2", "y2");
d3.addConnection("g1", "y3", "y3");

// Connections from/to sub-optimizer
subopt.addConnection("g1", "z2", "z2");
subopt.addConnection("g2", "z2", "z2");
subopt.addConnection("mm", "z2", "z2");
mm.addConnection("subopt", "mm_f", "mm_f");

// Feedback to optimizer
d1.addConnection("opt", "r_y1", "r_y1");
d2.addConnection("opt", "r_y2", "r_y2");
f.addConnection("opt", "f", "f");
h.addConnection("opt", "h", "h");

data.disciplines.push(opt, doe, mda, d1, d2, d3, subopt, g1, g2, mm, f, h);

// Main process line (full execution loop)
data.addProcess([
    "opt", "doe", "mda", "d1", "d2", "d3", "subopt", "g1", "g2", "mm", "f", "h", "opt",
]);

// Export to SVG
const svg = exportSVG(data, { padding: 60, background: "#ffffff" });

const outPath = new URL("kitchen-sink.svg", import.meta.url).pathname;
writeFileSync(outPath, svg);
console.log(`Wrote ${outPath}`);
