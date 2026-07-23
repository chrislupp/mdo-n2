# Agent Instructions for mdo-n2

Follow the project guidance in `CLAUDE.md`. The rules below are mandatory for
all automated changes.

## Changelog Convention

`CHANGELOG.md` uses the [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
format and Semantic Versioning.

- Update `CHANGELOG.md` in the **same commit** as every user-visible feature,
  bug fix, security change, dependency update, documentation change, build or
  packaging change, and release-related change.
- Add the entry under `## [Unreleased]` using exactly one appropriate section:
  `### Features`, `### Bug Fixes`, `### Security`, or
  `### Documentation & Infrastructure`.
- Keep entries concise, user-meaningful, and non-duplicative.
- For releases, move Unreleased content to `## [X.Y.Z] - YYYY-MM-DD`, restore
  an empty Unreleased section, and update comparison/release links.

## Development and Safety

- Use the Node version selected by `.nvmrc` and npm commands: `npm ci`,
  `npm run build`, `npm test`, and `npm run check`.
- Preserve the public ESM, CommonJS, and TypeScript declaration entry points.
- Keep D3 externalized as a peer dependency and Canvas optional.
- Treat custom CSS/SVG style values as trusted configuration. Do not introduce
  raw markup insertion or unsafe deep-merging of untrusted data.
- Preserve unrelated worktree changes and do not commit generated `dist/`,
  package tarballs, or example SVG output.

## Branches and Releases

- Target `develop` for feature and bug-fix pull requests. Only release pull
  requests should target `main`.
- CI builds and tests both branches; pull requests into `develop` also run npm
  dependency auditing and secret scanning.
- A release PR merged into `main` must carry exactly one of `release` or
  `prerelease`, exactly one of `major`, `minor`, or `patch`, and—only
  for a prerelease—exactly one of `alpha`, `beta`, or `rc`.
- The release workflow owns versions, `package.json`, `package-lock.json`,
  changelog finalization, signed tags, npm publication, GitHub Releases, and
  merge-back from `main` to `develop`. Do not manually duplicate those
  release steps.
