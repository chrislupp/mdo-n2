# mdo-n2

Standalone augmented N2 diagram rendering library using D3. Provides classes for building and rendering augmented N2 (design structure matrix) diagrams as SVG.

## Install

```bash
npm install mdo-n2 d3
```

`d3` is a peer dependency — you must install it alongside `mdo-n2`.

## Usage

```ts
import { N2Data, N2Element, exportSVG } from "mdo-n2";
import * as d3 from "d3";

// Create elements
const aero = new N2Element("Aerodynamics", "aero", "discipline");
aero.addOutput("lift");
aero.addOutput("drag");

const struct = new N2Element("Structures", "struct", "discipline");
struct.addInput("lift");
struct.addOutput("displacement");
aero.addInput("displacement");

// Connect them
aero.addConnection("struct", "lift", "lift");
struct.addConnection("aero", "displacement", "displacement");

// Build the diagram data
const data = new N2Data();
data.disciplines = [aero, struct];

// Render into an SVG selection
const svg = d3.select("#diagram").append("svg");
data.createDiagram(50, 50, svg);
```

### SVG Export

Generate a standalone SVG string (works in Node.js with jsdom):

```ts
import { exportSVG } from "mdo-n2";

const svgString = exportSVG(data, {
  padding: 60,
  background: "#ffffff",
});
```

### Styling

Override any default style property via `resolveStyle` or the `style` property on `N2Data`:

```ts
import { resolveStyle } from "mdo-n2";

// Partial overrides — unlisted properties keep their defaults
const style = resolveStyle({
  text: { fontSize: 18, fontFamily: "Helvetica" },
  elements: { optimizer: { strokeColor: "#FF0000" } },
  connection: { lineColor: "#333", lineWidth: 4 },
});

// Or set overrides directly on the data object
data.style = {
  text: { fontSize: 18 },
};
```

## API

### `N2Element`

Represents a single element in the augmented N2 diagram.

- **Types:** `discipline`, `optimizer`, `solver`, `group`, `partition`
- **IO:** `addInput(name)`, `addOutput(name)`, `removeInput(name)`, `removeOutput(name)`
- **Connections:** `addConnection(targetId, outputName, inputName)`, `removeConnection(targetId, outputName, inputName)`
- **Rendering:** `draw(selection)` appends SVG elements to a d3 selection

### `N2Data`

Orchestrates the layout and rendering of all elements and their connections.

- `createDiagram(x, y, selection)` — position and render the full diagram
- `find_element(id)` — look up an element by ID (searches children recursively)
- `style` — partial style overrides (`N2StyleInput`)
- `isDarkMode` / `isExportMode` / `isEditMode` — rendering mode flags
- `getResolvedStyle()` — returns the fully merged `N2Style`

### `Connection`

Describes a directed connection between two elements (source output to target input). Fields: `sourceElementId`, `targetElementId`, `outputName`, `inputName`.

### `ConnectionValidator`

Static validation utilities:

- `validateConnection(source, target, outputName, inputName)` — checks output/input existence, duplicates, self-connections
- `validateElementInputsOutputs(element)` — checks for duplicate or empty IO names

### `exportSVG(data, options?)`

Renders an `N2Data` instance to a standalone SVG string.

| Option | Type | Default | Description |
|--------|------|---------|-------------|
| `padding` | `number` | `50` | Padding around the diagram |
| `background` | `string` | none | Background fill color |

### `resolveStyle(input?)`

Deep-merges a partial `N2StyleInput` onto `N2_DEFAULT_STYLE`, returning a complete `N2Style`. Omitted properties keep their defaults.

## Development

```bash
npm install
npm run build    # build with tsup
npm test         # run tests (vitest)
npm run test:watch  # run tests in watch mode
```

## License

Apache-2.0
