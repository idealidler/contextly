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

        body {
            font-family: var(--vscode-font-family);
            background:
                radial-gradient(circle at top right, color-mix(in srgb, var(--vscode-button-background) 16%, transparent), transparent 30%),
                var(--vscode-editor-background);
            color: var(--vscode-editor-foreground);
            padding: 32px;
            max-width: 920px;
            margin: 0 auto;
        }

        h1 {
            font-weight: 600;
            margin-bottom: 8px;
        }

        p {
            opacity: 0.82;
            font-size: 14px;
            margin-bottom: 20px;
            line-height: 1.6;
        }

        .is-hidden {
            display: none !important;
        }

        .panel {
            background: color-mix(in srgb, var(--vscode-editorWidget-background) 90%, transparent);
            border: 1px solid var(--vscode-panel-border);
            border-radius: 12px;
            padding: 20px;
            margin-bottom: 24px;
        }

        .workspace-bar {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            flex-wrap: wrap;
            padding: 14px 20px;
        }

        .workspace-bar label {
            margin-bottom: 0;
            white-space: nowrap;
        }

        .workspace-bar select {
            flex: 1;
            min-width: 220px;
            padding: 8px 12px;
            background-color: var(--vscode-dropdown-background, var(--vscode-input-background));
            color: var(--vscode-dropdown-foreground, var(--vscode-input-foreground));
            border: 1px solid var(--vscode-dropdown-border, var(--vscode-input-border));
            border-radius: 6px;
            font-family: var(--vscode-font-family);
            font-size: 13px;
        }

        .banner {
            padding: 12px 16px;
            border-radius: 8px;
            margin-bottom: 18px;
            font-size: 13px;
            line-height: 1.4;
            border: 1px solid transparent;
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
        }

        .banner-success {
            background: color-mix(in srgb, var(--vscode-testing-iconPassed, #2ea043) 16%, transparent);
            border-color: color-mix(in srgb, var(--vscode-testing-iconPassed, #2ea043) 45%, transparent);
            color: var(--vscode-editor-foreground);
        }

        .banner-warning {
            background: color-mix(in srgb, var(--vscode-editorWarning-foreground, #cca700) 16%, transparent);
            border-color: color-mix(in srgb, var(--vscode-editorWarning-foreground, #cca700) 45%, transparent);
            color: var(--vscode-editor-foreground);
        }

        .banner-error {
            background: color-mix(in srgb, var(--vscode-errorForeground, #f85149) 16%, transparent);
            border-color: color-mix(in srgb, var(--vscode-errorForeground, #f85149) 55%, transparent);
            color: var(--vscode-errorForeground);
        }

        .banner-dismiss {
            background: transparent;
            color: inherit;
            border: 1px solid currentColor;
            padding: 4px 8px;
            font-size: 11px;
            opacity: 0.85;
        }

        .toolbar {
            display: flex;
            gap: 12px;
            align-items: center;
            margin-bottom: 16px;
            flex-wrap: wrap;
        }

        .search {
            flex: 1;
            min-width: 240px;
        }

        .model-list {
            display: grid;
            gap: 12px;
        }

        .model-item {
            display: grid;
            grid-template-columns: 1fr auto;
            gap: 16px;
            align-items: start;
            background-color: var(--vscode-editorWidget-background);
            padding: 16px;
            border-radius: 10px;
            border: 1px solid var(--vscode-input-border);
        }

        .model-main {
            display: grid;
            gap: 6px;
            min-width: 0;
        }

        .model-title-row {
            display: flex;
            align-items: center;
            gap: 8px;
            flex-wrap: wrap;
        }

        .model-name {
            font-weight: 700;
            font-size: 14px;
            overflow-wrap: anywhere;
        }

        .pill {
            font-size: 11px;
            padding: 3px 8px;
            border-radius: 999px;
            background: color-mix(in srgb, var(--vscode-button-background) 18%, transparent);
            border: 1px solid color-mix(in srgb, var(--vscode-button-background) 45%, transparent);
            white-space: nowrap;
        }

        .pill-active {
            background: color-mix(in srgb, var(--vscode-testing-iconPassed, #2ea043) 20%, transparent);
            border-color: color-mix(in srgb, var(--vscode-testing-iconPassed, #2ea043) 50%, transparent);
            font-weight: 600;
        }

        .pill-stats {
            background: color-mix(in srgb, var(--vscode-badge-background, #4d4d4d) 28%, transparent);
            border-color: color-mix(in srgb, var(--vscode-input-border) 80%, transparent);
            opacity: 0.92;
        }

        .model-description,
        .model-meta,
        .model-preview {
            font-size: 13px;
            line-height: 1.5;
            opacity: 0.82;
            overflow-wrap: anywhere;
        }

        .model-preview {
            font-family: var(--vscode-editor-font-family);
            background: color-mix(in srgb, var(--vscode-textBlockQuote-background) 50%, transparent);
            border-left: 3px solid var(--vscode-button-background);
            padding: 10px 12px;
            border-radius: 6px;
            white-space: pre-wrap;
        }

        .model-actions,
        .confirm-actions {
            display: flex;
            gap: 8px;
            align-items: center;
            flex-wrap: wrap;
            justify-content: flex-end;
        }

        .confirm-actions {
            color: var(--vscode-errorForeground);
            font-size: 13px;
            font-weight: 600;
        }

        .empty-state {
            font-style: italic;
            opacity: 0.65;
            font-size: 13px;
            padding: 12px 0 4px;
        }

        .form-header {
            display: flex;
            align-items: center;
            justify-content: space-between;
            gap: 12px;
            flex-wrap: wrap;
            margin-bottom: 16px;
        }

        .form-section-title {
            font-size: 18px;
            font-weight: 600;
            margin: 0;
        }

        .form-group {
            margin-bottom: 18px;
        }

        label {
            display: block;
            margin-bottom: 8px;
            font-weight: 700;
            font-size: 12px;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            opacity: 0.85;
        }

        input,
        textarea {
            width: 100%;
            box-sizing: border-box;
            padding: 12px;
            background-color: var(--vscode-input-background);
            color: var(--vscode-input-foreground);
            border: 1px solid var(--vscode-input-border);
            border-radius: 6px;
            font-family: var(--vscode-font-family);
            font-size: 14px;
        }

        input:focus,
        textarea:focus,
        select:focus {
            outline: 1px solid var(--vscode-focusBorder);
            border-color: var(--vscode-focusBorder);
        }

        textarea {
            resize: vertical;
            min-height: 150px;
            line-height: 1.6;
            font-family: var(--vscode-editor-font-family);
        }

        button {
            padding: 8px 12px;
            font-size: 12px;
            border-radius: 6px;
            cursor: pointer;
            border: none;
            font-weight: 700;
            transition: opacity 0.2s ease, transform 0.2s ease;
        }

        button:hover:not(:disabled) {
            transform: translateY(-1px);
        }

        button:disabled {
            opacity: 0.55;
            cursor: not-allowed;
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

        .btn-delete,
        .btn-danger {
            background-color: transparent;
            color: var(--vscode-errorForeground);
            border: 1px solid var(--vscode-errorForeground);
        }

        .btn-delete:hover:not(:disabled),
        .btn-danger:hover:not(:disabled) {
            background-color: color-mix(in srgb, var(--vscode-errorForeground) 18%, transparent);
        }

        .save-row {
            display: flex;
            gap: 12px;
            flex-wrap: wrap;
            margin-top: 18px;
        }

        .section-grid {
            display: grid;
            gap: 18px;
            grid-template-columns: repeat(auto-fit, minmax(240px, 1fr));
        }

        .advanced-grid {
            margin-top: 16px;
        }

        .section-block {
            margin-bottom: 18px;
        }

        .helper-text {
            font-size: 12px;
            line-height: 1.5;
            opacity: 0.72;
            margin-top: 6px;
        }

        details {
            border: 1px solid var(--vscode-input-border);
            border-radius: 8px;
            padding: 12px 14px;
            margin-top: 12px;
            background: color-mix(in srgb, var(--vscode-editorWidget-background) 75%, transparent);
        }

        summary {
            cursor: pointer;
            font-weight: 700;
            font-size: 13px;
        }

        .summary-meta {
            font-weight: 400;
            opacity: 0.75;
            margin-left: 8px;
        }

        .prompt-xml-preview {
            margin: 12px 0 0;
            padding: 12px;
            border-radius: 6px;
            background: color-mix(in srgb, var(--vscode-textBlockQuote-background) 65%, transparent);
            border: 1px solid var(--vscode-input-border);
            font-family: var(--vscode-editor-font-family);
            font-size: 12px;
            line-height: 1.5;
            white-space: pre-wrap;
            overflow-x: auto;
            max-height: 360px;
            overflow-y: auto;
        }

        .save-row button {
            flex: 1;
            min-width: 180px;
            padding: 12px 18px;
            font-size: 14px;
        }

        @media (max-width: 700px) {
            body {
                padding: 20px;
            }

            .model-item {
                grid-template-columns: 1fr;
            }

            .model-actions,
            .confirm-actions {
                justify-content: flex-start;
            }
        }
    </style>
</head>
<body>
    <h1>Contextly Workspace Contexts</h1>
    <p>Store reusable AI prompts locally in <code>.contextly.json</code>. Contextly builds a structured prompt from intent, task, context, constraints, and output format so models get clearer instructions.</p>

    <section id="workspaceBar" class="panel workspace-bar is-hidden">
        <label for="workspaceSelect">Workspace Folder</label>
        <select id="workspaceSelect"></select>
    </section>

    <div id="statusBanner" class="banner is-hidden" role="status" aria-live="polite">
        <span id="statusBannerText"></span>
        <button type="button" id="statusDismissBtn" class="banner-dismiss">Dismiss</button>
    </div>

    <section class="panel">
        <div class="toolbar">
            <input class="search" type="text" id="searchInput" placeholder="Search by name, description, or tags">
            <button type="button" class="btn-secondary" id="resetBtn">Clear Form</button>
        </div>
        <div class="model-list" id="modelListContainer"></div>
    </section>

    <section class="panel">
        <div class="form-header">
            <h2 class="form-section-title" id="formTitle">Create New Context</h2>
            <span class="pill pill-stats" id="livePromptStats">~0 tokens • 0 chars</span>
        </div>

        <div id="formError" class="banner banner-error is-hidden" role="alert"></div>

        <input type="hidden" id="originalModelName">

        <div class="section-grid">
            <div class="form-group">
                <label for="modelName">Prompt Name</label>
                <input type="text" id="modelName" placeholder="e.g., Fleet Operations Core">
            </div>

            <div class="form-group">
                <label for="modelDescription">Description</label>
                <input type="text" id="modelDescription" placeholder="What this prompt is for and when to use it">
            </div>
        </div>

        <div class="form-group">
            <label for="modelTags">Tags</label>
            <input type="text" id="modelTags" placeholder="e.g., dax, finance, reporting">
        </div>

        <div class="section-block">
            <div class="section-grid">
                <div class="form-group">
                    <label for="modelIntent">Intent</label>
                    <textarea id="modelIntent" placeholder="Describe the overall purpose of this prompt, such as helping with BI analysis or generating code under workspace conventions."></textarea>
                    <div class="helper-text">Use this for the high-level objective.</div>
                </div>

                <div class="form-group">
                    <label for="modelTask">Task</label>
                    <textarea id="modelTask" placeholder="Describe the concrete job the model should perform when this prompt is used."></textarea>
                    <div class="helper-text">Use this for the exact ask, not the background knowledge.</div>
                </div>
            </div>
        </div>

        <div class="form-group">
            <label for="modelContext">Context</label>
            <textarea id="modelContext" placeholder="Enter schema notes, business rules, repo facts, formatting standards, and domain knowledge the model should rely on..."></textarea>
            <div class="helper-text">Keep the facts here. Keep the ask in Task.</div>
        </div>

        <div class="section-grid">
            <div class="form-group">
                <label for="modelConstraints">Constraints</label>
                <textarea id="modelConstraints" placeholder="- Do not invent table names&#10;- Ask clarifying questions if a KPI definition is missing&#10;- Prefer concise answers"></textarea>
                <div class="helper-text">One rule per line.</div>
            </div>

            <div class="form-group">
                <label for="modelOutputFormat">Output Format</label>
                <textarea id="modelOutputFormat" placeholder="Respond with markdown bullets, then provide code in a fenced block, then list assumptions."></textarea>
                <div class="helper-text">Tell the model how to structure the answer.</div>
            </div>
        </div>

        <details>
            <summary>Advanced Prompt Fields</summary>

            <div class="section-grid advanced-grid">
                <div class="form-group">
                    <label for="modelRole">Role</label>
                    <input type="text" id="modelRole" placeholder="e.g., Senior analytics engineer">
                </div>

                <div class="form-group">
                    <label for="modelSuccessCriteria">Success Criteria</label>
                    <textarea id="modelSuccessCriteria" placeholder="- Answer should be actionable&#10;- Mention assumptions separately&#10;- Preserve naming conventions"></textarea>
                    <div class="helper-text">One success criterion per line.</div>
                </div>
            </div>

            <div class="form-group">
                <label for="modelExamples">Examples</label>
                <textarea id="modelExamples" placeholder="Input: Build a measure for on-time delivery rate&#10;Output: ..."></textarea>
                <div class="helper-text">Optional few-shot examples for especially tricky tasks.</div>
            </div>
        </details>

        <details id="promptPreviewDetails">
            <summary>Prompt XML Preview <span class="summary-meta" id="previewStatsSummary">(~0 tokens • 0 chars)</span></summary>
            <pre class="prompt-xml-preview"><code id="promptPreviewCode"></code></pre>
        </details>

        <div class="save-row">
            <button type="button" class="btn-secondary" id="saveOnlyBtn">Save</button>
            <button type="button" class="btn-primary" id="saveAndCopyBtn">Save &amp; Copy</button>
        </div>
    </section>

    <script nonce="${nonce}">
        (function () {
            const vscode = acquireVsCodeApi();
            const FORBIDDEN_NAMES = new Set(['__proto__', 'constructor', 'prototype']);

            let savedModels = [];
            let activeModelName = '';
            let workspaceFolders = [];
            let activeWorkspaceUri = '';

            const workspaceBar = document.getElementById('workspaceBar');
            const workspaceSelect = document.getElementById('workspaceSelect');
            const statusBanner = document.getElementById('statusBanner');
            const statusBannerText = document.getElementById('statusBannerText');
            const statusDismissBtn = document.getElementById('statusDismissBtn');
            const listContainer = document.getElementById('modelListContainer');
            const formError = document.getElementById('formError');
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
                return singleLine.length <= 140 ? singleLine : singleLine.slice(0, 137) + '...';
            }

            function formatTimestamp(timestamp) {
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

            function showStatusBanner(text, kind) {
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
                }
            }

            function setFormError(message) {
                if (!message) {
                    formError.textContent = '';
                    formError.classList.add('is-hidden');
                    return;
                }

                formError.textContent = message;
                formError.classList.remove('is-hidden');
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

                if (!formError.classList.contains('is-hidden') && draft.name && draft.context && !FORBIDDEN_NAMES.has(draft.name)) {
                    setFormError('');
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
                formTitle.textContent = 'Create New Context';
                setFormError('');
                updateLivePreview();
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
                formTitle.textContent = 'Edit Context: ' + model.name;
                setFormError('');
                updateLivePreview();
                window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });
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
                        model.task || '',
                        (model.constraints || []).join(' '),
                        model.outputFormat || '',
                        (model.successCriteria || []).join(' '),
                        model.context || '',
                        model.examples || ''
                    ].join(' ').toLowerCase();
                    return haystack.includes(query);
                });

                if (filteredModels.length === 0) {
                    listContainer.innerHTML = '<div class="empty-state">' +
                        (savedModels.length === 0
                            ? 'No contexts saved in this workspace yet. Create one below.'
                            : 'No contexts match your search.') +
                        '</div>';
                    return;
                }

                listContainer.innerHTML = filteredModels.map(function (model) {
                    const statsLabel = formatStatsLabel(buildPrompt(model));
                    const activeBadge = model.name === activeModelName
                        ? '<span class="pill pill-active">Active</span>'
                        : '';
                    const statsPill = '<span class="pill pill-stats">' + escapeHtml(statsLabel) + '</span>';
                    const tags = (model.tags || []).map(function (tag) {
                        return '<span class="pill">' + escapeHtml(tag) + '</span>';
                    }).join('');
                    const meta = [
                        model.updatedAt ? 'Updated: ' + escapeHtml(formatTimestamp(model.updatedAt)) : '',
                        model.lastUsedAt ? 'Last used: ' + escapeHtml(formatTimestamp(model.lastUsedAt)) : ''
                    ].filter(Boolean).join(' | ');
                    const safeName = escapeHtml(model.name);

                    return '<div class="model-item">' +
                        '<div class="model-main">' +
                            '<div class="model-title-row">' +
                                '<span class="model-name">' + safeName + '</span>' +
                                activeBadge +
                                statsPill +
                                tags +
                            '</div>' +
                            (model.description ? '<div class="model-description">' + escapeHtml(model.description) + '</div>' : '') +
                            (meta ? '<div class="model-meta">' + meta + '</div>' : '') +
                            (model.intent ? '<div class="model-meta"><strong>Intent:</strong> ' + escapeHtml(model.intent) + '</div>' : '') +
                            (model.task ? '<div class="model-meta"><strong>Task:</strong> ' + escapeHtml(model.task) + '</div>' : '') +
                            '<div class="model-preview">' + escapeHtml(summarizeContext(model.context)) + '</div>' +
                        '</div>' +
                        '<div>' +
                            '<div class="model-actions">' +
                                '<button type="button" class="btn-secondary" data-copy="' + safeName + '">Copy</button>' +
                                '<button type="button" class="btn-secondary" data-chat="' + safeName + '">Open in Chat</button>' +
                                '<button type="button" class="btn-secondary" data-edit="' + safeName + '">Edit</button>' +
                                '<button type="button" class="btn-delete" data-delete="' + safeName + '">Delete</button>' +
                            '</div>' +
                            '<div class="confirm-actions is-hidden">' +
                                '<span>Delete this context?</span>' +
                                '<button type="button" class="btn-danger" data-confirm-yes="' + safeName + '">Yes</button>' +
                                '<button type="button" class="btn-secondary" data-confirm-no="' + safeName + '">No</button>' +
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
                    setFormError('Prompt Name and Context are required.');
                    nameInput.focus();
                    return;
                }

                if (!name) {
                    setFormError('Prompt Name is required.');
                    nameInput.focus();
                    return;
                }

                if (FORBIDDEN_NAMES.has(name)) {
                    setFormError('Prompt Name cannot be a reserved key (__proto__, constructor, prototype).');
                    nameInput.focus();
                    return;
                }

                if (!context) {
                    setFormError('Context is required.');
                    contextInput.focus();
                    return;
                }

                setFormError('');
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
                        originalNameInput.value = message.savedModelName;
                        nameInput.value = message.savedModelName;
                        formTitle.textContent = 'Edit Context: ' + message.savedModelName;
                        updateLivePreview();
                    } else if (message.clearForm) {
                        clearForm();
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

            searchInput.addEventListener('input', renderModels);
            workspaceSelect.addEventListener('change', function () {
                vscode.postMessage({
                    command: 'selectWorkspaceFolder',
                    workspaceUri: workspaceSelect.value
                });
            });
            statusDismissBtn.addEventListener('click', function () {
                statusBanner.classList.add('is-hidden');
            });
            document.getElementById('resetBtn').addEventListener('click', clearForm);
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
