# mdo-n2

Standalone N2 diagram rendering library using D3. Provides classes for building and rendering N2 (design structure matrix) diagrams as SVG.

## Install

```bash
npm install mdo-n2 d3
```

`d3` is a peer dependency — you must install it alongside `mdo-n2`.

## Usage

```ts
import { N2Data, N2Element, Connection } from "mdo-n2";
import * as d3 from "d3";

// Create elements
const elem1 = new N2Element("Aerodynamics", "aero", "discipline");
elem1.addOutput("lift");

const elem2 = new N2Element("Structures", "struct", "discipline");
elem2.addInput("lift");

// Connect them
elem1.addConnection("struct", "lift", "lift");

// Build the diagram data
const data = new N2Data();
data.disciplines = [elem1, elem2];

// Render into an SVG selection
const svg = d3.select("#diagram").append("svg");
data.createDiagram(50, 50, svg);
```

## API

### `N2Element`
Represents a single element (discipline, optimizer, solver, group, or partition) in the N2 diagram. Call `draw(selection)` to render it as SVG.

### `N2Data`
Orchestrates the layout and rendering of all elements and their connections. Call `createDiagram(x, y, selection)` to render the full diagram.

### `Connection`
Describes a directed connection between two elements (source output to target input).

### `ConnectionValidator`
Static validation utilities for connections and element inputs/outputs.

## License

Apache-2.0
