# Smart File Header Generator

Automatically insert and maintain clean, professional file header comments when managing your code. Designed with native Git integration, language-aware package resolution, automated file-rename tracking, and split creation/modification timestamps.

---

## 🔥 Key Features

* ⚡ **Intelligent Auto-Insert:** Automatically injects header boilerplates right when new files are spun up (`untitled` or blank sheets).
* 🛡️ **Shebang Protection:** Detects interpreter directives (`#!/bin/bash`, `#!/usr/bin/env node`) on the fly, safely leaving them on line 1 and generating headers right below.
* 🤝 **Deep Git Context:** Dynamically extracts your `git config` identities—prioritizing project-local configurations (`--local`) over global ones before falling back cleanly to VS Code defaults.
* 📂 **Multi-Root Workspace Native:** Resolves exact workspaces dynamically on a per-file basis, avoiding first-index fallback bugs common in complex mono-repos.
* 📦 **Language-Smart Package Logic:** Extracts contextual package scopes automatically (e.g., pulling naming keys from `go.mod` files or parsing clean, non-scoped module names from `package.json`).
* 🕒 **Independent Timestamp Cycles:** Tracks structural creation (`@created`) and modification (`@modified`) values separately. Saves only refresh your modification indices.
* 🔄 **Live File-Rename Syncing:** Renaming a source file via the Explorer panel automatically re-scans the internal block header to rewrite the matching `@file` metadata asynchronously.
* ⚙️ **Hot Reloading:** Zero reloads needed. Setting updates apply instantly to the next command call.

---

## 🛠️ Configuration Settings

Customize behaviors through your global settings (`Ctrl+,` or `Cmd+,`) under the **File Header Generator** namespace:

| Setting Key | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `smartFileHeaderGenerator.author` | `string` | `""` | Primary developer/author identifier. Used as fallback if Git is disabled/missing. |
| `smartFileHeaderGenerator.email` | `string` | `""` | Primary email address. Used as fallback if Git is disabled/missing. |
| `smartFileHeaderGenerator.license` | `string` | `"MIT"` | Target licensing standard (e.g., `MIT`, `Apache-2.0`, `GPL-3.0`). |
| `smartFileHeaderGenerator.companyName` | `string` | `""` | Name of corporate entity or organization for formal copyright lines. |
| `smartFileHeaderGenerator.autoInsertOnCreate` | `boolean` | `true` | Automatically append structural blocks to newly spun up blank files. |
| `smartFileHeaderGenerator.autoUpdateDate` | `boolean` | `true` | On-save hook that auto-updates the `@modified` token lines. |
| `smartFileHeaderGenerator.useGit` | `boolean` | `true` | When true, pulls identity parameters from native local and global Git records. |
| `smartFileHeaderGenerator.excludeLanguages` | `array` | `["plaintext", "json", "markdown"]` | Prevents header processing or insertion cycles across target language identifiers. |
| `smartFileHeaderGenerator.dateFormat` | `enum` | `"MMM DD, YYYY hh:mm AM/PM"` | Layout formatting profile for time captures (Supports 6 layouts). |

### Available Timestamp Formats
* `YYYY-MM-DD` (e.g., 2026-06-09)
* `MM/DD/YYYY` (e.g., 06/09/2026)
* `DD/MM/YYYY` (e.g., 09/06/2026)
* `YYYY/MM/DD` (e.g., 2026/06/09)
* `MMM DD, YYYY hh:mm AM/PM` (e.g., Jun 09, 2026 03:45 PM)
* `YYYY-MM-DD hh:mm AM/PM` (e.g., 2026-06-09 03:45 PM)

---

## 🎨 Custom Templates

Override defaults completely by populating `smartFileHeaderGenerator.customTemplate`. Use double curly braces `\n` linebreaks for multi-line blocks:

```json
"smartFileHeaderGenerator.customTemplate": "Author: {{author}}\\nEmail: {{email}}\\nFile: {{filename}}\\nPackage: {{company}}"
```

 ### Supported Placeholders
 ⁠{{author}}⁠ — Resolved developer name (Git config / configuration settings fallback).
 ⁠{{email}}⁠ — Resolved user email address.
 ⁠{{date}}⁠ — Local timestamp rendered to active profile layout.
 ⁠{{license}}⁠ — Declared structural project license.
 ⁠{{filename}}⁠ — Active file base name with extensions.
 ⁠{{company}}⁠ — Registered copyright owner corporate identity.
 ⁠{{description}}⁠ — Standard ⁠TODO: Add description⁠ text block.
## ⌨️ Extension Commands
Access these actions directly via the Command Palette (⁠Ctrl+Shift+P⁠ / ⁠Cmd+Shift+P⁠):
 ⁠Insert File Header⁠ (⁠smartFileHeaderGenerator.insertHeader⁠)
Injects a comment banner at the topmost available safe slot of the current file.
 ⁠Update Last Modified Date⁠ (⁠smartFileHeaderGenerator.updateDate⁠)
Manually forces an inline lookup and updates time markers matching ⁠@modified⁠ or ⁠@date⁠.


### Custom Template Placeholders

`{{author}}`, `{{date}}`, `{{license}}`, `{{filename}}`, `{{description}}`

## Commands

- **File Header: Insert File Header** — Insert a header at the top of the current file
- **File Header: Update Last Modified Date** — Update the date in an existing header

## Supported Languages

C, C++, C#, Clojure, CoffeeScript, CSS, Dart, Dockerfile, Erlang, Go, Haskell, HTML, Java, JavaScript, Kotlin, LaTeX, Less, Lua, Makefile, Perl, PHP, PowerShell, Python, R, Ruby, Rust, Scala, SCSS, Shell, SQL, Swift, TypeScript, XML, YAML

## License

MIT
