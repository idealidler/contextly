import * as assert from 'assert';
import * as fs from 'fs';
import * as os from 'os';
import * as path from 'path';
import * as vscode from 'vscode';
import {
    ACTIVE_MODEL_STATE_KEY,
    ContextlyHostApi,
    QuickPickModelItem,
    SELECTED_WORKSPACE_STATE_KEY,
    setupContextly
} from '../extension';
import { buildPrompt } from '../prompt';
import { createEmptyRulesFile, getModels, readRulesFile, setModelEntry, writeRulesFile } from '../storage';
import type { HostToWebviewMessage } from '../types';

class MemoryMemento implements vscode.Memento {
    private readonly store = new Map<string, unknown>();

    keys(): readonly string[] {
        return Array.from(this.store.keys());
    }

    get<T>(key: string): T | undefined;
    get<T>(key: string, defaultValue: T): T;
    get<T>(key: string, defaultValue?: T): T | undefined {
        if (!this.store.has(key)) {
            return defaultValue;
        }
        return this.store.get(key) as T;
    }

    async update(key: string, value: unknown): Promise<void> {
        if (value === undefined) {
            this.store.delete(key);
            return;
        }
        this.store.set(key, value);
    }
}

function createWorkspaceFolder(dirPath: string, index = 0): vscode.WorkspaceFolder {
    return {
        uri: vscode.Uri.file(dirPath),
        name: path.basename(dirPath),
        index
    };
}

interface MockQuickPickHandle {
    instance: vscode.QuickPick<QuickPickModelItem>;
    triggerAccept(item: QuickPickModelItem): Promise<void>;
    triggerButton(item: QuickPickModelItem, buttonIndex: number): Promise<void>;
    isDisposed(): boolean;
}

function createMockQuickPick(): MockQuickPickHandle {
    const acceptEmitter = new vscode.EventEmitter<void>();
    const buttonEmitter = new vscode.EventEmitter<vscode.QuickPickItemButtonEvent<QuickPickModelItem>>();
    const hideEmitter = new vscode.EventEmitter<void>();
    let disposed = false;

    const qp: Partial<vscode.QuickPick<QuickPickModelItem>> = {
        items: [],
        selectedItems: [],
        activeItems: [],
        placeholder: '',
        matchOnDescription: false,
        matchOnDetail: false,
        onDidAccept: acceptEmitter.event,
        onDidTriggerItemButton: buttonEmitter.event,
        onDidHide: hideEmitter.event,
        show() {},
        hide() {
            hideEmitter.fire();
        },
        dispose() {
            disposed = true;
            acceptEmitter.dispose();
            buttonEmitter.dispose();
            hideEmitter.dispose();
        }
    };

    return {
        instance: qp as vscode.QuickPick<QuickPickModelItem>,
        async triggerAccept(item: QuickPickModelItem) {
            (qp as { selectedItems: readonly QuickPickModelItem[] }).selectedItems = [item];
            acceptEmitter.fire();
            await new Promise(resolve => setTimeout(resolve, 25));
        },
        async triggerButton(item: QuickPickModelItem, buttonIndex: number) {
            const button = item.buttons?.[buttonIndex];
            if (!button) {
                throw new Error(`Button ${buttonIndex} missing on item ${item.label}`);
            }
            buttonEmitter.fire({ item, button });
            await new Promise(resolve => setTimeout(resolve, 25));
        },
        isDisposed: () => disposed
    };
}

interface MockWebviewPanelHandle {
    panel: vscode.WebviewPanel;
    postedMessages: HostToWebviewMessage[];
    revealCount: number;
    disposed: boolean;
    receiveMessage(message: unknown): Promise<void>;
    simulateDispose(): void;
}

async function waitForCondition(predicate: () => boolean, timeoutMs = 3000): Promise<void> {
    const start = Date.now();
    while (!predicate()) {
        if (Date.now() - start > timeoutMs) {
            throw new Error('Timed out waiting for async handler');
        }
        await new Promise(resolve => setTimeout(resolve, 10));
    }
}

