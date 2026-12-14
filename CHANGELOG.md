# Change Log

All notable changes to the "contextly" extension will be documented in this file.

Check [Keep a Changelog](http://keepachangelog.com/) for recommendations on how to structure this file.

## [Unreleased]

## [0.0.7]

- Simplified the Dashboard into a focused List View and Editor View (`+ New Context` / `Back to Contexts`) with an actionable empty state
- Reduced default editor fields to the 3 core essentials (`Prompt Name`, `Tags`, `Context`) and consolidated the remaining 8 optional fields into a single collapsed `Optional prompt details` disclosure with live field count and auto-expand on edit
- Decluttered context cards into compact 3-row layouts with quiet metadata, `Structured fields` indicators, `~tokens · last used` summary, and clear button hierarchy
- Added field-level inline error hints, keyboard shortcuts (`/` to search, `Escape` to go back/clear, `Cmd/Ctrl+Enter` to save), and included `role` in dashboard search
- Omitted empty optional arrays when writing `.contextly.json` via `toStoredModel`

## [0.0.6]

- Hardened dashboard Webview with strict nonce-based CSP, `localResourceRoots: []`, `postMessage` initialization handshake, and singleton panel reuse
- Migrated all `.contextly.json` storage I/O to async `vscode.workspace.fs` and switched activation to `workspaceContains:.contextly.json`
- Added schema validation, prototype-pollution guards, overwrite confirmation on rename, safe clipboard handling, and deferred delete confirmation
- Added one-click Copy and Open in Chat QuickPick item buttons, dashboard card actions, and persistent active context in `workspaceState`
- Kept the dashboard open on save with separate Save and Save & Copy buttons, inline validation, multi-root workspace switching, live character/token estimates, and prompt XML preview

## [0.0.5]

- Added structured prompt fields such as intent, task, constraints, output format, examples, and success criteria
- Improved the prompt builder to generate a standardized prompt structure for LLMs
- Added chat-prefill support so saved prompts can open directly in VS Code chat
- Upgraded the dashboard with richer prompt editing, search, previews, and backward-compatible storage handling
