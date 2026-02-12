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

// Create disciplines
const aero = new N2Element("Aerodynamics", "aero", "discipline");
const struct = new N2Element("Structures", "struct", "discipline");
const propulsion = new N2Element("Propulsion", "prop", "discipline");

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

data.disciplines.push(aero, struct, propulsion);

// Export to SVG
const svg = exportSVG(data, { padding: 60, background: "#ffffff" });

const outPath = new URL("export-svg.svg", import.meta.url).pathname;
writeFileSync(outPath, svg);
console.log(`Wrote ${outPath}`);