function createMockWebviewPanel(): MockWebviewPanelHandle {
    const disposeEmitter = new vscode.EventEmitter<void>();
    const messageEmitter = new vscode.EventEmitter<unknown>();
    const postedMessages: HostToWebviewMessage[] = [];
    let htmlValue = '';

    const handle: MockWebviewPanelHandle = {
        panel: undefined as unknown as vscode.WebviewPanel,
        postedMessages,
        revealCount: 0,
        disposed: false,
        async receiveMessage(message: unknown) {
            const beforeCount = postedMessages.length;
            messageEmitter.fire(message);
            await waitForCondition(() => postedMessages.length > beforeCount);
        },
        simulateDispose() {
            handle.disposed = true;
            disposeEmitter.fire();
        }
    };

    const webview: Partial<vscode.Webview> = {
        get html() {
            return htmlValue;
        },
        set html(value: string) {
            htmlValue = value;
        },
        onDidReceiveMessage: messageEmitter.event,
        async postMessage(message: HostToWebviewMessage) {
            postedMessages.push(message);
            return true;
        }
    };

    const panel: Partial<vscode.WebviewPanel> = {
        webview: webview as vscode.Webview,
        onDidDispose: disposeEmitter.event,
        reveal() {
            handle.revealCount += 1;
        },
        dispose() {
            handle.disposed = true;
            disposeEmitter.fire();
            disposeEmitter.dispose();
            messageEmitter.dispose();
        }
    };

    handle.panel = panel as vscode.WebviewPanel;
    return handle;
}

function createTestHost(initialFolders: vscode.WorkspaceFolder[]) {
    let folders: readonly vscode.WorkspaceFolder[] | undefined = initialFolders;
    const infoMessages: string[] = [];
    const warningMessages: { message: string; modal?: boolean }[] = [];
    const errorMessages: string[] = [];
    const clipboardWrites: string[] = [];
    const executedCommands: { command: string; args: unknown[] }[] = [];
    const quickPicks: MockQuickPickHandle[] = [];
    const webviewPanels: MockWebviewPanelHandle[] = [];
    const webviewCreateOptions: {
        viewType: string;
        options?: vscode.WebviewPanelOptions & vscode.WebviewOptions;
    }[] = [];

    let nextWarningResponse: string | undefined;
    let nextWorkspacePick: vscode.WorkspaceFolder | undefined;
    let shouldFailClipboard = false;
    let shouldFailChatCommand = false;

    const statusBars: vscode.StatusBarItem[] = [];

    const host: ContextlyHostApi = {
        getWorkspaceFolders: () => folders,
        fs: vscode.workspace.fs,
        createStatusBarItem() {
            const item: Partial<vscode.StatusBarItem> = {
                text: '',
                tooltip: '',
                command: undefined,
                show() {},
                hide() {},
                dispose() {}
            };
            const cast = item as vscode.StatusBarItem;
            statusBars.push(cast);
            return cast;
        },
        createQuickPick<T extends vscode.QuickPickItem>() {
            const handle = createMockQuickPick();
            quickPicks.push(handle);
            return handle.instance as unknown as vscode.QuickPick<T>;
        },
        createWebviewPanel(viewType, _title, _showOptions, options) {
            webviewCreateOptions.push({ viewType, options });
            const handle = createMockWebviewPanel();
            webviewPanels.push(handle);
            return handle.panel;
        },
        async showWorkspaceFolderPick() {
            return nextWorkspacePick;
        },
        async showInformationMessage(message: string) {
            infoMessages.push(message);
            return undefined;
        },
        async showWarningMessage(
            message: string,
            optionsOrItem?: vscode.MessageOptions | string
        ) {
            const modal = typeof optionsOrItem === 'object' && optionsOrItem !== null
                ? optionsOrItem.modal
                : false;
            warningMessages.push({ message, modal });
            return nextWarningResponse as never;
        },
        async showErrorMessage(message: string) {
            errorMessages.push(message);
            return undefined;
        },
        registerCommand() {
            return { dispose() {} };
        },
        async executeCommand<T = unknown>(command: string, ...args: unknown[]): Promise<T> {
            executedCommands.push({ command, args });
            if (command === 'workbench.action.chat.open' && shouldFailChatCommand) {
                throw new Error('Chat unavailable');
            }
            return undefined as T;
        },
        async writeClipboard(text: string) {
            if (shouldFailClipboard) {
                throw new Error('Clipboard unavailable');
            }
            clipboardWrites.push(text);
        }
    };

    return {
        host,
        setFolders(next: readonly vscode.WorkspaceFolder[] | undefined) {
            folders = next;
        },
        setNextWarningResponse(value: string | undefined) {
            nextWarningResponse = value;
        },
        setNextWorkspacePick(folder: vscode.WorkspaceFolder | undefined) {
            nextWorkspacePick = folder;
        },
        setShouldFailClipboard(value: boolean) {
            shouldFailClipboard = value;
        },
        setShouldFailChatCommand(value: boolean) {
            shouldFailChatCommand = value;
        },
        infoMessages,
        warningMessages,
        errorMessages,
        clipboardWrites,
        executedCommands,
        quickPicks,
        webviewPanels,
        webviewCreateOptions,
        statusBars
    };
}

