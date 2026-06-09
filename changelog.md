# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://易keepachangelog.com/en/1.0.0/), and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

---

## [2.0.0] - 2026-06-09

### Added
- **Native Rename Listening Architecture:** Extension tracks sidebar file movements via `onDidRenameFiles` events to update structural `@file` fields on-the-fly.
- **Git Context Pipeline:** Introduced explicit `smartFileHeaderGenerator.useGit` parameter logic. Local project keys (`--local`) now safely overrule global tags.
- **Language Exclusion Controls:** Handled via custom `smartFileHeaderGenerator.excludeLanguages` configuration matrices (pre-configured arrays default to ignoring plain text formats, JSON schemas, and Markdown notes).
- **Session Notifications:** Added single-warning workflows alerting users when Git binaries cannot be mounted or located locally.
- **Expanded DateTime Interpolation:** Configured 12-hour AM/PM formatting engines across default templates.

### Changed
- **Config Core Engine Integration:** Shifted entirely to unified configuration layer systems (`resolveConfig`), ending stale cache anomalies and validating live setting overrides natively.
- **Workspace Resolution Hooks:** Reconfigured path parsing blocks via `vscode.workspace.getWorkspaceFolder(doc.uri)` architectures to natively handle complex multi-root directory environments.
- **Historical Tracking Fields:** Isolated header outputs across discrete `@created` and `@modified` entities. Save automation processes now exclusively refresh modified time values.
- **Contextual Package Parsers:** Swapped out narrow Go-based workspace lookups with cross-language analyzers targeting scoped boundaries (handling standard `go.mod` names along with stripped, root npm properties in `package.json`).

### Fixed
- **Interpreter Isolation Handling:** Fixed insertion overrides on script files; header contents reliably process behind active shebang instructions (`#!`).
- **Configuration Hot Reloading:** Rebuilt activation boundaries to actively pull system configuration changes into volatile states without triggering manual UI reloads.

### Removed
- Eliminated old, brittle `cfg()` wrapper lookups in favor of safe state evaluations.

---

## [1.0.0] - 2026-04-01

### Added
- Auto-insert header comments on new file creation.
- Support for 20+ programming languages with correct comment syntax.
- Customizable author, license, date format, and company name fields.
- Custom template support with basic token interpolation placeholders.
- Auto-update date hooks triggered upon file-save sequences.
- Manual insert and update Command Palette endpoints.