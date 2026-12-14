import * as crypto from 'crypto';

export function generateNonce(): string {
    return crypto.randomBytes(16).toString('hex');
}

export function getDashboardHtml(nonce: string): string {
    return `<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">
    <title>Contextly Manager</title>
    <style nonce="${nonce}">
        :root {
            color-scheme: light dark;
        }

        * {
            box-sizing: border-box;
        }

        body {
            font-family: var(--vscode-font-family);
            background-color: var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
            padding: 20px 24px 36px;
            max-width: 840px;
            margin: 0 auto;
            line-height: 1.5;
        }

        .is-hidden {
            display: none !important;
        }

        .page-header {
            display: flex;
            align-items: flex-start;
            justify-content: space-between;
            gap: 16px;
            flex-wrap: wrap;
            padding-bottom: 16px;
            border-bottom: 1px solid var(--vscode-widget-border, var(--vscode-panel-border));
            margin-bottom: 18px;
        }

        .page-title-wrap h1 {
            font-size: 20px;
            font-weight: 600;
            margin: 0 0 4px;
            line-height: 1.25;
        }

        .page-subtitle {
            margin: 0;
            font-size: 13px;
            color: var(--vscode-descriptionForeground);
        }

        .header-controls {
            display: flex;
            align-items: center;
            gap: 10px;
            flex-wrap: wrap;
        }

        .workspace-select-wrap {
            display: flex;
            align-items: center;
            gap: 8px;
        }

        .workspace-select-wrap label {
            margin: 0;
            font-size: 12px;
            font-weight: 500;
            color: var(--vscode-descriptionForeground);
            white-space: nowrap;
        }

        .workspace-select-wrap select {
            min-width: 170px;
            max-width: 240px;
            padding: 6px 10px;
            background-color: var(--vscode-dropdown-background, var(--vscode-input-background));
            color: var(--vscode-dropdown-foreground, var(--vscode-input-foreground));
            border: 1px solid var(--vscode-dropdown-border, var(--vscode-input-border));
            border-radius: 6px;
            font-family: var(--vscode-font-family);
            font-size: 13px;
        }

        .banner {
            padding: 10px 14px;
            border-radius: 6px;
            margin-bottom: 16px;
            font-size: 13px;
            line-height: 1.4;
            border: 1px solid transparent;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }

        .banner-success {
            background: var(--vscode-inputValidation-infoBackground, color-mix(in srgb, var(--vscode-testing-iconPassed, #2ea043) 14%, transparent));
            border-color: var(--vscode-inputValidation-infoBorder, color-mix(in srgb, var(--vscode-testing-iconPassed, #2ea043) 45%, transparent));
            color: var(--vscode-editor-foreground);
        }

        .banner-warning {
            background: var(--vscode-inputValidation-warningBackground, color-mix(in srgb, var(--vscode-editorWarning-foreground, #cca700) 14%, transparent));
            border-color: var(--vscode-inputValidation-warningBorder, color-mix(in srgb, var(--vscode-editorWarning-foreground, #cca700) 45%, transparent));
            color: var(--vscode-editor-foreground);
        }

        .banner-error {
            background: var(--vscode-inputValidation-errorBackground, color-mix(in srgb, var(--vscode-errorForeground, #f85149) 14%, transparent));
            border-color: var(--vscode-inputValidation-errorBorder, color-mix(in srgb, var(--vscode-errorForeground, #f85149) 55%, transparent));
            color: var(--vscode-errorForeground);
        }

        .banner-dismiss {
            background: transparent;
            color: inherit;
            border: 1px solid currentColor;
            padding: 3px 8px;
            font-size: 11px;
            font-weight: 500;
            border-radius: 4px;
        }

        .toolbar {
            display: flex;
            gap: 12px;
            align-items: center;
            margin-bottom: 14px;
        }

        .search {
            flex: 1;
            min-width: 0;
        }

        .result-count {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            white-space: nowrap;
        }

        .model-list {
            display: grid;
            gap: 10px;
        }

        .model-item {
            background-color: var(--vscode-editorWidget-background);
            border: 1px solid var(--vscode-widget-border, var(--vscode-panel-border));
            border-radius: 8px;
            padding: 14px 16px;
            display: grid;
            gap: 8px;
            transition: border-color 0.15s ease;
        }

        .model-item:hover {
            border-color: var(--vscode-focusBorder);
        }

        .model-item.is-active {
            border-left: 3px solid var(--vscode-testing-iconPassed, var(--vscode-button-background));
            padding-left: 14px;
        }

        .model-header-row {
            display: flex;
            align-items: baseline;
            justify-content: space-between;
            gap: 12px;
            flex-wrap: wrap;
        }

        .model-title-group {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
            min-width: 0;
        }

        .model-name {
            font-weight: 600;
            font-size: 14px;
            overflow-wrap: anywhere;
        }

        .badge-active {
            display: inline-flex;
            align-items: center;
            gap: 5px;
            font-size: 11px;
            font-weight: 600;
            color: var(--vscode-testing-iconPassed, var(--vscode-foreground));
        }

        .badge-active-dot {
            width: 6px;
            height: 6px;
            border-radius: 50%;
            background-color: currentColor;
            display: inline-block;
        }

        .model-stats-inline {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            white-space: nowrap;
        }

        .model-description {
            font-size: 13px;
            line-height: 1.45;
            color: var(--vscode-descriptionForeground);
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
            overflow-wrap: anywhere;
        }

        .model-includes {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
        }

        .model-footer-row {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            flex-wrap: wrap;
            padding-top: 2px;
        }

        .model-tags {
            display: flex;
            align-items: center;
            gap: 6px;
            flex-wrap: wrap;
            min-width: 0;
        }

        .tag-chip {
            font-size: 11px;
            padding: 2px 7px;
            border-radius: 4px;
            background-color: var(--vscode-badge-background);
            color: var(--vscode-badge-foreground);
            white-space: nowrap;
        }

        .tag-overflow {
            font-size: 11px;
            color: var(--vscode-descriptionForeground);
        }

        .model-actions,
        .confirm-actions {
            display: flex;
            gap: 6px;
            align-items: center;
            flex-wrap: wrap;
            margin-left: auto;
        }

        .confirm-actions {
            color: var(--vscode-errorForeground);
            font-size: 12px;
            font-weight: 600;
        }

        .empty-state-card {
            border: 1px dashed var(--vscode-widget-border, var(--vscode-panel-border));
            border-radius: 8px;
            padding: 36px 24px;
            text-align: center;
            display: grid;
            gap: 10px;
            justify-items: center;
        }

        .empty-state-card h2 {
            margin: 0;
            font-size: 15px;
            font-weight: 600;
        }

        .empty-state-card p {
            margin: 0;
            font-size: 13px;
            color: var(--vscode-descriptionForeground);
            max-width: 440px;
        }

        .empty-state {
            font-size: 13px;
            color: var(--vscode-descriptionForeground);
            padding: 20px 0;
            text-align: center;
        }

        .editor-panel {
            background-color: var(--vscode-editorWidget-background);
            border: 1px solid var(--vscode-widget-border, var(--vscode-panel-border));
            border-radius: 8px;
            padding: 20px;
        }

        .editor-topbar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            margin-bottom: 12px;
        }

        .editor-stats {
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
        }

        .form-section-title {
            font-size: 17px;
            font-weight: 600;
            margin: 0 0 16px;
        }

        .form-group {
            margin-bottom: 14px;
        }

        label {
            display: block;
            margin-bottom: 6px;
            font-weight: 600;
            font-size: 13px;
            color: var(--vscode-foreground);
        }

        .required-mark {
            color: var(--vscode-errorForeground);
            margin-left: 2px;
        }

        input,
        textarea {
            width: 100%;
            padding: 9px 11px;
            background-color: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 6px;
            font-family: var(--vscode-font-family);
            font-size: 13px;
        }

        textarea {
            resize: vertical;
            line-height: 1.55;
            font-family: var(--vscode-editor-font-family);
            field-sizing: content;
        }

        .textarea-primary {
            min-height: 148px;
            max-height: 360px;
        }

        .textarea-compact {
            min-height: 70px;
            max-height: 200px;
        }

        .textarea-examples {
            min-height: 78px;
            max-height: 240px;
        }

        input:focus-visible,
        textarea:focus-visible,
        select:focus-visible,
        button:focus-visible,
        summary:focus-visible {
            outline: 1px solid var(--vscode-focusBorder);
            outline-offset: 1px;
            border-color: var(--vscode-focusBorder);
        }

        .field-invalid {
            border-color: var(--vscode-inputValidation-errorBorder, var(--vscode-errorForeground)) !important;
        }

        .field-error {
            color: var(--vscode-errorForeground);
            font-size: 12px;
            margin-top: 4px;
        }

        .helper-text {
            font-size: 12px;
            line-height: 1.45;
            color: var(--vscode-descriptionForeground);
            margin-top: 5px;
        }

        .section-grid {
            display: grid;
            gap: 14px;
            grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        }

        button {
            padding: 7px 12px;
            font-size: 12px;
            border-radius: 5px;
            cursor: pointer;
            border: 1px solid transparent;
            font-weight: 600;
            font-family: var(--vscode-font-family);
        }

        button:disabled {
            opacity: 0.55;
            cursor: not-allowed;
        }

        .btn-sm {
            padding: 4px 10px;
            font-size: 12px;
        }

        .btn-primary {
            background-color: var(--vscode-button-background);
            color: var(--vscode-button-foreground);
        }

        .btn-primary:hover:not(:disabled) {
            background-color: var(--vscode-button-hoverBackground);
        }

        .btn-secondary {
            background-color: var(--vscode-button-secondaryBackground);
            color: var(--vscode-button-secondaryForeground);
        }

        .btn-secondary:hover:not(:disabled) {
            background-color: var(--vscode-button-secondaryHoverBackground);
        }

        .btn-ghost {
            background-color: transparent;
            color: var(--vscode-foreground);
        }

        .btn-ghost:hover:not(:disabled) {
            background-color: var(--vscode-toolbar-hoverBackground, color-mix(in srgb, var(--vscode-foreground) 10%, transparent));
        }

        .btn-ghost-danger {
            background-color: transparent;
            color: var(--vscode-descriptionForeground);
        }

        .btn-ghost-danger:hover:not(:disabled),
        .btn-ghost-danger:focus-visible {
            color: var(--vscode-errorForeground);
            background-color: color-mix(in srgb, var(--vscode-errorForeground) 12%, transparent);
        }

        .btn-danger {
            background-color: transparent;
            color: var(--vscode-errorForeground);
            border-color: var(--vscode-errorForeground);
        }

        .btn-danger:hover:not(:disabled) {
            background-color: color-mix(in srgb, var(--vscode-errorForeground) 16%, transparent);
        }

        .disclosure-box {
            border-top: 1px solid var(--vscode-widget-border, var(--vscode-panel-border));
            padding-top: 12px;
            margin-top: 14px;
        }

        .disclosure-summary {
            cursor: pointer;
            font-weight: 600;
            font-size: 13px;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 10px;
            flex-wrap: wrap;
            list-style: none;
            padding: 4px 0;
        }

        .disclosure-summary::-webkit-details-marker {
            display: none;
        }

        .disclosure-title {
            display: inline-flex;
            align-items: center;
            gap: 6px;
        }

        .disclosure-title::before {
            content: '▸';
            display: inline-block;
            font-size: 11px;
            color: var(--vscode-descriptionForeground);
            transition: transform 0.12s ease;
        }

        details[open] > .disclosure-summary .disclosure-title::before {
            transform: rotate(90deg);
        }

        .summary-meta {
            font-weight: 400;
            font-size: 12px;
            color: var(--vscode-descriptionForeground);
            display: inline-flex;
            align-items: center;
            gap: 6px;
        }

        .count-badge {
            font-size: 11px;
            font-weight: 600;
            padding: 1px 7px;
            border-radius: 999px;
            background-color: var(--vscode-badge-background);
            color: var(--vscode-badge-foreground);
        }

        .disclosure-body {
            padding-top: 14px;
        }

        .optional-divider {
            border-top: 1px solid var(--vscode-widget-border, var(--vscode-panel-border));
            margin: 6px 0 16px;
        }

        .prompt-xml-preview {
            margin: 10px 0 0;
            padding: 12px;
            border-radius: 6px;
            background: var(--vscode-textCodeBlock-background, var(--vscode-textBlockQuote-background));
            border: 1px solid var(--vscode-widget-border, var(--vscode-panel-border));
            font-family: var(--vscode-editor-font-family);
            font-size: 12px;
            line-height: 1.5;
            white-space: pre-wrap;
            overflow-x: auto;
            max-height: 260px;
            overflow-y: auto;
        }

        .save-row {
            display: flex;
            justify-content: flex-end;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
            margin-top: 18px;
            padding-top: 14px;
            border-top: 1px solid var(--vscode-widget-border, var(--vscode-panel-border));
        }

        @media (max-width: 600px) {
            body {
                padding: 16px;
            }

            .section-grid {
                grid-template-columns: 1fr;
            }

            .save-row {
                justify-content: stretch;
            }

            .save-row button {
                flex: 1;
            }
        }
    </style>
</head>
<body>
    <header class="page-header">
        <div class="page-title-wrap">
            <h1>Contextly</h1>
            <p class="page-subtitle">Reusable workspace prompts saved locally in <code>.contextly.json</code></p>
        </div>
        <div class="header-controls">
            <div id="workspaceBar" class="workspace-select-wrap is-hidden">
                <label for="workspaceSelect">Workspace</label>
                <select id="workspaceSelect"></select>
            </div>
            <button type="button" class="btn-primary" id="newContextBtn">+ New Context</button>
        </div>
    </header>

    <div id="statusBanner" class="banner is-hidden" role="status" aria-live="polite">
        <span id="statusBannerText"></span>
        <button type="button" id="statusDismissBtn" class="banner-dismiss">Dismiss</button>
    </div>

    <main>
        <section id="listView">
            <div class="toolbar">
                <input class="search" type="text" id="searchInput" placeholder="Search contexts by name, tags, description, or content...">
                <span class="result-count" id="resultCount">0 contexts</span>
            </div>
            <div class="model-list" id="modelListContainer"></div>
        </section>

        <section id="editorView" class="editor-panel is-hidden">
            <div class="editor-topbar">
                <button type="button" class="btn-ghost btn-sm" id="backToListBtn">Back to Contexts</button>
                <span class="editor-stats" id="livePromptStats">~0 tokens • 0 chars</span>
            </div>

            <h2 class="form-section-title" id="formTitle">New Context</h2>

            <div id="formError" class="banner banner-error is-hidden" role="alert"></div>

            <input type="hidden" id="originalModelName">

            <div class="section-grid">
                <div class="form-group">
                    <label for="modelName">Prompt Name<span class="required-mark">*</span></label>
                    <input type="text" id="modelName" placeholder="e.g., Fleet Operations Core">
                    <div id="nameFieldError" class="field-error is-hidden"></div>
                </div>

                <div class="form-group">
                    <label for="modelTags">Tags</label>
                    <input type="text" id="modelTags" placeholder="Optional — e.g., dax, finance, api">
                </div>
            </div>

            <div class="form-group">
                <label for="modelContext">Context<span class="required-mark">*</span></label>
                <textarea id="modelContext" class="textarea-primary" rows="6" placeholder="Schema notes, business rules, repo facts, and conventions to inject into AI chats..."></textarea>
                <div id="contextFieldError" class="field-error is-hidden"></div>
            </div>

            <details id="optionalFieldsDetails" class="disclosure-box">
                <summary class="disclosure-summary">
                    <span class="disclosure-title">Optional prompt details</span>
                    <span class="summary-meta" id="optionalSummaryMeta">Description, intent, task, constraints, role...</span>
                </summary>
                <div class="disclosure-body">
                    <div class="section-grid">
                        <div class="form-group">
                            <label for="modelDescription">Description</label>
                            <input type="text" id="modelDescription" placeholder="Short summary of when to use this context">
                        </div>

                        <div class="form-group">
                            <label for="modelRole">Role</label>
                            <input type="text" id="modelRole" placeholder="e.g., Senior analytics engineer">
                        </div>
                    </div>

                    <div class="section-grid">
                        <div class="form-group">
                            <label for="modelIntent">Intent</label>
                            <textarea id="modelIntent" class="textarea-compact" rows="3" placeholder="High-level objective for this prompt"></textarea>
                        </div>

                        <div class="form-group">
                            <label for="modelTask">Task</label>
                            <textarea id="modelTask" class="textarea-compact" rows="3" placeholder="Specific job to perform when used"></textarea>
                        </div>
                    </div>

                    <div class="optional-divider"></div>

                    <div class="section-grid">
                        <div class="form-group">
                            <label for="modelConstraints">Constraints</label>
                            <textarea id="modelConstraints" class="textarea-compact" rows="3" placeholder="- Do not invent table names&#10;- Prefer concise answers"></textarea>
                            <div class="helper-text">One rule per line.</div>
                        </div>

                        <div class="form-group">
                            <label for="modelOutputFormat">Output Format</label>
                            <textarea id="modelOutputFormat" class="textarea-compact" rows="3" placeholder="Markdown bullets, fenced code block, then assumptions"></textarea>
                        </div>
                    </div>

                    <div class="section-grid">
                        <div class="form-group">
                            <label for="modelSuccessCriteria">Success Criteria</label>
                            <textarea id="modelSuccessCriteria" class="textarea-compact" rows="3" placeholder="- Preserve naming conventions&#10;- Mention assumptions"></textarea>
                            <div class="helper-text">One criterion per line.</div>
                        </div>

                        <div class="form-group">
                            <label for="modelExamples">Examples</label>
                            <textarea id="modelExamples" class="textarea-examples" rows="3" placeholder="Input: Build an on-time delivery measure&#10;Output: ..."></textarea>
                        </div>
                    </div>
                </div>
            </details>

            <details id="promptPreviewDetails" class="disclosure-box">
                <summary class="disclosure-summary">
                    <span class="disclosure-title">Prompt XML Preview</span>
                    <span class="summary-meta" id="previewStatsSummary">(~0 tokens • 0 chars)</span>
                </summary>
                <pre class="prompt-xml-preview"><code id="promptPreviewCode"></code></pre>
            </details>

            <div class="save-row">
                <button type="button" class="btn-ghost" id="cancelEditBtn">Cancel</button>
                <button type="button" class="btn-secondary" id="saveOnlyBtn">Save</button>
                <button type="button" class="btn-primary" id="saveAndCopyBtn">Save &amp; Copy</button>
            </div>
        </section>
    </main>

    <script nonce="${nonce}">
        (function () {
            const vscode = acquireVsCodeApi();
            const FORBIDDEN_NAMES = new Set(['__proto__', 'constructor', 'prototype']);

            let savedModels = [];
            let activeModelName = '';
            let workspaceFolders = [];
            let activeWorkspaceUri = '';
            let currentView = 'list';
            let statusTimerId = 0;

            const listView = document.getElementById('listView');
            const editorView = document.getElementById('editorView');
            const newContextBtn = document.getElementById('newContextBtn');
            const backToListBtn = document.getElementById('backToListBtn');
            const cancelEditBtn = document.getElementById('cancelEditBtn');
            const workspaceBar = document.getElementById('workspaceBar');
            const workspaceSelect = document.getElementById('workspaceSelect');
            const statusBanner = document.getElementById('statusBanner');
            const statusBannerText = document.getElementById('statusBannerText');
            const statusDismissBtn = document.getElementById('statusDismissBtn');
            const listContainer = document.getElementById('modelListContainer');
            const resultCount = document.getElementById('resultCount');
            const formError = document.getElementById('formError');
            const nameFieldError = document.getElementById('nameFieldError');
            const contextFieldError = document.getElementById('contextFieldError');
            const nameInput = document.getElementById('modelName');
            const originalNameInput = document.getElementById('originalModelName');
            const descriptionInput = document.getElementById('modelDescription');
            const tagsInput = document.getElementById('modelTags');
            const intentInput = document.getElementById('modelIntent');
            const roleInput = document.getElementById('modelRole');
            const taskInput = document.getElementById('modelTask');
            const constraintsInput = document.getElementById('modelConstraints');
            const outputFormatInput = document.getElementById('modelOutputFormat');
            const contextInput = document.getElementById('modelContext');
            const successCriteriaInput = document.getElementById('modelSuccessCriteria');
            const examplesInput = document.getElementById('modelExamples');
            const formTitle = document.getElementById('formTitle');
            const searchInput = document.getElementById('searchInput');
            const optionalFieldsDetails = document.getElementById('optionalFieldsDetails');
            const optionalSummaryMeta = document.getElementById('optionalSummaryMeta');
            const promptPreviewDetails = document.getElementById('promptPreviewDetails');
            const livePromptStats = document.getElementById('livePromptStats');
            const previewStatsSummary = document.getElementById('previewStatsSummary');
            const promptPreviewCode = document.getElementById('promptPreviewCode');

            function escapeHtml(value) {
                return String(value)
                    .replace(/&/g, '&amp;')
                    .replace(/</g, '&lt;')
                    .replace(/>/g, '&gt;')
                    .replace(/"/g, '&quot;')
                    .replace(/'/g, '&#39;');
            }

            function summarizeContext(context) {
                const singleLine = String(context || '').replace(/\\s+/g, ' ').trim();
                return singleLine.length <= 160 ? singleLine : singleLine.slice(0, 157) + '...';
            }

            function formatRelativeDate(timestamp) {
                if (!timestamp) {
                    return '';
                }

                const date = new Date(timestamp);
                const ms = date.getTime();
                if (Number.isNaN(ms)) {
                    return '';
                }

                const diffSec = Math.max(0, Math.floor((Date.now() - ms) / 1000));
                if (diffSec < 60) {
                    return 'just now';
                }
                const diffMin = Math.floor(diffSec / 60);
                if (diffMin < 60) {
                    return diffMin + 'm ago';
                }
                const diffHr = Math.floor(diffMin / 60);
                if (diffHr < 24) {
                    return diffHr + 'h ago';
                }
                const diffDays = Math.floor(diffHr / 24);
                if (diffDays < 30) {
                    return diffDays + 'd ago';
                }
                return date.toLocaleDateString();
            }

            function formatFullTimestamp(timestamp) {
                if (!timestamp) {
                    return '';
                }
                const date = new Date(timestamp);
                return Number.isNaN(date.getTime()) ? '' : date.toLocaleString();
            }

            function indentBlock(value, spaces) {
                const padding = ' '.repeat(spaces);
                return value
                    .split('\\n')
                    .map(function (line) { return padding + line; })
                    .join('\\n');
            }

            function parseTags(rawTags) {
                return rawTags
                    .split(',')
                    .map(function (tag) { return tag.trim(); })
                    .filter(function (tag) { return tag.length > 0; });
            }

            function parseMultilineList(rawValue) {
                return rawValue
                    .split('\\n')
                    .map(function (item) { return item.replace(/^\\s*[-*]\\s?/, '').trim(); })
                    .filter(function (item) { return item.length > 0; });
            }

            function buildPrompt(model) {
                const sections = ['<prompt>', '  <name>' + (model.name || '') + '</name>'];

                if (model.description) {
                    sections.push('  <description>' + model.description + '</description>');
                }

                if (model.tags && model.tags.length > 0) {
                    sections.push('  <tags>' + model.tags.join(', ') + '</tags>');
                }

                if (model.intent) {
                    sections.push('  <intent>');
                    sections.push(indentBlock(model.intent, 4));
                    sections.push('  </intent>');
                }

                if (model.role) {
                    sections.push('  <role>');
                    sections.push(indentBlock(model.role, 4));
                    sections.push('  </role>');
                }

                if (model.task) {
                    sections.push('  <task>');
                    sections.push(indentBlock(model.task, 4));
                    sections.push('  </task>');
                }

                if (model.context) {
                    sections.push('  <context>');
                    sections.push(indentBlock(model.context, 4));
                    sections.push('  </context>');
                }

                if (model.constraints && model.constraints.length > 0) {
                    sections.push('  <constraints>');
                    model.constraints.forEach(function (item) {
                        sections.push('    - ' + item);
                    });
                    sections.push('  </constraints>');
                }

                if (model.outputFormat) {
                    sections.push('  <output_format>');
                    sections.push(indentBlock(model.outputFormat, 4));
                    sections.push('  </output_format>');
                }

                if (model.successCriteria && model.successCriteria.length > 0) {
                    sections.push('  <success_criteria>');
                    model.successCriteria.forEach(function (item) {
                        sections.push('    - ' + item);
                    });
                    sections.push('  </success_criteria>');
                }

                if (model.examples) {
                    sections.push('  <examples>');
                    sections.push(indentBlock(model.examples, 4));
                    sections.push('  </examples>');
                }

                sections.push('</prompt>');
                return sections.join('\\n');
            }

            function estimateTokens(text) {
                if (!text || text.length === 0) {
                    return 0;
                }
                return Math.ceil(text.length / 4);
            }

            function formatStatsLabel(text) {
                const chars = text.length;
                const tokens = estimateTokens(text);
                return '~' + tokens + ' tokens • ' + chars + ' chars';
            }

            function showListView() {
                currentView = 'list';
                editorView.classList.add('is-hidden');
                listView.classList.remove('is-hidden');
                newContextBtn.classList.remove('is-hidden');
            }

            function showEditorView() {
                currentView = 'editor';
                listView.classList.add('is-hidden');
                editorView.classList.remove('is-hidden');
                newContextBtn.classList.add('is-hidden');
                nameInput.focus();
            }

            function showStatusBanner(text, kind) {
                if (statusTimerId) {
                    clearTimeout(statusTimerId);
                    statusTimerId = 0;
                }

                if (!text) {
                    statusBanner.classList.add('is-hidden');
                    return;
                }

                statusBannerText.textContent = text;
                statusBanner.classList.remove('is-hidden', 'banner-success', 'banner-warning', 'banner-error');
                if (kind === 'error') {
                    statusBanner.classList.add('banner-error');
                } else if (kind === 'warning') {
                    statusBanner.classList.add('banner-warning');
                } else {
                    statusBanner.classList.add('banner-success');
                    statusTimerId = window.setTimeout(function () {
                        statusBanner.classList.add('is-hidden');
                        statusTimerId = 0;
                    }, 4000);
                }
            }

            function clearFieldErrors() {
                formError.textContent = '';
                formError.classList.add('is-hidden');
                nameFieldError.textContent = '';
                nameFieldError.classList.add('is-hidden');
                contextFieldError.textContent = '';
                contextFieldError.classList.add('is-hidden');
                nameInput.classList.remove('field-invalid');
                contextInput.classList.remove('field-invalid');
            }

            function setFormError(message, options) {
                clearFieldErrors();
                if (!message) {
                    return;
                }

                formError.textContent = message;
                formError.classList.remove('is-hidden');

                if (options && options.nameError) {
                    nameInput.classList.add('field-invalid');
                    nameFieldError.textContent = options.nameError;
                    nameFieldError.classList.remove('is-hidden');
                }

                if (options && options.contextError) {
                    contextInput.classList.add('field-invalid');
                    contextFieldError.textContent = options.contextError;
                    contextFieldError.classList.remove('is-hidden');
                }
            }

            function getOptionalFieldLabels(draft) {
                const labels = [];
                if (draft.description) { labels.push('Description'); }
                if (draft.role) { labels.push('Role'); }
                if (draft.intent) { labels.push('Intent'); }
                if (draft.task) { labels.push('Task'); }
                if (draft.constraints && draft.constraints.length > 0) { labels.push('Constraints'); }
                if (draft.outputFormat) { labels.push('Output Format'); }
                if (draft.successCriteria && draft.successCriteria.length > 0) { labels.push('Success Criteria'); }
                if (draft.examples) { labels.push('Examples'); }
                return labels;
            }

            function updateOptionalSummary(draft) {
                const filled = getOptionalFieldLabels(draft);
                if (filled.length === 0) {
                    optionalSummaryMeta.textContent = 'Description, intent, task, constraints, role...';
                    return;
                }

                const previewNames = filled.length <= 3
                    ? filled.join(', ')
                    : filled.slice(0, 2).join(', ') + ' +' + (filled.length - 2) + ' more';
                optionalSummaryMeta.innerHTML =
                    '<span class="count-badge">' + filled.length + ' added</span>' +
                    '<span>' + escapeHtml(previewNames) + '</span>';
            }

            function readFormModelDraft() {
                return {
                    name: nameInput.value.trim(),
                    description: descriptionInput.value.trim(),
                    tags: parseTags(tagsInput.value.trim()),
                    intent: intentInput.value.trim(),
                    role: roleInput.value.trim(),
                    task: taskInput.value.trim(),
                    constraints: parseMultilineList(constraintsInput.value.trim()),
                    outputFormat: outputFormatInput.value.trim(),
                    context: contextInput.value.trim(),
                    successCriteria: parseMultilineList(successCriteriaInput.value.trim()),
                    examples: examplesInput.value.trim()
                };
            }

            function updateLivePreview() {
                const draft = readFormModelDraft();
                const promptText = buildPrompt(draft);
                const statsLabel = formatStatsLabel(promptText);

                livePromptStats.textContent = statsLabel;
                previewStatsSummary.textContent = '(' + statsLabel + ')';
                promptPreviewCode.textContent = promptText;
                updateOptionalSummary(draft);

                if (draft.name && !FORBIDDEN_NAMES.has(draft.name)) {
                    nameInput.classList.remove('field-invalid');
                    nameFieldError.classList.add('is-hidden');
                }
                if (draft.context) {
                    contextInput.classList.remove('field-invalid');
                    contextFieldError.classList.add('is-hidden');
                }
                if (!formError.classList.contains('is-hidden') && draft.name && draft.context && !FORBIDDEN_NAMES.has(draft.name)) {
                    formError.classList.add('is-hidden');
                }
            }

            function clearForm() {
                originalNameInput.value = '';
                nameInput.value = '';
                descriptionInput.value = '';
                tagsInput.value = '';
                intentInput.value = '';
                roleInput.value = '';
                taskInput.value = '';
                constraintsInput.value = '';
                outputFormatInput.value = '';
                contextInput.value = '';
                successCriteriaInput.value = '';
                examplesInput.value = '';
                formTitle.textContent = 'New Context';
                optionalFieldsDetails.open = false;
                promptPreviewDetails.open = false;
                clearFieldErrors();
                updateLivePreview();
            }

            function openNewEditor() {
                clearForm();
                showEditorView();
            }

            function loadForEdit(name) {
                const model = savedModels.find(function (entry) { return entry.name === name; });
                if (!model) {
                    return;
                }

                originalNameInput.value = model.name;
                nameInput.value = model.name;
                descriptionInput.value = model.description || '';
                tagsInput.value = (model.tags || []).join(', ');
                intentInput.value = model.intent || '';
                roleInput.value = model.role || '';
                taskInput.value = model.task || '';
                constraintsInput.value = (model.constraints || []).join('\\n');
                outputFormatInput.value = model.outputFormat || '';
                contextInput.value = model.context || '';
                successCriteriaInput.value = (model.successCriteria || []).join('\\n');
                examplesInput.value = model.examples || '';
                formTitle.textContent = 'Edit: ' + model.name;
                clearFieldErrors();
                updateLivePreview();

                const hasOptional = getOptionalFieldLabels(model).length > 0;
                optionalFieldsDetails.open = hasOptional;
                promptPreviewDetails.open = false;
                showEditorView();
            }

            function renderWorkspaceSelector() {
                if (!Array.isArray(workspaceFolders) || workspaceFolders.length <= 1) {
                    workspaceBar.classList.add('is-hidden');
                    workspaceSelect.innerHTML = '';
                    return;
                }

                workspaceBar.classList.remove('is-hidden');
                workspaceSelect.innerHTML = '';
                workspaceFolders.forEach(function (folder) {
                    const option = document.createElement('option');
                    option.value = folder.uri;
                    option.textContent = folder.name;
                    workspaceSelect.appendChild(option);
                });

                if (activeWorkspaceUri) {
                    workspaceSelect.value = activeWorkspaceUri;
                }
            }

            function renderModels() {
                const query = searchInput.value.trim().toLowerCase();
                const filteredModels = savedModels.filter(function (model) {
                    const haystack = [
                        model.name,
                        model.description || '',
                        (model.tags || []).join(' '),
                        model.intent || '',
                        model.role || '',
                        model.task || '',
                        (model.constraints || []).join(' '),
                        model.outputFormat || '',
                        (model.successCriteria || []).join(' '),
                        model.context || '',
                        model.examples || ''
                    ].join(' ').toLowerCase();
                    return haystack.includes(query);
                });

                if (query) {
                    resultCount.textContent = filteredModels.length + ' of ' + savedModels.length;
                } else {
                    resultCount.textContent = savedModels.length + (savedModels.length === 1 ? ' context' : ' contexts');
                }

                if (savedModels.length === 0) {
                    listContainer.innerHTML =
                        '<div class="empty-state-card">' +
                            '<h2>No contexts in this workspace yet</h2>' +
                            '<p>Save schema notes, conventions, or domain rules once and reuse them across Copilot Chat or any AI client.</p>' +
                            '<button type="button" class="btn-primary" id="emptyCreateBtn">+ Create First Context</button>' +
                        '</div>';
                    return;
                }

                if (filteredModels.length === 0) {
                    listContainer.innerHTML = '<div class="empty-state">No contexts match "' + escapeHtml(searchInput.value.trim()) + '".</div>';
                    return;
                }

                listContainer.innerHTML = filteredModels.map(function (model) {
                    const isActive = model.name === activeModelName;
                    const promptText = buildPrompt(model);
                    const tokens = estimateTokens(promptText);
                    const timeLabel = model.lastUsedAt
                        ? 'Used ' + formatRelativeDate(model.lastUsedAt)
                        : (model.updatedAt ? 'Updated ' + formatRelativeDate(model.updatedAt) : '');
                    const timeTitle = model.lastUsedAt
                        ? 'Last used: ' + formatFullTimestamp(model.lastUsedAt)
                        : (model.updatedAt ? 'Updated: ' + formatFullTimestamp(model.updatedAt) : '');
                    const statsText = '~' + tokens + ' tokens' + (timeLabel ? ' · ' + timeLabel : '');

                    const summaryText = model.description
                        ? model.description
                        : summarizeContext(model.context);

                    const optionalLabels = getOptionalFieldLabels(model).filter(function (label) {
                        return label !== 'Description';
                    });
                    const includesLine = optionalLabels.length > 0
                        ? '<div class="model-includes">Structured fields: ' + escapeHtml(optionalLabels.join(', ')) + '</div>'
                        : '';

                    const allTags = model.tags || [];
                    const visibleTags = allTags.slice(0, 3).map(function (tag) {
                        return '<span class="tag-chip">' + escapeHtml(tag) + '</span>';
                    }).join('');
                    const overflowTag = allTags.length > 3
                        ? '<span class="tag-overflow">+' + (allTags.length - 3) + '</span>'
                        : '';

                    const safeName = escapeHtml(model.name);
                    const activeBadge = isActive
                        ? '<span class="badge-active"><span class="badge-active-dot"></span>Active</span>'
                        : '';

                    return '<div class="model-item' + (isActive ? ' is-active' : '') + '">' +
                        '<div class="model-header-row">' +
                            '<div class="model-title-group">' +
                                '<span class="model-name">' + safeName + '</span>' +
                                activeBadge +
                            '</div>' +
                            '<span class="model-stats-inline" title="' + escapeHtml(timeTitle) + '">' + escapeHtml(statsText) + '</span>' +
                        '</div>' +
                        '<div class="model-description">' + escapeHtml(summaryText) + '</div>' +
                        includesLine +
                        '<div class="model-footer-row">' +
                            '<div class="model-tags">' + visibleTags + overflowTag + '</div>' +
                            '<div class="model-actions">' +
                                '<button type="button" class="btn-primary btn-sm" data-copy="' + safeName + '">Copy</button>' +
                                '<button type="button" class="btn-secondary btn-sm" data-chat="' + safeName + '">Open in Chat</button>' +
                                '<button type="button" class="btn-ghost btn-sm" data-edit="' + safeName + '">Edit</button>' +
                                '<button type="button" class="btn-ghost-danger btn-sm" data-delete="' + safeName + '">Delete</button>' +
                            '</div>' +
                            '<div class="confirm-actions is-hidden">' +
                                '<span>Delete?</span>' +
                                '<button type="button" class="btn-danger btn-sm" data-confirm-yes="' + safeName + '">Yes</button>' +
                                '<button type="button" class="btn-secondary btn-sm" data-confirm-no="' + safeName + '">No</button>' +
                            '</div>' +
                        '</div>' +
                    '</div>';
                }).join('');
            }

            listContainer.addEventListener('click', function (event) {
                const target = event.target;
                if (!(target instanceof HTMLElement)) {
                    return;
                }

                if (target.id === 'emptyCreateBtn') {
                    openNewEditor();
                    return;
                }

                const card = target.closest('.model-item');

                const copyName = target.dataset.copy;
                if (copyName) {
                    vscode.postMessage({ command: 'copyModel', modelName: copyName });
                    return;
                }

                const chatName = target.dataset.chat;
                if (chatName) {
                    vscode.postMessage({ command: 'openInChat', modelName: chatName });
                    return;
                }

                const editName = target.dataset.edit;
                if (editName) {
                    loadForEdit(editName);
                    return;
                }

                const deleteName = target.dataset.delete;
                if (deleteName && card) {
                    const actions = card.querySelector('.model-actions');
                    const confirm = card.querySelector('.confirm-actions');
                    if (actions && confirm) {
                        actions.classList.add('is-hidden');
                        confirm.classList.remove('is-hidden');
                        const cancelBtn = confirm.querySelector('[data-confirm-no]');
                        if (cancelBtn instanceof HTMLElement) {
                            cancelBtn.focus();
                        }
                    }
                    return;
                }

                const cancelDeleteName = target.dataset.confirmNo;
                if (cancelDeleteName && card) {
                    const actions = card.querySelector('.model-actions');
                    const confirm = card.querySelector('.confirm-actions');
                    if (actions && confirm) {
                        confirm.classList.add('is-hidden');
                        actions.classList.remove('is-hidden');
                    }
                    return;
                }

                const confirmDeleteName = target.dataset.confirmYes;
                if (confirmDeleteName && card) {
                    const confirmButtons = card.querySelectorAll('.confirm-actions button');
                    confirmButtons.forEach(function (btn) {
                        btn.setAttribute('disabled', 'true');
                    });
                    vscode.postMessage({ command: 'deleteModel', modelName: confirmDeleteName });
                }
            });

            function submitSave(copyAfterSave) {
                const name = nameInput.value.trim();
                const context = contextInput.value.trim();

                if (!name && !context) {
                    setFormError('Prompt Name and Context are required.', {
                        nameError: 'Enter a name for this context.',
                        contextError: 'Enter the rules, schema, or notes to inject.'
                    });
                    nameInput.focus();
                    return;
                }

                if (!name) {
                    setFormError('Prompt Name is required.', {
                        nameError: 'Enter a name for this context.'
                    });
                    nameInput.focus();
                    return;
                }

                if (FORBIDDEN_NAMES.has(name)) {
                    setFormError('Prompt Name cannot be a reserved key (__proto__, constructor, prototype).', {
                        nameError: 'Choose a non-reserved name.'
                    });
                    nameInput.focus();
                    return;
                }

                if (!context) {
                    setFormError('Context is required.', {
                        contextError: 'Enter the rules, schema, or notes to inject.'
                    });
                    contextInput.focus();
                    return;
                }

                clearFieldErrors();
                vscode.postMessage({
                    command: 'saveModel',
                    copyAfterSave: copyAfterSave,
                    originalModelName: originalNameInput.value.trim(),
                    modelName: name,
                    modelDescription: descriptionInput.value.trim(),
                    modelTags: tagsInput.value.trim(),
                    modelIntent: intentInput.value.trim(),
                    modelRole: roleInput.value.trim(),
                    modelTask: taskInput.value.trim(),
                    modelConstraints: constraintsInput.value.trim(),
                    modelOutputFormat: outputFormatInput.value.trim(),
                    modelContext: context,
                    modelSuccessCriteria: successCriteriaInput.value.trim(),
                    modelExamples: examplesInput.value.trim()
                });
            }

            window.addEventListener('message', function (event) {
                const message = event.data;
                if (!message || typeof message !== 'object') {
                    return;
                }

                if (message.command === 'init' || message.command === 'modelsUpdated') {
                    savedModels = Array.isArray(message.models) ? message.models : [];
                    activeModelName = typeof message.activeModelName === 'string' ? message.activeModelName : '';
                    workspaceFolders = Array.isArray(message.workspaceFolders) ? message.workspaceFolders : [];
                    activeWorkspaceUri = typeof message.activeWorkspaceUri === 'string' ? message.activeWorkspaceUri : '';

                    renderWorkspaceSelector();
                    renderModels();

                    if (typeof message.savedModelName === 'string' && message.savedModelName) {
                        clearForm();
                        showListView();
                    } else if (message.clearForm) {
                        clearForm();
                        showListView();
                    } else if (typeof message.deletedModelName === 'string' && message.deletedModelName) {
                        if (nameInput.value.trim() === message.deletedModelName || originalNameInput.value.trim() === message.deletedModelName) {
                            clearForm();
                        }
                    }

                    if (typeof message.statusText === 'string' && message.statusText) {
                        showStatusBanner(message.statusText, message.statusKind || 'success');
                    }
                } else if (message.command === 'status') {
                    if (message.resetPending) {
                        renderModels();
                    }
                    if (typeof message.statusText === 'string' && message.statusText) {
                        showStatusBanner(message.statusText, message.statusKind || 'warning');
                    }
                }
            });

            document.addEventListener('keydown', function (event) {
                if (event.key === '/' && currentView === 'list') {
                    const activeEl = document.activeElement;
                    const isTyping = activeEl instanceof HTMLInputElement ||
                        activeEl instanceof HTMLTextAreaElement ||
                        activeEl instanceof HTMLSelectElement;
                    if (!isTyping) {
                        event.preventDefault();
                        searchInput.focus();
                    }
                    return;
                }

                if (event.key === 'Escape') {
                    if (currentView === 'editor') {
                        clearForm();
                        showListView();
                        return;
                    }
                    if (document.activeElement === searchInput && searchInput.value) {
                        searchInput.value = '';
                        renderModels();
                    }
                }

                if ((event.metaKey || event.ctrlKey) && event.key === 'Enter' && currentView === 'editor') {
                    event.preventDefault();
                    submitSave(false);
                }
            });

            searchInput.addEventListener('input', renderModels);
            workspaceSelect.addEventListener('change', function () {
                vscode.postMessage({
                    command: 'selectWorkspaceFolder',
                    workspaceUri: workspaceSelect.value
                });
            });
            statusDismissBtn.addEventListener('click', function () {
                showStatusBanner('', 'success');
            });
            newContextBtn.addEventListener('click', openNewEditor);
            backToListBtn.addEventListener('click', function () {
                clearForm();
                showListView();
            });
            cancelEditBtn.addEventListener('click', function () {
                clearForm();
                showListView();
            });
            document.getElementById('saveOnlyBtn').addEventListener('click', function () {
                submitSave(false);
            });
            document.getElementById('saveAndCopyBtn').addEventListener('click', function () {
                submitSave(true);
            });

            [
                nameInput,
                descriptionInput,
                tagsInput,
                intentInput,
                roleInput,
                taskInput,
                constraintsInput,
                outputFormatInput,
                contextInput,
                successCriteriaInput,
                examplesInput
            ].forEach(function (inputEl) {
                inputEl.addEventListener('input', updateLivePreview);
            });

            updateLivePreview();
            vscode.postMessage({ command: 'ready' });
        })();
    </script>
</body>
</html>`;
}
