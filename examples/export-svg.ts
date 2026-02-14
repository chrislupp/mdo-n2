import { JSDOM } from "jsdom";

// Set up a minimal DOM before importing d3/the library
const dom = new JSDOM("<!DOCTYPE html><html><body></body></html>");
globalThis.document = dom.window.document as any;
globalThis.XMLSerializer = dom.window.XMLSerializer as any;

import { N2Data, N2Element, exportSVG } from "../src/index";
import { writeFileSync } from "fs";

// Create a simple N2 diagram
const data = new N2Data();
data.style = { text: { fontFamily: "Arial" } };

// Create datablock, optimizer, solver, and disciplines
const db = new N2Element("Database", "db", "datablock");
const slsqp = new N2Element("SLSQP", "slsqp", "optimizer");
const aero = new N2Element("Aerodynamics", "aero", "explicit");
const newton = new N2Element("Newton", "newton", "solver");
const struct = new N2Element("Structures", "struct", "implicit");
const propulsion = new N2Element("Propulsion", "prop", "explicit");

// Add inputs/outputs (solvers/optimizers are auto-populated from connections)
db.addOutput("data");
aero.addInput("data");
aero.addOutput("lift");
aero.addOutput("drag");
aero.addInput("displacement");
aero.addInput("thrust");
struct.addInput("data");
struct.addInput("lift");
struct.addInput("state");
struct.addOutput("displacement");
struct.addOutput("residual");
propulsion.addInput("data");
propulsion.addOutput("thrust");

// Add connections
db.addConnection("slsqp", "data", "data");
db.addConnection("aero", "data", "data");
db.addConnection("newton", "data", "data");
db.addConnection("struct", "data", "data");
db.addConnection("prop", "data", "data");
aero.addConnection("struct", "lift", "lift");
struct.addConnection("aero", "displacement", "displacement");
newton.addConnection("struct", "state", "state");
struct.addConnection("newton", "residual", "residual");
propulsion.addConnection("aero", "thrust", "thrust");

// Group aerodynamics through structures in a partition
const mda = new N2Element("MDA", "mda", "partition");
mda.children.push(aero, newton, struct);

data.disciplines.push(db, slsqp, mda, propulsion);

// Add process line showing execution sequence (closed loop back to optimizer)
data.addProcess(["slsqp", "aero", "newton", "struct", "prop", "slsqp"]);

// Add solver cycle: newton iterates between structures and back
data.addProcess(["newton", "struct", "newton"]);

// Export to SVG
const svg = exportSVG(data, { padding: 60, background: "#ffffff" });

const outPath = new URL("export-svg.svg", import.meta.url).pathname;
writeFileSync(outPath, svg);
console.log(`Wrote ${outPath}`);