suite('Contextly Extension Integration Suite', () => {
    const tempDirs: string[] = [];

    function makeTempWorkspaceDir(): string {
        const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'contextly-test-'));
        tempDirs.push(dir);
        return dir;
    }

    teardown(() => {
        while (tempDirs.length > 0) {
            const dir = tempDirs.pop();
            if (dir && fs.existsSync(dir)) {
                fs.rmSync(dir, { recursive: true, force: true });
            }
        }
    });

    test('activates lazily on command and registers all Contextly commands in VS Code', async () => {
        const ext = vscode.extensions.getExtension('idealidler.contextly');
        assert.ok(ext, 'Expected idealidler.contextly extension to be present');

        const pkgJson = ext.packageJSON as { activationEvents?: string[] };
        assert.deepStrictEqual(pkgJson.activationEvents, ['workspaceContains:.contextly.json']);

        await vscode.commands.executeCommand('contextly.openDashboard');
        assert.strictEqual(ext.isActive, true);

        const commands = await vscode.commands.getCommands(true);
        assert.ok(commands.includes('contextly.selectModel'));
        assert.ok(commands.includes('contextly.insertActiveModel'));
        assert.ok(commands.includes('contextly.openDashboard'));
    });

    test('readRulesFile and writeRulesFile work with real vscode.workspace.fs including FileNotFound', async () => {
        const wsDir = makeTempWorkspaceDir();
        const rulesUri = vscode.Uri.joinPath(vscode.Uri.file(wsDir), '.contextly.json');

        const missingRules = await readRulesFile(vscode.workspace.fs, rulesUri);
        assert.deepStrictEqual(getModels(missingRules), []);

        const rules = createEmptyRulesFile();
        setModelEntry(rules, 'RealFsModel', {
            context: 'Real VS Code FS round-trip',
            tags: ['fs']
        });
        await writeRulesFile(vscode.workspace.fs, rulesUri, rules);

        const loaded = await readRulesFile(vscode.workspace.fs, rulesUri);
        const models = getModels(loaded);
        assert.strictEqual(models.length, 1);
        assert.strictEqual(models[0].name, 'RealFsModel');
        assert.strictEqual(models[0].context, 'Real VS Code FS round-trip');
    });

    test('persists activeModelName in workspaceState and restores status bar across activations', async () => {
        const wsDir = makeTempWorkspaceDir();
        const rulesPath = path.join(wsDir, '.contextly.json');
        fs.writeFileSync(
            rulesPath,
            JSON.stringify({
                models: {
                    Alpha: { context: 'Alpha context', tags: ['core'] }
                }
            }),
            'utf8'
        );

        const workspaceState = new MemoryMemento();
        const subscriptions1: vscode.Disposable[] = [];
        const env1 = createTestHost([createWorkspaceFolder(wsDir)]);
        const ctrl1 = setupContextly(
            { subscriptions: subscriptions1, workspaceState },
            env1.host,
            { registerCommands: false }
        );

        assert.strictEqual(ctrl1.getStatusBarItem().text, '$(symbol-key) Contextly');

        await ctrl1.selectModel();
        assert.strictEqual(env1.quickPicks.length, 1);
        const qp = env1.quickPicks[0];
        const alphaItem = qp.instance.items.find(i => i.modelName === 'Alpha');
        assert.ok(alphaItem);
        assert.strictEqual(alphaItem.buttons?.length, 2);
        assert.ok(alphaItem.description?.includes('tokens •'));
        assert.ok(alphaItem.description?.includes('chars'));

        await qp.triggerAccept(alphaItem);
        assert.strictEqual(qp.isDisposed(), true);
        assert.strictEqual(workspaceState.get<string>(ACTIVE_MODEL_STATE_KEY), 'Alpha');
        assert.strictEqual(ctrl1.getStatusBarItem().text, '$(symbol-key) Contextly: Alpha');
        assert.strictEqual(env1.clipboardWrites.length, 1);
        assert.ok(env1.clipboardWrites[0].includes('<name>Alpha</name>'));

        // Simulate VS Code reload with same workspaceState
        const subscriptions2: vscode.Disposable[] = [];
        const env2 = createTestHost([createWorkspaceFolder(wsDir)]);
        const ctrl2 = setupContextly(
            { subscriptions: subscriptions2, workspaceState },
            env2.host,
            { registerCommands: false }
        );

        assert.strictEqual(ctrl2.getActiveModelName(), 'Alpha');
        assert.strictEqual(ctrl2.getStatusBarItem().text, '$(symbol-key) Contextly: Alpha');
    });

    test('QuickPick inline buttons execute Copy and Open in Copilot Chat, and insertActiveModel handles missing/valid models', async () => {
        const wsDir = makeTempWorkspaceDir();
        fs.writeFileSync(
            path.join(wsDir, '.contextly.json'),
            JSON.stringify({
                models: {
                    Beta: { context: 'Beta context' }
                }
            }),
            'utf8'
        );

        const workspaceState = new MemoryMemento();
        const env = createTestHost([createWorkspaceFolder(wsDir)]);
        const ctrl = setupContextly(
            { subscriptions: [], workspaceState },
            env.host,
            { registerCommands: false }
        );

        // insertActiveModel without active model falls back to QuickPick
        await ctrl.insertActiveModel();
        assert.strictEqual(env.quickPicks.length, 1);

        const betaItem = env.quickPicks[0].instance.items.find(i => i.modelName === 'Beta');
        assert.ok(betaItem);

        // Trigger inline "Open in Copilot Chat" button (index 1)
        await env.quickPicks[0].triggerButton(betaItem, 1);
        assert.strictEqual(env.executedCommands.length, 1);
        assert.strictEqual(env.executedCommands[0].command, 'workbench.action.chat.open');
        assert.strictEqual(ctrl.getActiveModelName(), 'Beta');

        // insertActiveModel with active model opens chat directly; if chat fails, falls back to clipboard
        env.setShouldFailChatCommand(true);
        await ctrl.insertActiveModel();
        assert.strictEqual(env.clipboardWrites.length, 1);
        assert.strictEqual(env.warningMessages.length, 1);

        // Clipboard failure inside chat fallback does not throw
        env.setShouldFailClipboard(true);
        await ctrl.insertActiveModel();
        assert.ok(env.errorMessages.some(msg => msg.includes('Could not open chat or write')));
        env.setShouldFailClipboard(false);
        env.setShouldFailChatCommand(false);

        // If active model was deleted externally, insertActiveModel clears state and warns
        fs.writeFileSync(path.join(wsDir, '.contextly.json'), JSON.stringify({ models: {} }), 'utf8');
        await ctrl.insertActiveModel();
        assert.strictEqual(ctrl.getActiveModelName(), '');
        assert.strictEqual(workspaceState.get<string>(ACTIVE_MODEL_STATE_KEY), '');
        assert.ok(env.warningMessages.some(w => w.message.includes('no longer exists')));
    });

    test('openDashboard enforces guards, singleton reveal, CSP, keep-open Save/Save&Copy, rename confirmation, deferred delete, and multi-root switching', async () => {
        const ws1 = makeTempWorkspaceDir();
        const ws2 = makeTempWorkspaceDir();
        fs.writeFileSync(
            path.join(ws1, '.contextly.json'),
            JSON.stringify({
                models: {
                    Existing: { context: 'Existing context' }
                }
            }),
            'utf8'
        );
        fs.writeFileSync(
            path.join(ws2, '.contextly.json'),
            JSON.stringify({
                models: {
                    SecondRootModel: 'Legacy string in root 2'
                }
            }),
            'utf8'
        );

        const workspaceState = new MemoryMemento();
        const subscriptions: vscode.Disposable[] = [];
        const env = createTestHost([]);
        const ctrl = setupContextly(
            { subscriptions, workspaceState },
            env.host,
            { registerCommands: false }
        );

        // No workspace folder open -> showErrorMessage and no panel
        await ctrl.openDashboard();
        assert.strictEqual(env.webviewPanels.length, 0);
        assert.ok(env.errorMessages.some(msg => msg.includes('open a workspace/folder')));

        // Corrupted .contextly.json -> error shown, never swallowed, no panel opened
        const corruptDir = makeTempWorkspaceDir();
        const corruptFile = path.join(corruptDir, '.contextly.json');
        fs.writeFileSync(corruptFile, '{ invalid json', 'utf8');
        env.setFolders([createWorkspaceFolder(corruptDir)]);
        await ctrl.openDashboard();
        assert.strictEqual(env.webviewPanels.length, 0);
        assert.ok(env.errorMessages.some(msg => msg.includes('invalid JSON')));
        assert.strictEqual(fs.readFileSync(corruptFile, 'utf8'), '{ invalid json');

        // Multi-root openDashboard -> creates singleton panel with strict options
        env.setFolders([createWorkspaceFolder(ws1, 0), createWorkspaceFolder(ws2, 1)]);
        await ctrl.openDashboard();
        assert.strictEqual(env.webviewPanels.length, 1);
        assert.deepStrictEqual(env.webviewCreateOptions[0].options, {
            enableScripts: true,
            localResourceRoots: []
        });
        const panelHandle = env.webviewPanels[0];
        assert.ok(panelHandle.panel.webview.html.includes('Content-Security-Policy'));
        assert.ok(subscriptions.includes(panelHandle.panel));

        // Ready -> Init handshake
        await panelHandle.receiveMessage({ command: 'ready' });
        const initMsg = panelHandle.postedMessages.at(-1);
        assert.ok(initMsg && initMsg.command === 'init');
        assert.strictEqual(initMsg.models.length, 1);
        assert.strictEqual(initMsg.models[0].name, 'Existing');
        assert.strictEqual(initMsg.workspaceFolders.length, 2);

        // Singleton reveal when called again
        await ctrl.openDashboard();
        assert.strictEqual(env.webviewPanels.length, 1);
        assert.strictEqual(panelHandle.revealCount, 1);

        // Save only (keeps panel open, does not write clipboard)
        await panelHandle.receiveMessage({
            command: 'saveModel',
            copyAfterSave: false,
            originalModelName: '',
            modelName: 'CreatedOnly',
            modelDescription: 'Desc',
            modelTags: 'one, two',
            modelIntent: '',
            modelRole: '',
            modelTask: '',
            modelConstraints: '',
            modelOutputFormat: '',
            modelContext: 'Created context body',
            modelSuccessCriteria: '',
            modelExamples: ''
        });
        assert.strictEqual(panelHandle.disposed, false);
        assert.strictEqual(env.clipboardWrites.length, 0);
        const afterSaveMsg = panelHandle.postedMessages.at(-1);
        assert.ok(afterSaveMsg && afterSaveMsg.command === 'modelsUpdated');
        assert.strictEqual(afterSaveMsg.savedModelName, 'CreatedOnly');
        assert.ok(afterSaveMsg.models.some(m => m.name === 'CreatedOnly'));

        // Save & Copy (keeps panel open, writes prompt to clipboard)
        await panelHandle.receiveMessage({
            command: 'saveModel',
            copyAfterSave: true,
            originalModelName: 'CreatedOnly',
            modelName: 'CreatedOnly',
            modelDescription: 'Desc',
            modelTags: 'one, two',
            modelIntent: '',
            modelRole: '',
            modelTask: '',
            modelConstraints: '',
            modelOutputFormat: '',
            modelContext: 'Updated context body',
            modelSuccessCriteria: '',
            modelExamples: ''
        });
        assert.strictEqual(panelHandle.disposed, false);
        assert.strictEqual(env.clipboardWrites.length, 1);
        const savedDisk = JSON.parse(fs.readFileSync(path.join(ws1, '.contextly.json'), 'utf8')) as {
            models: Record<string, { context: string }>;
        };
        assert.strictEqual(savedDisk.models.CreatedOnly.context, 'Updated context body');

        // Rename onto Existing without confirming -> cancelled, Existing intact
        env.setNextWarningResponse(undefined);
        await panelHandle.receiveMessage({
            command: 'saveModel',
            copyAfterSave: false,
            originalModelName: 'CreatedOnly',
            modelName: 'Existing',
            modelDescription: '',
            modelTags: '',
            modelIntent: '',
            modelRole: '',
            modelTask: '',
            modelConstraints: '',
            modelOutputFormat: '',
            modelContext: 'Should not overwrite',
            modelSuccessCriteria: '',
            modelExamples: ''
        });
        assert.strictEqual(env.warningMessages.at(-1)?.modal, true);
        const afterCancelDisk = JSON.parse(fs.readFileSync(path.join(ws1, '.contextly.json'), 'utf8')) as {
            models: Record<string, { context: string }>;
        };
        assert.strictEqual(afterCancelDisk.models.Existing.context, 'Existing context');
        assert.ok(afterCancelDisk.models.CreatedOnly);

        // Rename onto Existing with 'Overwrite' -> overwrites Existing and removes CreatedOnly
        env.setNextWarningResponse('Overwrite');
        await panelHandle.receiveMessage({
            command: 'saveModel',
            copyAfterSave: false,
            originalModelName: 'CreatedOnly',
            modelName: 'Existing',
            modelDescription: '',
            modelTags: '',
            modelIntent: '',
            modelRole: '',
            modelTask: '',
            modelConstraints: '',
            modelOutputFormat: '',
            modelContext: 'Overwritten context',
            modelSuccessCriteria: '',
            modelExamples: ''
        });
        const afterOverwriteDisk = JSON.parse(fs.readFileSync(path.join(ws1, '.contextly.json'), 'utf8')) as {
            models: Record<string, { context: string }>;
        };
        assert.strictEqual(afterOverwriteDisk.models.Existing.context, 'Overwritten context');
        assert.strictEqual(afterOverwriteDisk.models.CreatedOnly, undefined);

        // Direct Copy and Open in Chat from Dashboard
        await panelHandle.receiveMessage({ command: 'copyModel', modelName: 'Existing' });
        assert.strictEqual(env.clipboardWrites.length, 2);
        assert.strictEqual(
            env.clipboardWrites[1],
            buildPrompt({
                name: 'Existing',
                context: 'Overwritten context',
                description: '',
                tags: [],
                intent: '',
                role: '',
                task: '',
                constraints: [],
                outputFormat: '',
                examples: '',
                successCriteria: []
            })
        );

        await panelHandle.receiveMessage({ command: 'openInChat', modelName: 'Existing' });
        assert.strictEqual(env.executedCommands.at(-1)?.command, 'workbench.action.chat.open');

        // Delete confirms persistence via modelsUpdated and clears activeModelName
        await panelHandle.receiveMessage({ command: 'deleteModel', modelName: 'Existing' });
        const afterDeleteMsg = panelHandle.postedMessages.at(-1);
        assert.ok(afterDeleteMsg && afterDeleteMsg.command === 'modelsUpdated');
        assert.strictEqual(afterDeleteMsg.deletedModelName, 'Existing');
        assert.strictEqual(afterDeleteMsg.models.length, 0);
        assert.strictEqual(ctrl.getActiveModelName(), '');

        // Multi-root workspace switch persists SELECTED_WORKSPACE_STATE_KEY
        const ws2Uri = createWorkspaceFolder(ws2, 1).uri.toString();
        await panelHandle.receiveMessage({
            command: 'selectWorkspaceFolder',
            workspaceUri: ws2Uri
        });
        assert.strictEqual(workspaceState.get<string>(SELECTED_WORKSPACE_STATE_KEY), ws2Uri);
        const switchedMsg = panelHandle.postedMessages.at(-1);
        assert.ok(switchedMsg && switchedMsg.command === 'init');
        assert.strictEqual(switchedMsg.activeWorkspaceUri, ws2Uri);
        assert.strictEqual(switchedMsg.models[0].name, 'SecondRootModel');

        // Dispose clears singleton panel so next openDashboard creates a new panel
        panelHandle.simulateDispose();
        assert.strictEqual(ctrl.getDashboardPanel(), undefined);
        await ctrl.openDashboard();
        assert.strictEqual(env.webviewPanels.length, 2);
    });
});
