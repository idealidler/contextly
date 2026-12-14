import * as assert from 'assert';
import {
    buildPrompt,
    estimateTokens,
    getPromptStats,
    indentBlock,
    normalizeModel,
    parseMultilineList,
    parseTags,
    summarizeContext,
    toStoredModel
} from '../prompt';
import {
    ContextlyStorageError,
    createEmptyRulesFile,
    deleteModelEntry,
    getModelEntry,
    getModels,
    hasModel,
    isSafeModelName,
    parseRulesContent,
    parseWebviewMessage,
    readRulesFile,
    serializeRulesContent,
    setModelEntry,
    writeRulesFile
} from '../storage';
import { generateNonce, getDashboardHtml } from '../webview';

suite('Contextly Core & Security Unit Suite', () => {
    suite('Storage Parsing, Validation & Error Paths', () => {
        test('returns empty rules on FileNotFound from workspace.fs', async () => {
            const fakeFs = {
                async readFile() {
                    const err = new Error('File not found') as Error & { code: string };
                    err.code = 'FileNotFound';
                    throw err;
                },
                async writeFile() {
                    throw new Error('Should not write');
                }
            };

            const rules = await readRulesFile(fakeFs, 'file:///workspace/.contextly.json');
            assert.deepStrictEqual(Object.keys(rules.models), []);
            assert.strictEqual(Object.getPrototypeOf(rules.models), null);
        });

        test('throws READ_FAILED on non-FileNotFound fs error', async () => {
            const fakeFs = {
                async readFile() {
                    const err = new Error('EACCES') as Error & { code: string };
                    err.code = 'NoPermissions';
                    throw err;
                },
                async writeFile() {}
            };

            await assert.rejects(
                () => readRulesFile(fakeFs, 'file:///workspace/.contextly.json'),
                (err: unknown) =>
                    err instanceof ContextlyStorageError && err.code === 'READ_FAILED'
            );
        });

        test('throws INVALID_JSON on corrupted JSON', () => {
            assert.throws(
                () => parseRulesContent('{ "models": { broken json'),
                (err: unknown) =>
                    err instanceof ContextlyStorageError && err.code === 'INVALID_JSON'
            );
        });

        test('throws INVALID_SCHEMA on non-object root (null, array, primitive)', () => {
            for (const raw of ['null', '[]', '"hello"', '42', 'true']) {
                assert.throws(
                    () => parseRulesContent(raw),
                    (err: unknown) =>
                        err instanceof ContextlyStorageError && err.code === 'INVALID_SCHEMA',
                    `Expected INVALID_SCHEMA for root: ${raw}`
                );
            }
        });

        test('throws INVALID_SCHEMA when models field is missing or non-object', () => {
            for (const raw of ['{}', '{"models":null}', '{"models":[]}', '{"models":"bad"}', '{"models":123}']) {
                assert.throws(
                    () => parseRulesContent(raw),
                    (err: unknown) =>
                        err instanceof ContextlyStorageError && err.code === 'INVALID_SCHEMA',
                    `Expected INVALID_SCHEMA for models: ${raw}`
                );
            }
        });

        test('throws INVALID_SCHEMA when a model entry has invalid type or invalid context field', () => {
            assert.throws(
                () => parseRulesContent('{"models":{"bad":123}}'),
                (err: unknown) => err instanceof ContextlyStorageError && err.code === 'INVALID_SCHEMA'
            );
            assert.throws(
                () => parseRulesContent('{"models":{"bad":{"context":42}}}'),
                (err: unknown) => err instanceof ContextlyStorageError && err.code === 'INVALID_SCHEMA'
            );
        });

        test('supports legacy string models alongside structured models', () => {
            const rules = parseRulesContent(JSON.stringify({
                models: {
                    LegacyOne: 'Always use strict SQL aliases.',
                    ModernTwo: {
                        context: 'Use TypeScript strict mode.',
                        description: 'TS rules',
                        tags: ['ts', 'lint'],
                        constraints: ['No any']
                    }
                }
            }));

            const models = getModels(rules);
            assert.strictEqual(models.length, 2);
            assert.strictEqual(models[0].name, 'LegacyOne');
            assert.strictEqual(models[0].context, 'Always use strict SQL aliases.');
            assert.deepStrictEqual(models[0].tags, []);
            assert.strictEqual(models[1].name, 'ModernTwo');
            assert.deepStrictEqual(models[1].tags, ['ts', 'lint']);
            assert.deepStrictEqual(models[1].constraints, ['No any']);
        });

        test('prevents prototype pollution and rejects forbidden keys (__proto__, constructor, prototype)', () => {
            const maliciousJson = '{"models":{"__proto__":{"context":"pwned"},"constructor":{"context":"pwned"},"prototype":{"context":"pwned"},"SafeModel":{"context":"ok"}}}';
            const rules = parseRulesContent(maliciousJson);

            assert.strictEqual(({} as Record<string, unknown>).context, undefined);
            assert.strictEqual(Object.getPrototypeOf(rules.models), null);
            assert.strictEqual(hasModel(rules, '__proto__'), false);
            assert.strictEqual(hasModel(rules, 'constructor'), false);
            assert.strictEqual(hasModel(rules, 'prototype'), false);
            assert.strictEqual(hasModel(rules, 'toString'), false);
            assert.strictEqual(getModelEntry(rules, '__proto__'), undefined);
            assert.strictEqual(getModelEntry(rules, 'constructor'), undefined);
            assert.strictEqual(getModelEntry(rules, 'prototype'), undefined);
            assert.strictEqual(hasModel(rules, 'SafeModel'), true);
            assert.deepStrictEqual(getModels(rules).map(m => m.name), ['SafeModel']);

            for (const forbidden of ['__proto__', 'constructor', 'prototype', '', '   ']) {
                assert.strictEqual(isSafeModelName(forbidden), false);
                assert.throws(
                    () => setModelEntry(rules, forbidden, { context: 'bad' }),
                    (err: unknown) =>
                        err instanceof ContextlyStorageError && err.code === 'INVALID_MODEL_NAME'
                );
                assert.throws(
                    () => deleteModelEntry(rules, forbidden),
                    (err: unknown) =>
                        err instanceof ContextlyStorageError && err.code === 'INVALID_MODEL_NAME'
                );
            }
        });

        test('round-trips async writeRulesFile and readRulesFile with Uint8Array', async () => {
            const store = new Map<string, Uint8Array>();
            const uri = 'file:///ws/.contextly.json';
            const fakeFs = {
                async readFile(target: string) {
                    const data = store.get(target);
                    if (!data) {
                        const err = new Error('Not found') as Error & { code: string };
                        err.code = 'FileNotFound';
                        throw err;
                    }
                    return data;
                },
                async writeFile(target: string, content: Uint8Array) {
                    store.set(target, content);
                }
            };

            const rules = createEmptyRulesFile();
            setModelEntry(rules, 'Analytics', {
                context: 'DAX <> operator\nLine 2 & "quotes"',
                tags: ['dax', 'bi']
            });

            await writeRulesFile(fakeFs, uri, rules);
            const loaded = await readRulesFile(fakeFs, uri);
            const models = getModels(loaded);
            assert.strictEqual(models.length, 1);
            assert.strictEqual(models[0].name, 'Analytics');
            assert.strictEqual(models[0].context, 'DAX <> operator\nLine 2 & "quotes"');
            assert.deepStrictEqual(models[0].tags, ['dax', 'bi']);
        });

        test('validates incoming webview messages safely', () => {
            assert.strictEqual(parseWebviewMessage(null), null);
            assert.strictEqual(parseWebviewMessage('ready'), null);
            assert.strictEqual(parseWebviewMessage([]), null);
            assert.strictEqual(parseWebviewMessage({ command: 'unknown' }), null);
            assert.strictEqual(parseWebviewMessage({ command: 'deleteModel', modelName: '__proto__' }), null);
            assert.strictEqual(parseWebviewMessage({ command: 'copyModel', modelName: 'constructor' }), null);
            assert.strictEqual(parseWebviewMessage({ command: 'openInChat', modelName: 'prototype' }), null);
            assert.strictEqual(parseWebviewMessage({ command: 'selectWorkspaceFolder', workspaceUri: '' }), null);

            assert.deepStrictEqual(parseWebviewMessage({ command: 'ready' }), { command: 'ready' });
            assert.deepStrictEqual(
                parseWebviewMessage({ command: 'copyModel', modelName: '  MyModel  ' }),
                { command: 'copyModel', modelName: 'MyModel' }
            );
            assert.deepStrictEqual(
                parseWebviewMessage({ command: 'selectWorkspaceFolder', workspaceUri: 'file:///a' }),
                { command: 'selectWorkspaceFolder', workspaceUri: 'file:///a' }
            );

            const saveMsg = parseWebviewMessage({
                command: 'saveModel',
                copyAfterSave: true,
                modelName: 'Test',
                modelContext: 'Ctx',
                modelTags: 123
            });
            assert.ok(saveMsg && saveMsg.command === 'saveModel');
            assert.strictEqual(saveMsg.copyAfterSave, true);
            assert.strictEqual(saveMsg.modelTags, '');
        });
    });

    suite('Prompt Building, Stats & Special Payloads', () => {
        test('builds structured XML prompt with special characters, DAX <>, Unicode, and newlines', () => {
            const xssAndSpecial = '</script><script>alert(1)</script> & < > " \' DAX <> 🚀\nLine 2';
            const model = normalizeModel('DAX & Core', {
                context: xssAndSpecial,
                description: 'Handles <tags> & Unicode ✓',
                tags: ['dax', 'unicode-✓'],
                intent: 'Verify\nMultiline intent',
                role: 'Engineer',
                task: 'Write measure where Sales <> 0',
                constraints: ['Do not use SUMX unnecessarily', 'Keep <> explicit'],
                outputFormat: 'Markdown',
                successCriteria: ['Accurate'],
                examples: 'Input: A <> B\nOutput: OK'
            });

            const prompt = buildPrompt(model);
            assert.ok(prompt.startsWith('<prompt>\n  <name>DAX & Core</name>'));
            assert.ok(prompt.includes('</script><script>alert(1)</script>'));
            assert.ok(prompt.includes('DAX <> 🚀'));
            assert.ok(prompt.includes('    Line 2'));
            assert.ok(prompt.includes('    - Keep <> explicit'));
            assert.ok(prompt.endsWith('</prompt>'));

            const stats = getPromptStats(model);
            assert.strictEqual(stats.chars, prompt.length);
            assert.strictEqual(stats.tokens, estimateTokens(prompt));
            assert.strictEqual(stats.label, `~${stats.tokens} tokens • ${stats.chars} chars`);
        });

        test('estimateTokens and getPromptStats handle empty and huge (>1MB) payloads', () => {
            assert.strictEqual(estimateTokens(''), 0);
            assert.strictEqual(estimateTokens('abcd'), 1);
            assert.strictEqual(estimateTokens('abcde'), 2);

            const hugeContext = 'A'.repeat(1_200_000);
            const hugeModel = normalizeModel('Huge', hugeContext);
            const prompt = buildPrompt(hugeModel);
            const stats = getPromptStats(hugeModel);

            assert.ok(prompt.length > 1_200_000);
            assert.strictEqual(stats.chars, prompt.length);
            assert.strictEqual(stats.tokens, Math.ceil(prompt.length / 4));
            assert.strictEqual(stats.label, `~${stats.tokens} tokens • ${stats.chars} chars`);

            const serialized = serializeRulesContent({
                models: { Huge: { context: hugeContext } }
            });
            const reparsed = parseRulesContent(serialized);
            assert.strictEqual(getModels(reparsed)[0].context.length, 1_200_000);
        });

        test('helper utilities parse tags, multiline lists, indentBlock, and summarizeContext', () => {
            assert.deepStrictEqual(parseTags(' dax, , finance ,  reporting '), ['dax', 'finance', 'reporting']);
            assert.deepStrictEqual(parseMultilineList('- Rule 1\n* Rule 2\n  \nRule 3'), ['Rule 1', 'Rule 2', 'Rule 3']);
            assert.strictEqual(indentBlock('a\nb', 2), '  a\n  b');
            assert.strictEqual(summarizeContext('short   text', 90), 'short text');
            assert.strictEqual(summarizeContext('x'.repeat(100), 20), `${'x'.repeat(17)}...`);
        });

        test('toStoredModel omits empty optional fields and arrays for minimal prompts', () => {
            const minimal = normalizeModel('Quick', 'Only core context');
            const storedMinimal = toStoredModel(minimal, { updatedAt: '2026-12-14T00:00:00.000Z' });
            assert.deepStrictEqual(storedMinimal, {
                context: 'Only core context',
                description: undefined,
                tags: undefined,
                intent: undefined,
                role: undefined,
                task: undefined,
                constraints: undefined,
                outputFormat: undefined,
                examples: undefined,
                successCriteria: undefined,
                updatedAt: '2026-12-14T00:00:00.000Z',
                lastUsedAt: undefined
            });
            const roundTripped = JSON.parse(serializeRulesContent({ models: { Quick: storedMinimal } })) as {
                models: { Quick: Record<string, unknown> };
            };
            assert.deepStrictEqual(Object.keys(roundTripped.models.Quick), ['context', 'updatedAt']);

            const rich = normalizeModel('Rich', {
                context: 'Core',
                tags: ['a'],
                constraints: ['c1'],
                successCriteria: ['s1']
            });
            const storedRich = toStoredModel(rich);
            assert.deepStrictEqual(storedRich.tags, ['a']);
            assert.deepStrictEqual(storedRich.constraints, ['c1']);
            assert.deepStrictEqual(storedRich.successCriteria, ['s1']);
        });
    });

    suite('Webview HTML CSP, Nonce & Handshake Verification', () => {
        test('generates strict CSP HTML with nonce, progressive disclosure, no inline styles, no raw JSON, and private IIFE', () => {
            const nonce = generateNonce();
            assert.ok(/^[a-f0-9]{32}$/.test(nonce));

            const html = getDashboardHtml(nonce);
            assert.ok(
                html.includes(
                    `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'nonce-${nonce}'; script-src 'nonce-${nonce}';">`
                )
            );
            assert.ok(html.includes(`<style nonce="${nonce}">`));
            assert.ok(html.includes(`<script nonce="${nonce}">`));

            // No inline style="..." attributes anywhere in markup
            assert.strictEqual(/\sstyle\s*=/i.test(html), false);
            // No inline element.style mutations in script
            assert.strictEqual(/\.style\./.test(html), false);

            // Private acquireVsCodeApi inside IIFE + ready handshake
            assert.ok(html.includes('(function () {'));
            assert.ok(html.includes('const vscode = acquireVsCodeApi();'));
            assert.ok(html.includes("vscode.postMessage({ command: 'ready' });"));
            assert.strictEqual(html.includes('let savedModels = []'), true);

            // Single-focus List <-> Editor views & progressive disclosure structure
            assert.ok(html.includes('id="listView"'));
            assert.ok(html.includes('id="editorView" class="editor-panel is-hidden"'));
            assert.ok(html.includes('id="newContextBtn"'));
            assert.ok(html.includes('id="backToListBtn"'));
            assert.ok(html.includes('id="cancelEditBtn"'));
            assert.ok(html.includes('<details id="optionalFieldsDetails" class="disclosure-box">'));
            assert.ok(html.includes('id="optionalSummaryMeta"'));
            assert.ok(html.includes('id="nameFieldError"'));
            assert.ok(html.includes('id="contextFieldError"'));
            assert.ok(html.includes('id="resultCount"'));

            // Core 3 fields sit before optionalFieldsDetails; 8 optional fields sit inside it
            const optionalStart = html.indexOf('id="optionalFieldsDetails"');
            const previewStart = html.indexOf('id="promptPreviewDetails"');
            assert.ok(optionalStart > 0 && previewStart > optionalStart);

            for (const coreId of ['id="modelName"', 'id="modelTags"', 'id="modelContext"']) {
                const pos = html.indexOf(coreId);
                assert.ok(pos > 0 && pos < optionalStart, `Expected ${coreId} before optionalFieldsDetails`);
            }

            for (const optionalId of [
                'id="modelDescription"',
                'id="modelRole"',
                'id="modelIntent"',
                'id="modelTask"',
                'id="modelConstraints"',
                'id="modelOutputFormat"',
                'id="modelSuccessCriteria"',
                'id="modelExamples"'
            ]) {
                const pos = html.indexOf(optionalId);
                assert.ok(
                    pos > optionalStart && pos < previewStart,
                    `Expected ${optionalId} inside optionalFieldsDetails`
                );
            }

            // Search includes model.role
            assert.ok(html.includes("model.role || ''"));

            // Required UI elements: Save & Save & Copy, inline error, XML preview, workspace selector
            assert.ok(html.includes('id="saveOnlyBtn"'));
            assert.ok(html.includes('id="saveAndCopyBtn"'));
            assert.ok(html.includes('id="formError"'));
            assert.ok(html.includes('id="promptPreviewDetails"'));
            assert.ok(html.includes('id="promptPreviewCode"'));
            assert.ok(html.includes('id="livePromptStats"'));
            assert.ok(html.includes('id="workspaceSelect"'));
        });
    });
});
