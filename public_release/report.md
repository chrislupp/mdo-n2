# mdo-n2 Overview

mdo-n2 is a TypeScript library for building, laying out, rendering, and
exporting augmented N2 diagrams, also called Design Structure Matrices, of
multidisciplinary design optimization (MDO) problems. An N2 diagram places
the analyses of a problem (optimizers, solvers, and the disciplines they
coordinate) along a diagonal and shows the data each one passes to the
others in the off-diagonal cells. The augmented form adds the process: the
order in which the elements execute and the solver loops that converge
them.

The Prelude diagram editor uses the library to draw its diagrams, and it can
also be used on its own in a web page or a Node.js script. It draws with D3
into an SVG element supplied by the caller and can serialize a diagram as a
standalone SVG file for papers and presentations. It has no network access,
no storage, and no user interface of its own; everything it draws comes from
data the calling program provides.

The figures below were produced by the example scripts included in this
listing (`examples/export-svg.ts` and `examples/kitchen-sink.ts`) using the
current source.

## Building a Diagram

A program describes a diagram with `N2Element` objects, one per analysis,
optimizer, solver, or data block. Each element declares its inputs and
outputs and the connections from its outputs to other elements' inputs.
Elements can be nested in groups and partitions, and an `N2Data` object
holds the elements, the process lines that record the order of execution,
and any style overrides. Diagrams can also be read from JSON: external input
is checked with `validateInput()` and then converted with `convert()`, which
resolves dotted-path connections such as `aero.lift` and expands reusable
element templates.

## Rendering and Layout

![Aerostructural problem with an MDA partition and a Newton solver loop](figures/export-svg.svg)

The layout places every element on the diagonal and sizes it to its label,
using the optional `canvas` package for precise text measurement and a
character-width estimate otherwise. Each element is styled by its kind:
drivers (optimizers) and solvers as rounded capsules, and analyses and data
blocks as rounded boxes, each kind in its own color. A circle in an off-diagonal cell marks data
passed from the element in that row to the element in that column. Process
lines trace the execution order; here the optimizer drives the
aerodynamic, structural, and propulsion analyses, and the Newton solver
iterates on the structures inside the dashed MDA partition. Groups and
partitions can be collapsed, in which case their connections and process
steps are remapped onto the collapsed element.

## A Larger Example

![Recreation of the pyXDSM kitchen-sink example](figures/kitchen-sink.svg)

This diagram recreates the "kitchen sink" example of the open-source pyXDSM
package, with a design of experiments, a Newton solver, explicit and
implicit disciplines, a sub-optimizer, and a metamodel coordinated by a
top-level optimizer.

## Styling and Export

Every color, stroke, font, and spacing value has a typed default.
`resolveStyle()` merges caller overrides onto those defaults and rejects
unknown, inherited, or mistyped keys. `exportSVG()` renders a diagram into a
detached SVG element and returns it as a self-contained SVG string with an
optional padding and background color. In Node.js the caller supplies a
DOM implementation such as jsdom; the library performs no global setup of
its own.

## Security Considerations

Element labels and identifiers are written through DOM text APIs, never as
raw markup, so diagram content cannot inject SVG or HTML. Custom style and
background values are treated as trusted configuration; applications that
accept them from untrusted sources are expected to allowlist them. The
package bundles no third-party code; D3 is a peer dependency supplied by the
application.
