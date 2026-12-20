# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Security

- Updated the locked `semver` (via the optional `canvas` peer's `prebuild-install`) to 7.8.6 to clear a moderate ReDoS advisory (GHSA-rfgr-cjwv-66j6).

### Documentation & Infrastructure

- The public-release packet (`.papercut.yaml`) now carries the assigned case number, `AFRL-2026-2488`, on the cover and in every page footer in place of the `AFRL-2026-XXXX` placeholder.
- Every TypeScript and JavaScript source file (library, tests, examples, scripts, and build configuration) now opens with the Apache-2.0 license notice, the Distribution A public-release statement (`AFRL-2026-2488`), and the DoD disclaimers.
- Updated development dependencies: Vitest 5, jsdom 30, `@types/jsdom` 30, tsdown 0.23, TypeScript 7.1, Vite 8.4.4, tsx 4.23.16, and the pinned esbuild override to 0.28.2. jsdom 30 raises the development Node.js requirement to 22.22.2+ or 24.15+.

## [0.2.0] - 2026-12-04

### Bug Fixes

- Expanded groups and partitions are drawn a few pixels outside their children instead of exactly on their borders, where a dashed group boundary read as part of the corner children's own borders. The space is the new `dimensions.containerPadding` style option, 6 by default; set it to 0 for the previous layout.
- Corrected npm 12 tarball path handling, skipped unsupported provenance for private source repositories, and added recovery for partially completed releases.

### Security

- Updated locked development dependencies (Vite, Vitest, undici, nanoid, PostCSS, and source-map-js) to clear published npm advisories.

### Documentation & Infrastructure

- The public-release packet (`.papercut.yaml`) now follows Prelude's setup: it targets Papercut 1.2.0 (embedded Typst), opens with an overview of the library and example diagrams (`public_release/`), and carries the case number, left as `AFRL-2026-XXXX`, in every page footer as well as on the cover.
- Granted the pull-request secret scan read access to pull requests so gitleaks can list the commits it scans.

## [0.1.0] - 2026-07-23

### Features

- Typed N2 elements, connections, recursive layout, styling, D3/SVG rendering, process lines, and standalone SVG export.
- Browser and Node.js support with ESM, CommonJS, and TypeScript package entry points.
- Added JSON validation/conversion, linked element templates, process rendering, and collapsible groups and partitions.

### Security

- Hardened style merging against prototype pollution and malformed runtime values.
- Updated the dependency and build stack and added release-blocking dependency audits.

### Documentation & Infrastructure

- Prepared dual ESM/CommonJS npm packaging with TypeScript declarations and clean npm/Bun consumer verification.
- Upgraded to Node 24+, npm 11, Vite 8, Vitest 4, jsdom 29, TypeScript 7, and the tsdown build pipeline.
- Added agent guidance, CI/security checks, and a label-driven signed npm and GitHub release pipeline.
- Aligned pre-publication metadata so the first label-driven minor release publishes version 0.1.0.

### Note

mdo-n2 is pre-1.0 software. Its API may change before the first stable major
release.

[0.1.0]: https://github.com/chrislupp/mdo-n2/releases/tag/0.1.0

[Unreleased]: https://github.com/chrislupp/mdo-n2/compare/0.2.0...HEAD
[0.2.0]: https://github.com/chrislupp/mdo-n2/releases/tag/0.2.0
