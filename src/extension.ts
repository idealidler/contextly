import * as vscode from 'vscode';
import {
    buildPrompt,
    getPromptStats,
    normalizeModel,
    parseMultilineList,
    parseTags,
    summarizeContext
} from './prompt';
import {
    ContextlyStorageError,
    deleteModelEntry,
    getModelEntry,
    getModels,
    hasModel,
    isSafeModelName,
    parseWebviewMessage,
    readRulesFile,
    setModelEntry,
    writeRulesFile
} from './storage';
import type {
    HostModelsUpdateMessage,
    HostToWebviewMessage,
    NormalizedModel,
    RulesFile,
    StatusKind,
    StoredModel,
    WorkspaceFolderOption
} from './types';
import { generateNonce, getDashboardHtml } from './webview';

export const ACTIVE_MODEL_STATE_KEY = 'contextly.activeModelName';
export const SELECTED_WORKSPACE_STATE_KEY = 'contextly.selectedWorkspaceUri';

export interface QuickPickModelItem extends vscode.QuickPickItem {
    modelName?: string;
    action: 'manage' | 'switchWorkspace' | 'copy';
}

export interface ContextlyHostApi {
    getWorkspaceFolders(): readonly vscode.WorkspaceFolder[] | undefined;
    readonly fs: vscode.FileSystem;
    createStatusBarItem(alignment?: vscode.StatusBarAlignment, priority?: number): vscode.StatusBarItem;
    createQuickPick<T extends vscode.QuickPickItem>(): vscode.QuickPick<T>;
    createWebviewPanel(
        viewType: string,
        title: string,
        showOptions: vscode.ViewColumn | { readonly viewColumn: vscode.ViewColumn; readonly preserveFocus?: boolean },
        options?: vscode.WebviewPanelOptions & vscode.WebviewOptions
    ): vscode.WebviewPanel;
    showWorkspaceFolderPick(options?: vscode.WorkspaceFolderPickOptions): Thenable<vscode.WorkspaceFolder | undefined>;
    showInformationMessage<T extends string>(message: string, ...items: T[]): Thenable<T | undefined>;
    showWarningMessage<T extends string>(
        message: string,
        options: vscode.MessageOptions,
        ...items: T[]
    ): Thenable<T | undefined>;
    showWarningMessage<T extends string>(message: string, ...items: T[]): Thenable<T | undefined>;
    showErrorMessage<T extends string>(message: string, ...items: T[]): Thenable<T | undefined>;
    registerCommand(command: string, callback: (...args: unknown[]) => unknown): vscode.Disposable;
    executeCommand<T = unknown>(command: string, ...rest: unknown[]): Thenable<T>;
    writeClipboard(text: string): Thenable<void>;
}

function createDefaultHostApi(): ContextlyHostApi {
    return {
        getWorkspaceFolders: () => vscode.workspace.workspaceFolders,
        fs: vscode.workspace.fs,
        createStatusBarItem: (alignment, priority) =>
            vscode.window.createStatusBarItem(alignment, priority),
        createQuickPick: <T extends vscode.QuickPickItem>() =>
            vscode.window.createQuickPick<T>(),
        createWebviewPanel: (viewType, title, showOptions, options) =>
            vscode.window.createWebviewPanel(viewType, title, showOptions, options),
        showWorkspaceFolderPick: options => vscode.window.showWorkspaceFolderPick(options),
        showInformationMessage: <T extends string>(message: string, ...items: T[]) =>
            vscode.window.showInformationMessage(message, ...items),
        showWarningMessage: <T extends string>(
            message: string,
            optionsOrItem?: vscode.MessageOptions | T,
            ...rest: T[]
        ) => {
            if (typeof optionsOrItem === 'object' && optionsOrItem !== null) {
                return vscode.window.showWarningMessage(message, optionsOrItem, ...rest);
            }
            if (optionsOrItem !== undefined) {
                return vscode.window.showWarningMessage(message, optionsOrItem, ...rest);
            }
            return vscode.window.showWarningMessage(message);
        },
        showErrorMessage: <T extends string>(message: string, ...items: T[]) =>
            vscode.window.showErrorMessage(message, ...items),
        registerCommand: (command, callback) =>
            vscode.commands.registerCommand(command, callback),
        executeCommand: <T = unknown>(command: string, ...rest: unknown[]) =>
            vscode.commands.executeCommand<T>(command, ...rest),
        writeClipboard: text => vscode.env.clipboard.writeText(text)
    };
}

