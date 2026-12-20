# mdo-n2

Standalone augmented N2 diagram rendering library using D3. Provides classes for building and rendering augmented N2 (design structure matrix) diagrams as SVG.

## Install

With npm:

```bash
npm install mdo-n2 d3
```

Or with Bun:

```bash
bun add mdo-n2 d3
```

`d3` is a peer dependency. Modern package managers normally install it automatically, but listing it explicitly makes the required version visible in your application. For Node.js rendering, you can also install the optional `canvas` peer to improve text measurement in DOM implementations such as jsdom; rendering falls back gracefully without it.

## Usage

```ts
import { N2Data, N2Element, exportSVG } from "mdo-n2";
import * as d3 from "d3";

// Create elements
const aero = new N2Element("Aerodynamics", "aero", "explicit");
aero.addOutput("lift");
aero.addOutput("drag");

const struct = new N2Element("Structures", "struct", "implicit");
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

Generate a standalone SVG string in a browser:

```ts
import { exportSVG } from "mdo-n2";

const svgString = exportSVG(data, {
  padding: 60,
  background: "#ffffff",
});
```

In Node.js, install and provide a DOM implementation before rendering (`npm install jsdom` or `bun add jsdom`):

```ts
import { JSDOM } from "jsdom";

const dom = new JSDOM();
Object.assign(globalThis, {
  document: dom.window.document,
  XMLSerializer: dom.window.XMLSerializer,
});

const { exportSVG } = await import("mdo-n2");
const svgString = exportSVG(data);
```

### Styling

Override any default style property via `resolveStyle` or the `style` property on `N2Data`:

```ts
import { resolveStyle } from "mdo-n2";

// Partial overrides — unlisted properties keep their defaults
const style = resolveStyle({
  text: { fontSize: 18, fontFamily: "Helvetica" },
  elements: { driver: { strokeColor: "#FF0000" } },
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

- **Types:** `explicit`, `implicit`, `solver`, `driver`, `datablock`, `group`, `partition`
- **IO:** `addInput(name)`, `addOutput(name)`, `removeInput(name)`, `removeOutput(name)`
- **Connections:** `addConnection(targetId, outputName, inputName)`, `removeConnection(targetId, outputName, inputName)`
- **Rendering:** elements are rendered through `N2Data.createDiagram(...)`

### `N2Data`

Orchestrates the layout and rendering of all elements and their connections.

- `createDiagram(x, y, selection)` — position and render the full diagram
- `findElement(id)` — look up an element by ID (searches children recursively)
- `style` — partial style overrides (`N2StyleInput`)
- `isDarkMode` / `isExportMode` — rendering mode flags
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

## Security

Element labels and IDs are written through DOM APIs rather than raw markup. Treat custom style and export-background values as trusted CSS configuration: if they come from an external source, allowlist acceptable colors and other values before displaying or processing the exported SVG, since CSS paint values can reference external resources.

## Development

Development requires Node.js 22.22.2+ or 24.15+; the repository's `.nvmrc` selects Node 24.

```bash
npm install           # install development dependencies
npm run build         # build with tsdown
npm test              # run tests (vitest)
npm run security:audit # fail on high/critical dependency advisories
npm run test:package  # verify the packed artifact with npm, Node, TypeScript, and Bun
npm run test:watch    # run tests in watch mode
```

## License

Apache-2.0
