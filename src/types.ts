export type LegacyModel = string;

export interface StoredModel {
    context: string;
    description?: string;
    tags?: string[];
    intent?: string;
    role?: string;
    task?: string;
    constraints?: string[];
    outputFormat?: string;
    examples?: string;
    successCriteria?: string[];
    updatedAt?: string;
    lastUsedAt?: string;
}

export interface RulesFile {
    models: Record<string, LegacyModel | StoredModel>;
}

export interface NormalizedModel {
    name: string;
    context: string;
    description: string;
    tags: string[];
    intent: string;
    role: string;
    task: string;
    constraints: string[];
    outputFormat: string;
    examples: string;
    successCriteria: string[];
    updatedAt?: string;
    lastUsedAt?: string;
}

export interface PromptStats {
    chars: number;
    tokens: number;
    label: string;
}

export interface WorkspaceFolderOption {
    name: string;
    uri: string;
}

export type StatusKind = 'success' | 'error' | 'warning';

export interface HostModelsUpdateMessage {
    command: 'init' | 'modelsUpdated';
    models: NormalizedModel[];
    activeModelName: string;
    workspaceFolders: WorkspaceFolderOption[];
    activeWorkspaceUri: string;
    savedModelName?: string;
    deletedModelName?: string;
    clearForm?: boolean;
    statusText?: string;
    statusKind?: StatusKind;
}

export interface HostStatusMessage {
    command: 'status';
    statusText: string;
    statusKind: StatusKind;
    resetPending?: boolean;
}

export type HostToWebviewMessage = HostModelsUpdateMessage | HostStatusMessage;

export interface SaveModelPayload {
    command: 'saveModel';
    copyAfterSave: boolean;
    originalModelName: string;
    modelName: string;
    modelDescription: string;
    modelTags: string;
    modelIntent: string;
    modelRole: string;
    modelTask: string;
    modelConstraints: string;
    modelOutputFormat: string;
    modelContext: string;
    modelSuccessCriteria: string;
    modelExamples: string;
}

export type WebviewToHostMessage =
    | { command: 'ready' }
    | { command: 'selectWorkspaceFolder'; workspaceUri: string }
    | { command: 'copyModel'; modelName: string }
    | { command: 'openInChat'; modelName: string }
    | { command: 'deleteModel'; modelName: string }
    | SaveModelPayload;