export interface ContextlyController {
    selectModel(): Promise<void>;
    insertActiveModel(): Promise<void>;
    openDashboard(): Promise<void>;
    getActiveModelName(): string;
    getDashboardPanel(): vscode.WebviewPanel | undefined;
    getStatusBarItem(): vscode.StatusBarItem;
}

export function setupContextly(
    context: Pick<vscode.ExtensionContext, 'subscriptions' | 'workspaceState'>,
    host: ContextlyHostApi = createDefaultHostApi(),
    options: { registerCommands?: boolean } = {}
): ContextlyController {
    let activeModelName = context.workspaceState.get<string>(ACTIVE_MODEL_STATE_KEY) ?? '';
    let dashboardPanel: vscode.WebviewPanel | undefined;

    const modelButton = host.createStatusBarItem(vscode.StatusBarAlignment.Right, 100);
    modelButton.command = 'contextly.selectModel';

    const applyModelButtonUi = (name: string) => {
        modelButton.text = name
            ? `$(symbol-key) Contextly: ${name}`
            : '$(symbol-key) Contextly';
        modelButton.tooltip = name
            ? `Active context: ${name}`
            : 'Select a context and copy it or send it to chat';
    };

    applyModelButtonUi(activeModelName);
    modelButton.show();
    context.subscriptions.push(modelButton);

    const setActiveModelName = async (modelName?: string): Promise<void> => {
        activeModelName = modelName ?? '';
        applyModelButtonUi(activeModelName);
        await context.workspaceState.update(ACTIVE_MODEL_STATE_KEY, activeModelName);
    };

    const getWorkspaceFolderOptions = (): WorkspaceFolderOption[] =>
        (host.getWorkspaceFolders() ?? []).map(folder => ({
            name: folder.name,
            uri: folder.uri.toString()
        }));

    const resolveActiveWorkspaceFolder = (): vscode.WorkspaceFolder | undefined => {
        const folders = host.getWorkspaceFolders();
        if (!folders || folders.length === 0) {
            return undefined;
        }

        if (folders.length === 1) {
            return folders[0];
        }

        const savedUri = context.workspaceState.get<string>(SELECTED_WORKSPACE_STATE_KEY);
        if (savedUri) {
            const matched = folders.find(folder => folder.uri.toString() === savedUri);
            if (matched) {
                return matched;
            }
        }

        return folders[0];
    };

    const getRulesUri = (folder: vscode.WorkspaceFolder): vscode.Uri =>
        vscode.Uri.joinPath(folder.uri, '.contextly.json');

    const formatStorageErrorMessage = (err: unknown): string => {
        if (err instanceof ContextlyStorageError) {
            return err.message;
        }
        if (err instanceof Error) {
            return err.message;
        }
        return 'Your local .contextly.json file is corrupted.';
    };

    const copyToClipboardSafely = async (text: string): Promise<boolean> => {
        try {
            await host.writeClipboard(text);
            return true;
        } catch {
            return false;
        }
    };

    const touchModelUsage = async (
        rulesUri: vscode.Uri,
        modelName: string
    ): Promise<RulesFile | undefined> => {
        try {
            const rules = await readRulesFile(host.fs, rulesUri);
            const existing = getModelEntry(rules, modelName);
            if (!existing) {
                return rules;
            }

            const normalized = normalizeModel(modelName, existing);
            setModelEntry(rules, modelName, {
                context: normalized.context,
                description: normalized.description || undefined,
                tags: normalized.tags,
                intent: normalized.intent || undefined,
                role: normalized.role || undefined,
                task: normalized.task || undefined,
                constraints: normalized.constraints,
                outputFormat: normalized.outputFormat || undefined,
                examples: normalized.examples || undefined,
                successCriteria: normalized.successCriteria,
                updatedAt: normalized.updatedAt,
                lastUsedAt: new Date().toISOString()
            });
            await writeRulesFile(host.fs, rulesUri, rules);
            return rules;
        } catch {
            return undefined;
        }
    };

    const postToDashboard = async (message: HostToWebviewMessage): Promise<void> => {
        if (!dashboardPanel) {
            return;
        }
        try {
            await dashboardPanel.webview.postMessage(message);
        } catch {
            // Panel may have been disposed concurrently
        }
    };

    const buildDashboardUpdateMessage = (
        command: 'init' | 'modelsUpdated',
        rules: RulesFile,
        folder: vscode.WorkspaceFolder,
        extras?: Partial<HostModelsUpdateMessage>
    ): HostModelsUpdateMessage => ({
        command,
        models: getModels(rules),
        activeModelName,
        workspaceFolders: getWorkspaceFolderOptions(),
        activeWorkspaceUri: folder.uri.toString(),
        ...extras
    });

    const refreshOpenDashboard = async (
        folder: vscode.WorkspaceFolder,
        rules?: RulesFile
    ): Promise<void> => {
        if (!dashboardPanel) {
            return;
        }

        try {
            const resolvedRules = rules ?? await readRulesFile(host.fs, getRulesUri(folder));
            await postToDashboard(buildDashboardUpdateMessage('modelsUpdated', resolvedRules, folder));
        } catch {
            // Ignore refresh errors when triggered asynchronously from QuickPick
        }
    };

    const useModel = async (
        model: NormalizedModel,
        action: 'copy' | 'chat',
        folder: vscode.WorkspaceFolder
    ): Promise<{ ok: boolean; statusText: string; statusKind: StatusKind; updatedRules?: RulesFile }> => {
        const rulesUri = getRulesUri(folder);
        const prompt = buildPrompt(model);
        await setActiveModelName(model.name);
        const updatedRules = await touchModelUsage(rulesUri, model.name);

        if (action === 'chat') {
            try {
                await host.executeCommand('workbench.action.chat.open', {
                    query: prompt,
                    isPartialQuery: true
                });
                const statusText = `Opened chat with '${model.name}' prefilled.`;
                void host.showInformationMessage(`Contextly: ${statusText}`);
                return { ok: true, statusText, statusKind: 'success', updatedRules };
            } catch {
                const copied = await copyToClipboardSafely(prompt);
                if (copied) {
                    const statusText = `Chat could not be opened, so '${model.name}' was copied instead.`;
                    void host.showWarningMessage(`Contextly: ${statusText}`);
                    return { ok: true, statusText, statusKind: 'warning', updatedRules };
                }

                const statusText = `Could not open chat or write '${model.name}' to the clipboard.`;
                void host.showErrorMessage(`Contextly: ${statusText}`);
                return { ok: false, statusText, statusKind: 'error', updatedRules };
            }
        }

        const copied = await copyToClipboardSafely(prompt);
        if (copied) {
            const statusText = `'${model.name}' copied to clipboard.`;
            void host.showInformationMessage(`Contextly: ${statusText}`);
            return { ok: true, statusText, statusKind: 'success', updatedRules };
        }

        const statusText = `Could not copy '${model.name}' to the clipboard.`;
        void host.showErrorMessage(`Contextly: ${statusText}`);
        return { ok: false, statusText, statusKind: 'error', updatedRules };
    };

    const selectModel = async (): Promise<void> => {
        const activeFolder = resolveActiveWorkspaceFolder();
        if (!activeFolder) {
            void host.showErrorMessage('Contextly: Please open a workspace/folder to manage contexts.');
            return;
        }

        let rules: RulesFile;
        try {
            rules = await readRulesFile(host.fs, getRulesUri(activeFolder));
        } catch (err) {
            void host.showErrorMessage(`Contextly Error: ${formatStorageErrorMessage(err)}`);
            return;
        }

        const copyButton: vscode.QuickInputButton = {
            iconPath: new vscode.ThemeIcon('copy'),
            tooltip: 'Copy to Clipboard'
        };
        const chatButton: vscode.QuickInputButton = {
            iconPath: new vscode.ThemeIcon('comment-discussion'),
            tooltip: 'Open in Copilot Chat'
        };

        const models = getModels(rules);
        const folders = host.getWorkspaceFolders() ?? [];
        const items: QuickPickModelItem[] = [
            {
                label: '$(settings-gear) Manage Contexts',
                detail: 'Create, edit, rename, tag, or delete saved contexts',
                action: 'manage'
            }
        ];

        if (folders.length > 1) {
            items.push({
                label: `$(folder) Switch Workspace: ${activeFolder.name}`,
                detail: 'Choose which workspace folder .contextly.json to use',
                action: 'switchWorkspace'
            });
        }

        for (const model of models) {
            const stats = getPromptStats(model);
            items.push({
                label: model.name,
                description: model.tags.length > 0
                    ? `${model.tags.join(' • ')} | ${stats.label}`
                    : stats.label,
                detail: model.description || summarizeContext(model.context),
                modelName: model.name,
                action: 'copy',
                buttons: [copyButton, chatButton]
            });
        }

        const quickPick = host.createQuickPick<QuickPickModelItem>();
        quickPick.items = items;
        quickPick.placeholder = models.length > 0
            ? 'Choose a context (Enter copies immediately, or use inline buttons)'
            : 'No contexts yet. Open Manage Contexts to create one.';
        quickPick.matchOnDescription = true;
        quickPick.matchOnDetail = true;

        const disposables: vscode.Disposable[] = [];
        let handled = false;

        disposables.push(
            quickPick.onDidTriggerItemButton(async event => {
                if (handled || !event.item.modelName) {
                    return;
                }

                const model = models.find(entry => entry.name === event.item.modelName);
                if (!model) {
                    void host.showErrorMessage(`Contextly Error: Could not find '${event.item.modelName}'.`);
                    return;
                }

                handled = true;
                quickPick.hide();

                const action = event.button === chatButton ? 'chat' : 'copy';
                const result = await useModel(model, action, activeFolder);
                await refreshOpenDashboard(activeFolder, result.updatedRules);
            }),
            quickPick.onDidAccept(async () => {
                if (handled) {
                    return;
                }

                const selection = quickPick.selectedItems[0];
                if (!selection) {
                    return;
                }

                handled = true;
                quickPick.hide();

                if (selection.action === 'manage') {
                    await openDashboard();
                    return;
                }

                if (selection.action === 'switchWorkspace') {
                    const picked = await host.showWorkspaceFolderPick({
                        placeHolder: 'Select workspace folder for Contextly'
                    });
                    if (picked) {
                        await context.workspaceState.update(
                            SELECTED_WORKSPACE_STATE_KEY,
                            picked.uri.toString()
                        );
                        await refreshOpenDashboard(picked);
                    }
                    await selectModel();
                    return;
                }

                const model = models.find(entry => entry.name === selection.modelName);
                if (!model) {
                    void host.showErrorMessage(`Contextly Error: Could not find '${selection.modelName}'.`);
                    return;
                }

                const result = await useModel(model, 'copy', activeFolder);
                await refreshOpenDashboard(activeFolder, result.updatedRules);
            }),
            quickPick.onDidHide(() => {
                for (const disposable of disposables) {
                    disposable.dispose();
                }
                quickPick.dispose();
            })
        );

        quickPick.show();
    };

    const insertActiveModel = async (): Promise<void> => {
        const activeFolder = resolveActiveWorkspaceFolder();
        if (!activeFolder) {
            void host.showErrorMessage('Contextly: Please open a workspace/folder to use contexts.');
            return;
        }

        let rules: RulesFile;
        try {
            rules = await readRulesFile(host.fs, getRulesUri(activeFolder));
        } catch (err) {
            void host.showErrorMessage(`Contextly Error: ${formatStorageErrorMessage(err)}`);
            return;
        }

        if (!activeModelName) {
            await selectModel();
            return;
        }

        const existing = getModelEntry(rules, activeModelName);
        if (!existing) {
            await setActiveModelName('');
            void host.showWarningMessage('Contextly: The active context no longer exists. Please select another one.');
            return;
        }

        const result = await useModel(normalizeModel(activeModelName, existing), 'chat', activeFolder);
        await refreshOpenDashboard(activeFolder, result.updatedRules);
    };

    const openDashboard = async (): Promise<void> => {
        const activeFolder = resolveActiveWorkspaceFolder();
        if (!activeFolder) {
            void host.showErrorMessage('Contextly: Please open a workspace/folder to manage contexts.');
            return;
        }

        let initialRules: RulesFile;
        try {
            initialRules = await readRulesFile(host.fs, getRulesUri(activeFolder));
        } catch (err) {
            void host.showErrorMessage(`Contextly Error: ${formatStorageErrorMessage(err)}`);
            return;
        }

        if (dashboardPanel) {
            dashboardPanel.reveal(vscode.ViewColumn.One);
            await postToDashboard(buildDashboardUpdateMessage('init', initialRules, activeFolder));
            return;
        }

        const panel = host.createWebviewPanel(
            'contextlyDashboard',
            'Contextly Settings',
            vscode.ViewColumn.One,
            {
                enableScripts: true,
                localResourceRoots: []
            }
        );
        dashboardPanel = panel;
        context.subscriptions.push(panel);

        const disposeListener = panel.onDidDispose(() => {
            if (dashboardPanel === panel) {
                dashboardPanel = undefined;
            }
        });
        context.subscriptions.push(disposeListener);

        const messageListener = panel.webview.onDidReceiveMessage(async rawMessage => {
            const message = parseWebviewMessage(rawMessage);
            if (!message) {
                await postToDashboard({
                    command: 'status',
                    statusText: 'Invalid dashboard request payload.',
                    statusKind: 'error',
                    resetPending: true
                });
                return;
            }

            if (message.command === 'ready') {
                const currentFolder = resolveActiveWorkspaceFolder();
                if (!currentFolder) {
                    await postToDashboard({
                        command: 'status',
                        statusText: 'Please open a workspace/folder to manage contexts.',
                        statusKind: 'error'
                    });
                    return;
                }

                try {
                    const currentRules = await readRulesFile(host.fs, getRulesUri(currentFolder));
                    await postToDashboard(buildDashboardUpdateMessage('init', currentRules, currentFolder));
                } catch (err) {
                    const errMsg = formatStorageErrorMessage(err);
                    void host.showErrorMessage(`Contextly Error: ${errMsg}`);
                    await postToDashboard({
                        command: 'status',
                        statusText: errMsg,
                        statusKind: 'error'
                    });
                }
                return;
            }

            if (message.command === 'selectWorkspaceFolder') {
                const folders = host.getWorkspaceFolders() ?? [];
                const targetFolder = folders.find(f => f.uri.toString() === message.workspaceUri);
                if (!targetFolder) {
                    await postToDashboard({
                        command: 'status',
                        statusText: 'Selected workspace folder is no longer available.',
                        statusKind: 'error'
                    });
                    return;
                }

                try {
                    const targetRules = await readRulesFile(host.fs, getRulesUri(targetFolder));
                    await context.workspaceState.update(
                        SELECTED_WORKSPACE_STATE_KEY,
                        targetFolder.uri.toString()
                    );
                    await postToDashboard(
                        buildDashboardUpdateMessage('init', targetRules, targetFolder, {
                            clearForm: true,
                            statusText: `Switched workspace folder to '${targetFolder.name}'.`,
                            statusKind: 'success'
                        })
                    );
                } catch (err) {
                    const errMsg = formatStorageErrorMessage(err);
                    void host.showErrorMessage(`Contextly Error: ${errMsg}`);
                    await postToDashboard({
                        command: 'status',
                        statusText: `Could not load '${targetFolder.name}': ${errMsg}`,
                        statusKind: 'error'
                    });
                }
                return;
            }

            const currentFolder = resolveActiveWorkspaceFolder();
            if (!currentFolder) {
                void host.showErrorMessage('Contextly: Please open a workspace/folder to manage contexts.');
                await postToDashboard({
                    command: 'status',
                    statusText: 'Please open a workspace/folder to manage contexts.',
                    statusKind: 'error',
                    resetPending: true
                });
                return;
            }

            const currentRulesUri = getRulesUri(currentFolder);
            let rulesData: RulesFile;
            try {
                rulesData = await readRulesFile(host.fs, currentRulesUri);
            } catch (err) {
                const errMsg = formatStorageErrorMessage(err);
                void host.showErrorMessage(`Contextly Error: ${errMsg}`);
                await postToDashboard({
                    command: 'status',
                    statusText: errMsg,
                    statusKind: 'error',
                    resetPending: true
                });
                return;
            }

            if (message.command === 'copyModel' || message.command === 'openInChat') {
                const existing = getModelEntry(rulesData, message.modelName);
                if (!existing) {
                    const errText = `Could not find '${message.modelName}'.`;
                    void host.showErrorMessage(`Contextly Error: ${errText}`);
                    await postToDashboard(
                        buildDashboardUpdateMessage('modelsUpdated', rulesData, currentFolder, {
                            statusText: errText,
                            statusKind: 'error'
                        })
                    );
                    return;
                }

                const normalized = normalizeModel(message.modelName, existing);
                const result = await useModel(
                    normalized,
                    message.command === 'openInChat' ? 'chat' : 'copy',
                    currentFolder
                );
                await postToDashboard(
                    buildDashboardUpdateMessage(
                        'modelsUpdated',
                        result.updatedRules ?? rulesData,
                        currentFolder,
                        {
                            statusText: result.statusText,
                            statusKind: result.statusKind
                        }
                    )
                );
                return;
            }

            if (message.command === 'saveModel') {
                const modelName = message.modelName.trim();
                const originalName = message.originalModelName.trim();
                const modelContext = message.modelContext.trim();
                const description = message.modelDescription.trim();
                const tags = parseTags(message.modelTags);
                const intent = message.modelIntent.trim();
                const role = message.modelRole.trim();
                const task = message.modelTask.trim();
                const constraints = parseMultilineList(message.modelConstraints);
                const outputFormat = message.modelOutputFormat.trim();
                const successCriteria = parseMultilineList(message.modelSuccessCriteria);
                const examples = message.modelExamples.trim();

                if (!modelName || !modelContext) {
                    const errText = 'Prompt Name and Context are required.';
                    void host.showErrorMessage(`Contextly: ${errText}`);
                    await postToDashboard({
                        command: 'status',
                        statusText: errText,
                        statusKind: 'error'
                    });
                    return;
                }

                if (!isSafeModelName(modelName)) {
                    const errText = `Invalid context name '${modelName}'.`;
                    void host.showErrorMessage(`Contextly: ${errText}`);
                    await postToDashboard({
                        command: 'status',
                        statusText: errText,
                        statusKind: 'error'
                    });
                    return;
                }

                if (originalName && !isSafeModelName(originalName)) {
                    const errText = `Invalid original context name '${originalName}'.`;
                    void host.showErrorMessage(`Contextly: ${errText}`);
                    await postToDashboard({
                        command: 'status',
                        statusText: errText,
                        statusKind: 'error'
                    });
                    return;
                }

                if (originalName !== modelName && hasModel(rulesData, modelName)) {
                    const confirmation = await host.showWarningMessage(
                        `Contextly: Context '${modelName}' already exists. Overwrite it?`,
                        { modal: true },
                        'Overwrite'
                    );
                    if (confirmation !== 'Overwrite') {
                        await postToDashboard({
                            command: 'status',
                            statusText: `Save cancelled. Existing context '${modelName}' was kept.`,
                            statusKind: 'warning'
                        });
                        return;
                    }
                }

                const existingForTarget = getModelEntry(rulesData, modelName);
                const existingForOriginal = originalName
                    ? getModelEntry(rulesData, originalName)
                    : undefined;
                const previousEntry = existingForOriginal ?? existingForTarget;
                const previousLastUsedAt = previousEntry
                    ? normalizeModel(modelName, previousEntry).lastUsedAt
                    : undefined;

                if (originalName && originalName !== modelName) {
                    deleteModelEntry(rulesData, originalName);
                }

                const nextLastUsedAt = message.copyAfterSave || modelName === activeModelName
                    ? new Date().toISOString()
                    : previousLastUsedAt;

                const storedModel: StoredModel = {
                    context: modelContext,
                    description: description || undefined,
                    tags,
                    intent: intent || undefined,
                    role: role || undefined,
                    task: task || undefined,
                    constraints,
                    outputFormat: outputFormat || undefined,
                    examples: examples || undefined,
                    successCriteria,
                    updatedAt: new Date().toISOString(),
                    lastUsedAt: nextLastUsedAt
                };

                setModelEntry(rulesData, modelName, storedModel);

                try {
                    await writeRulesFile(host.fs, currentRulesUri, rulesData);
                } catch (err) {
                    const errMsg = formatStorageErrorMessage(err);
                    void host.showErrorMessage(`Contextly Error: ${errMsg}`);
                    await postToDashboard({
                        command: 'status',
                        statusText: errMsg,
                        statusKind: 'error'
                    });
                    return;
                }

                await setActiveModelName(modelName);

                let statusText = `'${modelName}' saved.`;
                let statusKind: StatusKind = 'success';

                if (message.copyAfterSave) {
                    const prompt = buildPrompt(normalizeModel(modelName, storedModel));
                    const copied = await copyToClipboardSafely(prompt);
                    if (copied) {
                        statusText = `'${modelName}' saved and copied to clipboard.`;
                        void host.showInformationMessage(`Contextly: ${statusText}`);
                    } else {
                        statusText = `'${modelName}' saved, but could not be copied to clipboard.`;
                        statusKind = 'warning';
                        void host.showWarningMessage(`Contextly: ${statusText}`);
                    }
                } else {
                    void host.showInformationMessage(`Contextly: ${statusText}`);
                }

                await postToDashboard(
                    buildDashboardUpdateMessage('modelsUpdated', rulesData, currentFolder, {
                        savedModelName: modelName,
                        statusText,
                        statusKind
                    })
                );
                return;
            }

            if (message.command === 'deleteModel') {
                const targetModel = message.modelName;

                if (!hasModel(rulesData, targetModel)) {
                    const errText = `Could not find '${targetModel}' to delete.`;
                    void host.showErrorMessage(`Contextly Error: ${errText}`);
                    await postToDashboard(
                        buildDashboardUpdateMessage('modelsUpdated', rulesData, currentFolder, {
                            statusText: errText,
                            statusKind: 'error'
                        })
                    );
                    return;
                }

                deleteModelEntry(rulesData, targetModel);

                try {
                    await writeRulesFile(host.fs, currentRulesUri, rulesData);
                } catch (err) {
                    const errMsg = formatStorageErrorMessage(err);
                    void host.showErrorMessage(`Contextly Error: ${errMsg}`);
                    await postToDashboard({
                        command: 'status',
                        statusText: errMsg,
                        statusKind: 'error',
                        resetPending: true
                    });
                    return;
                }

                if (activeModelName === targetModel) {
                    await setActiveModelName('');
                }

                const statusText = `'${targetModel}' has been deleted.`;
                void host.showInformationMessage(`Contextly: ${statusText}`);
                await postToDashboard(
                    buildDashboardUpdateMessage('modelsUpdated', rulesData, currentFolder, {
                        deletedModelName: targetModel,
                        statusText,
                        statusKind: 'success'
                    })
                );
            }
        });
        context.subscriptions.push(messageListener);

        panel.webview.html = getDashboardHtml(generateNonce());
    };

    if (options.registerCommands !== false) {
        context.subscriptions.push(
            host.registerCommand('contextly.selectModel', selectModel),
            host.registerCommand('contextly.insertActiveModel', insertActiveModel),
            host.registerCommand('contextly.openDashboard', openDashboard)
        );
    }

    return {
        selectModel,
        insertActiveModel,
        openDashboard,
        getActiveModelName: () => activeModelName,
        getDashboardPanel: () => dashboardPanel,
        getStatusBarItem: () => modelButton
    };
}

export function activate(context: vscode.ExtensionContext) {
    setupContextly(context);
}
