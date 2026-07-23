# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

mdo-n2 is a TypeScript/D3.js library for rendering augmented N2 (Design Structure Matrix) diagrams as SVG. Augmented N2 diagrams visualize component interactions and data flows in multidisciplinary optimization (MDO) systems. Supports both browser and Node.js environments with dual ESM/CJS module exports.

## Commands

| Command | Purpose |
|---------|---------|
| `npm run build` | Build with tsdown (ESM + CJS + declarations) |
| `npm run dev` | Build in watch mode |
| `npm test` | Run tests once (vitest) |
| `npm run test:watch` | Run tests in watch mode |
| `npm run example` | Run the export-svg example |
| `npx vitest run tests/element.test.ts` | Run a single test file |

Tests use vitest with jsdom environment. Test setup helpers are in `tests/setup.ts` (`createSvgSelection`, `makeElement`, `makeN2Data`).

## Architecture

The library separates concerns into data, layout, rendering, styling, and export:

**Data layer** (`element.ts`, `n2data.ts`): `N2Element` represents diagram boxes with typed inputs/outputs. `Connection` links an output on one element to an input on another. `N2Data` is the top-level orchestrator holding disciplines, processes, style, and mode flags. It drives the full pipeline via `createDiagram()`: resolve connection ports → layout → render elements → render connections/coupling → render processes.

**Layout** (`layout.ts`): `layoutDiagram()` positions elements along the diagonal recursively (groups/partitions contain children). `computeConnectionEndpoints()` calculates HV polyline paths between elements.

**Rendering** (`renderer.ts`): Pure functions that take D3 selections and draw SVG elements — `renderElement` (rect + text), `renderConnection` (polyline), `renderCouplingPoint` (circle), `renderProcess` (lines with optional arrowheads). Text color matches element stroke color; fill varies by light/dark/export mode.

**Styling** (`style.ts`): `N2Style` defines colors, typography, dimensions, and connection/process styles. `resolveStyle()` deep-merges a partial `N2StyleInput` onto defaults. Element types each have their own stroke color (explicit, implicit, group, driver, solver, datablock, partition).

**Export** (`export.ts`): `exportSVG()` renders an N2Data instance to a standalone SVG string using jsdom, with configurable padding and background.

## Key Patterns

- D3 v7 is a **peer dependency** (externalized in the bundle); `canvas` is a runtime dependency for Node.js text measurement
- Element width is computed from text content via Canvas 2D (`measureTextWidth`) or SVG getBBox, with a callback-based API for test flexibility
- Solvers and drivers auto-populate their inputs/outputs from connections (`_resolveConnectionPorts`)
- SVG layer order: connections → processes → elements → coupling points
