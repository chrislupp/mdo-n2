# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Features

- Added JSON validation/conversion, linked element templates, process rendering, and collapsible groups and partitions.

### Security

- Hardened style merging against prototype pollution and malformed runtime values.
- Updated the dependency and build stack and added release-blocking dependency audits.

### Documentation & Infrastructure

- Prepared dual ESM/CommonJS npm packaging with TypeScript declarations and clean npm/Bun consumer verification.
- Upgraded to Node 24+, npm 11, Vite 8, Vitest 4, jsdom 29, TypeScript 7, and the tsdown build pipeline.
- Added agent guidance, CI/security checks, and a label-driven signed npm and GitHub release pipeline.

## [0.1.0] - 2026-02-12

Initial standalone mdo-n2 library release.

### Features

- Typed N2 elements, connections, recursive layout, styling, D3/SVG rendering, process lines, and standalone SVG export.
- Browser and Node.js support with ESM, CommonJS, and TypeScript package entry points.

### Note

mdo-n2 is pre-1.0 software. Its API may change before the first stable major
release.

[Unreleased]: https://github.com/chrislupp/mdo-n2/compare/7e15c0b...HEAD
[0.1.0]: https://github.com/chrislupp/mdo-n2/tree/7e15c0b
