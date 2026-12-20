# AI Agent Guidelines for mdo-n2

## Project Overview

mdo-n2 is a TypeScript and D3 library for building, laying out, rendering, and
exporting augmented N2 (Design Structure Matrix) diagrams used in
multidisciplinary design optimization. It ships browser- and Node-compatible
ESM, CommonJS, and TypeScript declaration entry points and is licensed under
Apache-2.0.

## Build System

### Requirements

- Node.js 22.22.2+ or 24.15+; `.nvmrc` selects the Node 24 LTS line
- npm 11.17.0 for repository dependency and release operations
- Bun 1.3.14 when exercising the optional Bun consumer smoke test

### Install

```bash
npm ci
```

### Build, test, and verify the package

```bash
npm run build                         # ESM, CJS, and declarations via tsdown
npm test                              # Full Vitest suite
npx vitest run tests/element.test.ts  # One test file
npm run security:audit                # npm dependency advisory scan
npm run test:package                  # Packed npm/Bun consumer smoke tests
npm run check                         # Audit, full tests, and package smoke tests
```

`npm run test:package` creates an isolated tarball, installs it into clean npm
and Bun consumers, and verifies ESM, CommonJS, and TypeScript resolution. Do not
commit generated `dist/` files or `*.tgz` archives.

## Code Organization

```
src/
├── element.ts       # Elements, connections, and validation helpers
├── n2data.ts        # Diagram orchestration and rendering pipeline
├── template.ts      # Reusable element templates
├── schema.ts        # External JSON input schema and validation
├── convert.ts       # Validated input-to-model conversion
├── connections.ts   # Dotted-path connection resolution
├── layout.ts        # Recursive layout and connection endpoints
├── renderer.ts      # D3/SVG rendering primitives
├── export.ts        # Standalone SVG serialization
├── style.ts         # Typed defaults and safe style resolution
└── index.ts         # Public package surface

tests/               # Vitest/jsdom unit and integration tests
examples/            # Node/jsdom SVG export examples
scripts/             # Package verification helpers
```

## Architecture and Security Boundaries

- D3 is a peer dependency and remains external in both bundles.
- Canvas is an optional peer used for precise text measurement; rendering has
  SVG and character-width fallbacks.
- External diagram JSON should pass through `validateInput()` before
  `convert()`.
- Labels and IDs must be written through DOM APIs, never raw SVG/HTML strings.
- `resolveStyle()` treats the default style as a schema and must continue to
  reject inherited, unknown, and type-incompatible keys to prevent prototype
  pollution.
- Custom style and export-background values are trusted CSS configuration.
  Callers accepting untrusted values must allowlist them before displaying or
  processing exported SVG because CSS paint values can reference resources.
- Node SVG export requires a caller-provided DOM implementation such as jsdom.
  Avoid hidden global setup or new runtime dependencies in the browser bundle.

## Package Contract

- `dist/index.js` — ESM implementation
- `dist/index.cjs` — CommonJS implementation
- `dist/index.d.ts` — ESM declarations
- `dist/index.d.cts` — CommonJS declarations
- Keep `package.json#exports`, legacy `main`/`module`/`types`, and the
  tsdown output names synchronized.
- `prepack` owns production builds; `prepublishOnly` runs the complete
  verification gate.

## Testing

Vitest runs in jsdom; shared setup helpers are in `tests/setup.ts`. Add or
update tests for behavioral changes, especially input validation, style
resolution, rendering, export, collapse/remapping behavior, and the public
package contract.

Before handing off a code change, run the narrowest relevant test first, then
run `npm run build` and `npm run check` when the change crosses package,
dependency, rendering, or release boundaries.

## Changelog

`CHANGELOG.md` follows the
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) format and Semantic
Versioning. New changes belong under `## [Unreleased]`.

**Required:** When adding, changing, fixing, or removing user-visible behavior,
security controls, dependencies, build tooling, documentation, or release
configuration, update `CHANGELOG.md` in the same commit. Add one concise entry
under the appropriate subsection:

- `### Features` — new user-facing capabilities
- `### Bug Fixes` — corrected behavior or regressions
- `### Security` — vulnerability remediation or hardening
- `### Documentation & Infrastructure` — docs, tests, CI, build, packaging,
  tooling, and maintenance

Do not add duplicate entries. Keep the `[Unreleased]` comparison link pointed
at the latest release. For a release, move Unreleased content to
`## [X.Y.Z] - YYYY-MM-DD`, restore an empty Unreleased section, and add the
release/comparison links at the end.

## Git Workflow

- **`main`** — stable releases only. Release PRs merge from `develop` into
  `main`; the release workflow then creates the signed release commit and tag.
- **`develop`** — integration branch. Feature and bug-fix branches should
  target it.
- CI builds and tests pushes to `main`, `develop`, `release/*`, and
  `support/*`, plus pull requests into `main` or `develop`. Pull requests
  into `develop` also run npm auditing and gitleaks.
- The label-driven release pipeline runs when a labeled PR is merged into
  `main`. It requires exactly one release label (`release` or
  `prerelease`) and one bump label (`major`, `minor`, or `patch`).
  Prereleases additionally require one qualifier (`alpha`, `beta`, or
  `rc`). The workflow updates both npm manifests and `CHANGELOG.md`, creates
  a signed commit/tag, publishes with npm provenance using the matching
  prerelease dist-tag, creates a GitHub Release containing the exact tarball,
  and merges `main` back into `develop`.
- Required repository configuration: the labels above; `RELEASE_TOKEN` (a PAT
  able to push, tag, create releases, and open pull requests); and
  `NPM_TOKEN` for the initial npm publication. After the package exists,
  configure npm trusted publishing for `.github/workflows/release.yml` and
  remove the long-lived npm token when practical. Never commit either value.
- Keep commits focused. Preserve unrelated worktree changes, review
  `git status`, run `git diff --check`, and include the required changelog
  entry before committing.

## License

mdo-n2 is distributed under Apache-2.0. See `LICENSE`.
