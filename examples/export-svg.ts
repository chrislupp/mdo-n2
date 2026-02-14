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

// Add inputs/outputs
aero.addOutput("lift");
aero.addOutput("drag");
struct.addInput("lift");
struct.addOutput("displacement");
aero.addInput("displacement");
propulsion.addOutput("thrust");
aero.addInput("thrust");

// Add connections
aero.addConnection("struct", "lift", "lift");
struct.addConnection("aero", "displacement", "displacement");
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
